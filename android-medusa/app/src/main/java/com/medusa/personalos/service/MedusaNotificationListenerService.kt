package com.medusa.personalos.service

import android.app.Notification
import android.content.ComponentName
import android.content.Context
import android.os.Bundle
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.data.QueuedExpenseRetry
import com.medusa.personalos.finance.BankNotificationParser
import com.medusa.personalos.finance.ExpenseActionReceiver
import com.medusa.personalos.network.DetectedExpenseResult
import com.medusa.personalos.network.MedusaApiClient
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter

/**
 * Serviço nativo de leitura seletiva de notificações (v1.7.1 — Mercado Pago/Livre + Privacidade Blindada).
 * - Só escuta pacotes na allowlist do Abimael.
 * - Lê todos os extras (EXTRA_TITLE, EXTRA_TEXT, EXTRA_BIG_TEXT, EXTRA_SUB_TEXT e EXTRA_TEXT_LINES).
 * - Ignora resumos agrupados do Android (FLAG_GROUP_SUMMARY) e respostas deduplicadas do servidor.
 * - Sobrevive a atualizações de APK no HyperOS via requestRebind em onListenerDisconnected().
 * - Descarta códigos OTP / 2FA localmente ANTES de sair do celular.
 * - NUNCA envia texto bruto de bancos ou mensagens privadas (WhatsApp) para /api/android/notifications.
 */
class MedusaNotificationListenerService : NotificationListenerService() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    private val otpRegex = Regex(
        pattern = "(c[oó]digo de verifica[çc][ãa]o|c[oó]digo de seguran[çc]a|verification code|security code|\\botp\\b|2fa|token de acesso|n[ãa]o compartilhe|(c[oó]digo|code|pin|token)\\s*[:#-]?\\s*\\d{4,8})",
        option = RegexOption.IGNORE_CASE,
    )

    private val bankPackages = setOf(
        "com.nu.production",
        "br.com.intermedium",
        "com.picpay",
        "com.mercadopago.wallet",
        "com.mercadolibre",
        "com.google.android.apps.walletnfcrel",
        "com.itau",
        "com.bradesco",
        "com.santander.app",
    )

    private val privateChatPackages = setOf(
        "com.whatsapp",
        "com.whatsapp.w4b",
        "org.telegram.messenger",
        "com.instagram.android",
    )

    override fun onListenerConnected() {
        super.onListenerConnected()
        val ctx = applicationContext
        MedusaPrefs.saveLastBankDetectStatus(ctx, "Escuta ativa (${currentBrtTime()})")
        scope.launch {
            flushQueuedExpenseRetries(ctx)
        }
    }

    override fun onListenerDisconnected() {
        super.onListenerDisconnected()
        try {
            NotificationListenerService.requestRebind(
                ComponentName(this, MedusaNotificationListenerService::class.java),
            )
        } catch (_: Exception) {
            // Fabricantes podem recusar rebind imediato; o sistema reconecta no próximo ciclo
        }
    }

    private fun extractNotificationBody(extras: Bundle, title: String): String {
        val parts = linkedSetOf<String>()
        fun addUnique(raw: CharSequence?) {
            val clean = raw?.toString().orEmpty().trim()
            if (clean.isBlank()) return
            if (title.isNotBlank() && clean.equals(title, ignoreCase = true)) return
            if (parts.none { it.equals(clean, ignoreCase = true) || it.contains(clean, ignoreCase = true) }) {
                parts.add(clean)
            }
        }

        // Prioriza EXTRA_BIG_TEXT primeiro (Mercado Pago e Inter colocam valor e loja aqui)
        addUnique(extras.getCharSequence(Notification.EXTRA_BIG_TEXT))
        addUnique(extras.getCharSequence(Notification.EXTRA_TEXT))
        addUnique(extras.getCharSequence(Notification.EXTRA_SUB_TEXT))
        extras.getCharSequenceArray(Notification.EXTRA_TEXT_LINES)?.forEach { line ->
            addUnique(line)
        }
        return parts.joinToString(" ")
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        if (sbn == null) return
        val notif = sbn.notification ?: return

        // Ignora notificações de resumo de grupo (evita duplicatas no celular e no relógio)
        if ((notif.flags and Notification.FLAG_GROUP_SUMMARY) != 0) return

        val pkg = sbn.packageName.orEmpty()
        if (pkg !in MedusaPrefs.DEFAULT_ALLOWED_PACKAGES) return

        val extras = notif.extras ?: return
        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty().trim()
        val text = extractNotificationBody(extras, title)
        if (title.isBlank() && text.isBlank()) return

        // Filtro local anti-OTP: nunca envia códigos de login/banco para a nuvem
        if (otpRegex.containsMatchIn("$title $text")) return

        val appLabel = try {
            val info = packageManager.getApplicationInfo(pkg, 0)
            packageManager.getApplicationLabel(info).toString()
        } catch (_: Exception) {
            pkg
        }

        val postedIso = Instant.ofEpochMilli(sbn.postTime).toString()
        val ctx = applicationContext
        val isBank = pkg in bankPackages || BankNotificationParser.isBankPackage(pkg)
        val parsedPurchase = if (isBank) BankNotificationParser.parse(pkg, title, text) else null

        scope.launch {
            if (parsedPurchase != null) {
                val detected = sendExpenseWithBackoff(
                    ctx = ctx,
                    bankName = parsedPurchase.bankName,
                    merchant = parsedPurchase.merchant,
                    amount = parsedPurchase.amount,
                )
                if (detected != null && detected.pendingId.isNotBlank()) {
                    val statusTag = if (detected.deduplicated) "já registrado" else "enviado ✓"
                    MedusaPrefs.saveLastBankDetectStatus(
                        ctx,
                        "${parsedPurchase.bankName} · $statusTag (${currentBrtTime()})",
                    )
                    // Nunca dispara segunda notificação no celular/relógio quando o servidor deduplicou
                    if (!detected.deduplicated) {
                        ExpenseActionReceiver.showQuantoSobraNotification(
                            context = ctx,
                            pendingId = detected.pendingId,
                            title = detected.title,
                            body = detected.body,
                            autoRecorded = detected.autoRecorded,
                        )
                    }
                } else if (MedusaPrefs.getToken(ctx).isNotBlank()) {
                    MedusaPrefs.enqueueExpenseRetry(
                        context = ctx,
                        bankName = parsedPurchase.bankName,
                        merchant = parsedPurchase.merchant,
                        amount = parsedPurchase.amount,
                    )
                    MedusaPrefs.saveLastBankDetectStatus(
                        ctx,
                        "${parsedPurchase.bankName} · sem rede, na fila de retry (${currentBrtTime()})",
                    )
                }
            }

            // Privacidade v1.7.1: notificações bancárias NÃO enviam texto bruto para /api/android/notifications!
            if (isBank) return@launch

            // Mensagens privadas (WhatsApp/chats) nunca saem com o conteúdo da conversa aberto
            val isPrivateChat = pkg in privateChatPackages
            val safeTitle = if (isPrivateChat) "Mensagem recebida ($appLabel)" else title.ifBlank { appLabel }.take(120)
            val safeBody = if (isPrivateChat) "[conteúdo privado protegido no aparelho]" else text.take(280)

            MedusaApiClient.postNotification(
                context = ctx,
                packageName = pkg,
                appLabel = appLabel,
                title = safeTitle,
                text = safeBody,
                postedAtIso = postedIso,
            )
        }
    }

    companion object {
        private val BRT_TIME_FMT: DateTimeFormatter = DateTimeFormatter.ofPattern("HH:mm")

        private fun currentBrtTime(): String {
            return ZonedDateTime.now(MedusaPrefs.BRT_ZONE).format(BRT_TIME_FMT)
        }

        private suspend fun sendExpenseWithBackoff(
            ctx: Context,
            bankName: String,
            merchant: String,
            amount: Double,
        ): DetectedExpenseResult? {
            if (MedusaPrefs.getToken(ctx).isBlank()) return null
            val delaysMs = longArrayOf(0L, 10_000L, 30_000L)
            for (waitMs in delaysMs) {
                if (waitMs > 0L) delay(waitMs)
                val res = MedusaApiClient.detectExpense(
                    context = ctx,
                    bankName = bankName,
                    merchant = merchant,
                    amount = amount,
                    isTest = false,
                )
                if (res != null) return res
            }
            return null
        }

        suspend fun flushQueuedExpenseRetries(context: Context): Int {
            if (MedusaPrefs.getToken(context).isBlank()) return 0
            val queued = MedusaPrefs.getQueuedExpenseRetries(context)
            if (queued.isEmpty()) return 0

            val remaining = mutableListOf<QueuedExpenseRetry>()
            var sentCount = 0
            for (item in queued) {
                val detected = MedusaApiClient.detectExpense(
                    context = context,
                    bankName = item.bankName,
                    merchant = item.merchant,
                    amount = item.amount,
                    isTest = false,
                )
                if (detected != null && detected.pendingId.isNotBlank()) {
                    sentCount += 1
                    if (!detected.deduplicated) {
                        ExpenseActionReceiver.showQuantoSobraNotification(
                            context = context,
                            pendingId = detected.pendingId,
                            title = detected.title,
                            body = detected.body,
                            autoRecorded = detected.autoRecorded,
                        )
                    }
                } else {
                    remaining.add(item)
                }
            }
            MedusaPrefs.replaceQueuedExpenseRetries(context, remaining)
            if (sentCount > 0) {
                MedusaPrefs.saveLastBankDetectStatus(
                    context,
                    "Fila reenviada: $sentCount compra(s) ✓ (${currentBrtTime()})",
                )
            }
            return sentCount
        }
    }
}
