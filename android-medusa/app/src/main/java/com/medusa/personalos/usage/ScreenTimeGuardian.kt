package com.medusa.personalos.usage

import android.app.AppOpsManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.os.Build
import android.os.Process
import androidx.core.app.NotificationCompat
import com.medusa.personalos.MainActivity
import com.medusa.personalos.R
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.network.MedusaApiClient
import java.time.LocalDate

data class TrackedAppUsage(
    val key: String,
    val label: String,
    val minutesToday: Int,
    val limitMinutes: Int,
)

/**
 * Guardião de Tempo de Tela (v1.5 · Entrega além do pedido!):
 * Usa apenas estatísticas oficiais do Android (UsageStatsManager) para medir minutos diários
 * em TikTok, Instagram e YouTube — sem nunca gravar a tela nem ler mensagens.
 * Quando um app bate o limite escolhido, envia um aviso pastel suave (que também vibra no relógio)
 * com botão de 1 toque para ativar o Modo Foco.
 */
object ScreenTimeGuardian {
    private const val CHANNEL_ID = "medusa_screen_time_v1"
    private const val PASTEL_BLUSH_ARGB = 0xFFF0A8B0.toInt()

    private val TRACKED_GROUPS = listOf(
        Triple("tiktok", "TikTok", setOf("com.zhiliaoapp.musically", "com.ss.android.ugc.trill")),
        Triple("instagram", "Instagram", setOf("com.instagram.android")),
        Triple("youtube", "YouTube", setOf("com.google.android.youtube")),
    )

    fun hasUsageAccess(context: Context): Boolean {
        return try {
            val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as? AppOpsManager ?: return false
            val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                appOps.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
            } else {
                @Suppress("DEPRECATION")
                appOps.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
            }
            mode == AppOpsManager.MODE_ALLOWED
        } catch (_: Exception) {
            false
        }
    }

    fun getTodaySocialUsage(context: Context): List<TrackedAppUsage> {
        val limit = MedusaPrefs.getSocialLimitMinutes(context)
        if (!hasUsageAccess(context)) {
            return TRACKED_GROUPS.map { (key, label, _) -> TrackedAppUsage(key, label, 0, limit) }
        }

        val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager
            ?: return TRACKED_GROUPS.map { (key, label, _) -> TrackedAppUsage(key, label, 0, limit) }

        val zone = MedusaPrefs.BRT_ZONE
        val startMs = LocalDate.now(zone).atStartOfDay(zone).toInstant().toEpochMilli()
        val nowMs = System.currentTimeMillis()

        val allTrackedPackages = TRACKED_GROUPS.flatMap { it.third }.toSet()
        val foregroundStart = mutableMapOf<String, Long>()
        val totalMsByPkg = mutableMapOf<String, Long>()

        try {
            val events = usm.queryEvents(startMs, nowMs)
            val event = UsageEvents.Event()
            // Teto de 30 min para qualquer evento sem ACTIVITY_PAUSED (evita inflar TikTok/Insta/YouTube no HyperOS)
            val maxSessionMs = 30L * 60L * 1000L
            while (events.hasNextEvent()) {
                events.getNextEvent(event)
                // Ao apagar ou travar a tela, fecha TODAS as sessões abertas para nunca contar horas dormindo!
                if (
                    event.eventType == UsageEvents.Event.SCREEN_NON_INTERACTIVE ||
                    event.eventType == UsageEvents.Event.KEYGUARD_SHOWN
                ) {
                    for ((openPkg, started) in foregroundStart) {
                        val delta = (event.timeStamp - started).coerceIn(0L, maxSessionMs)
                        if (delta > 0L) {
                            totalMsByPkg[openPkg] = (totalMsByPkg[openPkg] ?: 0L) + delta
                        }
                    }
                    foregroundStart.clear()
                    continue
                }
                val pkg = event.packageName ?: continue
                if (event.eventType == UsageEvents.Event.ACTIVITY_RESUMED) {
                    // Se outro app assumiu o primeiro plano e o HyperOS omitiu ACTIVITY_PAUSED, fecha os abertos
                    val toClose = foregroundStart.keys.filter { it != pkg }
                    for (openPkg in toClose) {
                        val started = foregroundStart.remove(openPkg) ?: continue
                        val delta = (event.timeStamp - started).coerceIn(0L, maxSessionMs)
                        if (delta > 0L) {
                            totalMsByPkg[openPkg] = (totalMsByPkg[openPkg] ?: 0L) + delta
                        }
                    }
                    if (pkg in allTrackedPackages) {
                        foregroundStart[pkg] = event.timeStamp
                    }
                    continue
                }
                if (pkg !in allTrackedPackages) continue
                when (event.eventType) {
                    UsageEvents.Event.ACTIVITY_PAUSED,
                    UsageEvents.Event.ACTIVITY_STOPPED -> {
                        val started = foregroundStart.remove(pkg)
                        if (started != null && event.timeStamp > started) {
                            val delta = (event.timeStamp - started).coerceAtMost(maxSessionMs)
                            totalMsByPkg[pkg] = (totalMsByPkg[pkg] ?: 0L) + delta
                        }
                    }
                }
            }
            // Se algum app ainda estiver aberto agora (limitado a 30 min sem pausa), soma até agora
            for ((pkg, started) in foregroundStart) {
                if (nowMs > started) {
                    val delta = (nowMs - started).coerceAtMost(maxSessionMs)
                    totalMsByPkg[pkg] = (totalMsByPkg[pkg] ?: 0L) + delta
                }
            }
        } catch (_: Exception) {
            // Fallback seguro caso o fabricante restrinja eventos
        }

        return TRACKED_GROUPS.map { (key, label, pkgs) ->
            val ms = pkgs.sumOf { totalMsByPkg[it] ?: 0L }
            val mins = (ms / 60_000L).toInt().coerceAtLeast(0)
            TrackedAppUsage(key = key, label = label, minutesToday = mins, limitMinutes = limit)
        }
    }

    fun checkAndNotifyIfLimitReached(context: Context): List<TrackedAppUsage> {
        val list = getTodaySocialUsage(context)
        if (!hasUsageAccess(context)) return list
        val todayStr = MedusaPrefs.getTodayBrtIso()

        for (item in list) {
            if (item.minutesToday >= item.limitMinutes && !MedusaPrefs.wasSocialAlertSent(context, item.key, todayStr)) {
                MedusaPrefs.markSocialAlertSent(context, item.key, todayStr)
                showGentleLimitAlert(context, item)
            }
        }
        syncToCloud(context, list)
        return list
    }

    fun syncToCloud(context: Context, cachedList: List<TrackedAppUsage>? = null) {
        if (!hasUsageAccess(context)) return
        val list = cachedList ?: getTodaySocialUsage(context)
        val tiktok = list.find { it.key == "tiktok" }?.minutesToday ?: 0
        val insta = list.find { it.key == "instagram" }?.minutesToday ?: 0
        val yt = list.find { it.key == "youtube" }?.minutesToday ?: 0
        val limit = MedusaPrefs.getSocialLimitMinutes(context)
        val todayBrt = MedusaPrefs.getTodayBrtIso()
        val shieldOn = hasUsageAccess(context) &&
            !MedusaPrefs.isShieldPausedToday(context, todayBrt)
        MedusaApiClient.postScreenTime(
            context = context,
            usageDate = todayBrt,
            tiktokMinutes = tiktok,
            instagramMinutes = insta,
            youtubeMinutes = yt,
            limitMinutes = limit,
            shieldActive = shieldOn,
        )
    }

    private fun showGentleLimitAlert(context: Context, item: TrackedAppUsage) {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val ch = NotificationChannel(
                CHANNEL_ID,
                "Medusa · Guardião de Tela",
                NotificationManager.IMPORTANCE_HIGH,
            ).apply {
                description = "Lembretes gentis quando TikTok, Instagram ou YouTube atingem o limite diário"
            }
            nm.createNotificationChannel(ch)
        }

        val notifId = 8100 + item.key.hashCode().and(0xFF)

        val focusIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra("enable_focus_now", true)
        }
        val focusPi = PendingIntent.getActivity(
            context,
            notifId + 1,
            focusIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

        val largeIcon = try {
            BitmapFactory.decodeResource(context.resources, R.mipmap.ic_launcher)
        } catch (_: Exception) {
            null
        }

        val title = "Pausa no ${item.label} · ${item.minutesToday} min hoje"
        val body = "Você chegou no seu limite de ${item.limitMinutes} min no ${item.label}. Que tal respirar fundo ou ligar o Modo Foco?"

        val builder = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_medusa_notif)
            .setColor(PASTEL_BLUSH_ARGB)
            .setSubText("Guardião de Tela")
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(
                NotificationCompat.BigTextStyle()
                    .setBigContentTitle(title)
                    .bigText(body)
                    .setSummaryText("Medusa OS · Foco"),
            )
            .setContentIntent(focusPi)
            .addAction(0, "Ativar Modo Foco", focusPi)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)

        if (largeIcon != null) {
            builder.setLargeIcon(largeIcon)
        }

        nm.notify(notifId, builder.build())
    }
}
