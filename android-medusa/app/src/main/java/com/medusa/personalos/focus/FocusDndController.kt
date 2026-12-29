package com.medusa.personalos.focus

import android.app.NotificationManager
import android.content.Context
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.network.MedusaApiClient

/**
 * Controlador nativo de Não Perturbe / Modo Foco no Android / HyperOS (v1.6.1 — Onda 1):
 * - Regra dura TOPPAN aplicada no próprio controlador: nunca ativa DND quando o local ativo é TOPPAN.
 * - Distingue DND iniciado pelo Medusa de DND manual do usuário (nunca sequestra DND manual).
 * - Respeita expiração real do foco e desliga o DND automaticamente quando termina.
 */
object FocusDndController {
    private const val PREF_FILE = "medusa_dnd_state_v1"
    private const val KEY_OWNED = "medusa_dnd_owned"
    private const val KEY_EXPIRES_AT = "medusa_dnd_expires_at"

    fun hasPermission(context: Context): Boolean {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            ?: return false
        return nm.isNotificationPolicyAccessGranted
    }

    /**
     * Retorna true apenas se o DND estiver ativo E tiver sido ligado pelo próprio Medusa (não manual).
     */
    fun isMedusaFocusOwned(context: Context): Boolean {
        val sp = context.getSharedPreferences(PREF_FILE, Context.MODE_PRIVATE)
        return sp.getBoolean(KEY_OWNED, false)
    }

    fun isDoNotDisturbActive(context: Context): Boolean {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            ?: return false
        val systemDnd = nm.currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL
        if (!systemDnd) return false
        val sp = context.getSharedPreferences(PREF_FILE, Context.MODE_PRIVATE)
        val owned = sp.getBoolean(KEY_OWNED, false)
        val expiresAt = sp.getLong(KEY_EXPIRES_AT, 0L)
        if (owned && expiresAt > 0L && System.currentTimeMillis() > expiresAt) {
            setDoNotDisturb(context, false)
            return false
        }
        return owned
    }

    fun isToppanSoundFreeActive(context: Context): Boolean {
        return MedusaPrefs.getActivePlace(context).equals("TOPPAN", ignoreCase = true)
    }

    fun setDoNotDisturb(context: Context, enabled: Boolean, durationMinutes: Int = 45): Boolean {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            ?: return false
        if (!nm.isNotificationPolicyAccessGranted) return false

        // Regra dura do Abimael: na TOPPAN o celular NUNCA entra em Não Perturbe!
        if (enabled && isToppanSoundFreeActive(context)) {
            return false
        }

        val sp = context.getSharedPreferences(PREF_FILE, Context.MODE_PRIVATE)
        nm.setInterruptionFilter(
            if (enabled) NotificationManager.INTERRUPTION_FILTER_PRIORITY
            else NotificationManager.INTERRUPTION_FILTER_ALL,
        )
        if (enabled) {
            val exp = if (durationMinutes > 0) System.currentTimeMillis() + durationMinutes * 60_000L else 0L
            sp.edit().putBoolean(KEY_OWNED, true).putLong(KEY_EXPIRES_AT, exp).apply()
        } else {
            sp.edit().putBoolean(KEY_OWNED, false).putLong(KEY_EXPIRES_AT, 0L).apply()
        }
        return true
    }

    fun enforceExpirationIfNeeded(context: Context) {
        val sp = context.getSharedPreferences(PREF_FILE, Context.MODE_PRIVATE)
        val owned = sp.getBoolean(KEY_OWNED, false)
        val expiresAt = sp.getLong(KEY_EXPIRES_AT, 0L)
        if (owned && expiresAt > 0L && System.currentTimeMillis() > expiresAt) {
            setDoNotDisturb(context, false)
        }
    }

    data class FocusCommandDecision(
        val shouldApplyDnd: Boolean,
        val enableDnd: Boolean,
        val durationMinutes: Int,
        val reportStatus: String,
        val reportReason: String? = null,
    )

    /**
     * Regra determinística e testável para o ciclo requested -> received -> acked/failed/blocked.
     */
    fun decideFocusCommand(
        command: String,
        durationMinutes: Int,
        toppanActive: Boolean,
        hasDndPermission: Boolean,
    ): FocusCommandDecision {
        val safeDuration = durationMinutes.coerceIn(1, 480)
        if (command == "enable_dnd" && toppanActive) {
            return FocusCommandDecision(
                shouldApplyDnd = false,
                enableDnd = false,
                durationMinutes = safeDuration,
                reportStatus = "acked",
                reportReason = "blocked_by_toppan_rule",
            )
        }
        if ((command == "enable_dnd" || command == "disable_dnd") && !hasDndPermission) {
            return FocusCommandDecision(
                shouldApplyDnd = false,
                enableDnd = false,
                durationMinutes = safeDuration,
                reportStatus = "failed",
                reportReason = "missing_dnd_permission",
            )
        }
        return when (command) {
            "enable_dnd" -> FocusCommandDecision(
                shouldApplyDnd = true,
                enableDnd = true,
                durationMinutes = safeDuration,
                reportStatus = "acked",
            )
            "disable_dnd" -> FocusCommandDecision(
                shouldApplyDnd = true,
                enableDnd = false,
                durationMinutes = safeDuration,
                reportStatus = "acked",
            )
            else -> FocusCommandDecision(
                shouldApplyDnd = false,
                enableDnd = false,
                durationMinutes = safeDuration,
                reportStatus = "acked",
            )
        }
    }

    fun pollAndApplyPendingCommands(context: Context): Int {
        enforceExpirationIfNeeded(context)
        val pending = MedusaApiClient.fetchPendingFocusCommands(context)
        var applied = 0
        for (item in pending) {
            // 1. Confirma recebimento explícito antes de executar (requested -> received)
            MedusaApiClient.ackFocusCommand(context, item.id, status = "received")

            val decision = decideFocusCommand(
                command = item.command,
                durationMinutes = item.durationMinutes,
                toppanActive = isToppanSoundFreeActive(context),
                hasDndPermission = hasPermission(context),
            )

            if (!decision.shouldApplyDnd) {
                MedusaApiClient.ackFocusCommand(
                    context = context,
                    commandId = item.id,
                    reason = decision.reportReason,
                    status = decision.reportStatus,
                )
                continue
            }

            val ok = setDoNotDisturb(context, decision.enableDnd, decision.durationMinutes)
            val finalStatus = if (ok) "acked" else "failed"
            if (MedusaApiClient.ackFocusCommand(context, item.id, status = finalStatus) && ok) {
                applied += 1
            }
        }
        return applied
    }
}
