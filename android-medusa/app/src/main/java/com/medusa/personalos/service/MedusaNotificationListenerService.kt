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
 * Serviço nativo de leitura seletiva de notificações (Fase 5B).
 * - Só escuta pacotes na allowlist do Abimael.
 * - Descarta códigos OTP / 2FA localmente ANTES de sair do celular.
 */
class MedusaNotificationListenerService : NotificationListenerService() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    private val otpRegex = Regex(
        pattern = "(c[oó]digo de verifica[çc][ãa]o|c[oó]digo de seguran[çc]a|verification code|security code|\\botp\\b|2fa|token de acesso|n[ãa]o compartilhe|(c[oó]digo|code|pin|token)\\s*[:#-]?\\s*\\d{4,8})",
        option = RegexOption.IGNORE_CASE,
    )

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        if (sbn == null) return
        val pkg = sbn.packageName.orEmpty()
        if (pkg !in MedusaPrefs.DEFAULT_ALLOWED_PACKAGES) return

        val extras = sbn.notification?.extras ?: return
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
        val parsedPurchase = BankNotificationParser.parse(pkg, title, text)

        scope.launch {
            if (parsedPurchase != null) {
                // Guardião "Quanto Me Sobra" v1.6: compra real do banco já entra automaticamente + botão Desfazer!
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

            MedusaApiClient.postNotification(
                context = ctx,
                packageName = pkg,
                appLabel = appLabel,
                title = title.take(120),
                text = text.take(280),
                postedAtIso = postedIso,
            )
        }
    }
}
