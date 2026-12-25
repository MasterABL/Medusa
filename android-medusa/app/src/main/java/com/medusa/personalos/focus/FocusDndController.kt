package com.medusa.personalos.focus

import android.app.NotificationManager
import android.content.Context
import com.medusa.personalos.network.MedusaApiClient

/**
 * Controlador nativo de Não Perturbe / Modo Foco no Android / HyperOS (Fase 5B).
 */
object FocusDndController {
    fun hasPermission(context: Context): Boolean {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            ?: return false
        return nm.isNotificationPolicyAccessGranted
    }

    fun isDoNotDisturbActive(context: Context): Boolean {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            ?: return false
        return nm.currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL
    }

    fun setDoNotDisturb(context: Context, enabled: Boolean): Boolean {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            ?: return false
        if (!nm.isNotificationPolicyAccessGranted) return false
        nm.setInterruptionFilter(
            if (enabled) NotificationManager.INTERRUPTION_FILTER_PRIORITY
            else NotificationManager.INTERRUPTION_FILTER_ALL,
        )
        return true
    }

    fun pollAndApplyPendingCommands(context: Context): Int {
        val pending = MedusaApiClient.fetchPendingFocusCommands(context)
        var applied = 0
        for ((commandId, command) in pending) {
            val ok = when (command) {
                "enable_dnd" -> setDoNotDisturb(context, true)
                "disable_dnd" -> setDoNotDisturb(context, false)
                else -> true
            }
            if (ok && MedusaApiClient.ackFocusCommand(context, commandId)) {
                applied += 1
            }
        }
        return applied
    }
}
