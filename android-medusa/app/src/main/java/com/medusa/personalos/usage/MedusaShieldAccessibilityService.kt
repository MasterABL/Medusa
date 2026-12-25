package com.medusa.personalos.usage

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.content.Intent
import android.provider.Settings
import android.text.TextUtils
import android.view.accessibility.AccessibilityEvent
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.focus.FocusDndController
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import java.time.LocalDate

/**
 * Escudo Pastel Anti-Distração (v1.6 — Piloto TikTok · Instagram · YouTube):
 * - Escuta APENAS mudança de janela (TYPE_WINDOW_STATE_CHANGED) com canRetrieveWindowContent=false.
 * - NUNCA lê textos, senhas, mensagens ou conteúdo da tela!
 * - Levanta a tela pastel de pausa respiratória (10s) apenas quando:
 *   1) Modo Foco está ligado, OU
 *   2) O app atingiu 100% da meta diária configurada pelo Abimael (sem passe de 5 min ativo).
 */
class MedusaShieldAccessibilityService : AccessibilityService() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var lastTriggerMs = 0L
    private var lastFocusCheckMs = 0L

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        val pkg = event.packageName?.toString().orEmpty()
        if (pkg.isBlank() || pkg == packageName) return

        val ctx = applicationContext
        val nowMs = System.currentTimeMillis()

        // Reconciliação leve de Foco vindo do site/notebook (máx. 1 vez a cada 20s enquanto tela ativa)
        if (nowMs - lastFocusCheckMs > 20_000L && MedusaPrefs.getToken(ctx).isNotBlank()) {
            lastFocusCheckMs = nowMs
            scope.launch {
                FocusDndController.pollAndApplyPendingCommands(ctx)
            }
        }

        val appInfo = TRACKED_PACKAGES[pkg] ?: return
        val todayStr = LocalDate.now().toString()
        if (MedusaPrefs.isShieldPausedToday(ctx, todayStr)) return
        if (MedusaPrefs.isShieldPassActive(ctx, appInfo.first, nowMs)) return
        if (nowMs - lastTriggerMs < 2500L) return

        val focusActive = FocusDndController.isDoNotDisturbActive(ctx)
        val usageList = ScreenTimeGuardian.getTodaySocialUsage(ctx)
        val tracked = usageList.find { it.key == appInfo.first }
        val minsToday = tracked?.minutesToday ?: 0
        val limitMins = tracked?.limitMinutes ?: MedusaPrefs.getSocialLimitMinutes(ctx)

        if (!focusActive && minsToday < limitMins) return

        lastTriggerMs = nowMs
        val shieldIntent = Intent(ctx, DistractionShieldActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(DistractionShieldActivity.EXTRA_APP_KEY, appInfo.first)
            putExtra(DistractionShieldActivity.EXTRA_APP_LABEL, appInfo.second)
            putExtra(DistractionShieldActivity.EXTRA_MINUTES_TODAY, minsToday)
            putExtra(DistractionShieldActivity.EXTRA_LIMIT_MINUTES, limitMins)
            putExtra(DistractionShieldActivity.EXTRA_FOCUS_ACTIVE, focusActive)
        }
        startActivity(shieldIntent)
    }

    override fun onInterrupt() {
        // Nada a limpar
    }

    companion object {
        private val TRACKED_PACKAGES = mapOf(
            "com.zhiliaoapp.musically" to ("tiktok" to "TikTok"),
            "com.ss.android.ugc.trill" to ("tiktok" to "TikTok"),
            "com.instagram.android" to ("instagram" to "Instagram"),
            "com.google.android.youtube" to ("youtube" to "YouTube"),
        )

        fun isServiceEnabled(context: Context): Boolean {
            return try {
                val enabled = Settings.Secure.getString(
                    context.contentResolver,
                    Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES,
                ).orEmpty()
                val splitter = TextUtils.SimpleStringSplitter(':')
                splitter.setString(enabled)
                val target = "${context.packageName}/${MedusaShieldAccessibilityService::class.java.name}"
                val shortTarget = "${context.packageName}/.usage.MedusaShieldAccessibilityService"
                while (splitter.hasNext()) {
                    val item = splitter.next()
                    if (item.equals(target, ignoreCase = true) || item.equals(shortTarget, ignoreCase = true)) {
                        return true
                    }
                }
                false
            } catch (_: Exception) {
                false
            }
        }
    }
}
