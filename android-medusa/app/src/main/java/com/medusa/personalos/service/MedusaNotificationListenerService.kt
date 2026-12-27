package com.medusa.personalos.service

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.finance.BankNotificationParser
import com.medusa.personalos.finance.ExpenseActionReceiver
import com.medusa.personalos.network.MedusaApiClient
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import java.time.Instant

/**
 * Serviço nativo de leitura seletiva de notificações (v1.7.0 — Privacidade Blindada).
 * - Só escuta pacotes na allowlist do Abimael.
 * - Ignora resumos agrupados do Android (FLAG_GROUP_SUMMARY) para evitar disparos duplicados.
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
    )

    private val privateChatPackages = setOf(
        "com.whatsapp",
        "com.whatsapp.w4b",
        "org.telegram.messenger",
        "com.instagram.android",
    )

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        if (sbn == null) return
        val notif = sbn.notification ?: return

        // Ignora notificações de resumo de grupo (evita duplicatas no celular e no relógio)
        if ((notif.flags and Notification.FLAG_GROUP_SUMMARY) != 0) return

        val pkg = sbn.packageName.orEmpty()
        if (pkg !in MedusaPrefs.DEFAULT_ALLOWED_PACKAGES) return

        val extras = notif.extras ?: return
        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty().trim()
        val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty().trim()
        if (title.isBlank()) return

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
                // Guardião "Quanto Me Sobra" (Opção B): compra aprovada entra com filtro rígido + botão Desfazer
                val detected = MedusaApiClient.detectExpense(
                    context = ctx,
                    bankName = parsedPurchase.bankName,
                    merchant = parsedPurchase.merchant,
                    amount = parsedPurchase.amount,
                    isTest = false,
                )
                if (detected != null && detected.pendingId.isNotBlank()) {
                    ExpenseActionReceiver.showQuantoSobraNotification(
                        context = ctx,
                        pendingId = detected.pendingId,
                        title = detected.title,
                        body = detected.body,
                        autoRecorded = detected.autoRecorded,
                    )
                }
            }

            // Privacidade v1.7.0: notificações bancárias NÃO enviam texto bruto para /api/android/notifications!
            if (isBank) return@launch

            // Mensagens privadas (WhatsApp/chats) nunca saem com o conteúdo da conversa aberto
            val isPrivateChat = pkg in privateChatPackages
            val safeTitle = if (isPrivateChat) "Mensagem recebida ($appLabel)" else title.take(120)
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
}
