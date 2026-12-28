package com.medusa.personalos.notifications

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.medusa.personalos.MainActivity
import com.medusa.personalos.R
import com.medusa.personalos.data.MedusaPrefs
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.time.Instant
import java.util.concurrent.TimeUnit

/** Consulta avisos vencidos com a chave do aparelho e exibe uma vez por job. */
object NativeNotificationSync {
    private const val CHANNEL = "medusa_vivo"
    private const val PREFS = "medusa_native_notifications"
    private val http = OkHttpClient.Builder().callTimeout(20, TimeUnit.SECONDS).build()

    fun poll(context: Context) {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.createNotificationChannel(NotificationChannel(CHANNEL, "Medusa Vivo", NotificationManager.IMPORTANCE_HIGH))
        val canNotify = Build.VERSION.SDK_INT < 33 ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
        if (!canNotify || !manager.areNotificationsEnabled() ||
            manager.getNotificationChannel(CHANNEL)?.importance == NotificationManager.IMPORTANCE_NONE) return
        val saved = prefs.getString("cursor_since", null) ?: prefs.getString("since", null)
        var since = saved ?: Instant.now().minusSeconds(15 * 60).toString()
        // Keep the initial window even if the first request fails offline.
        if (saved == null && !prefs.edit().putString("cursor_since", since).commit()) return
        var afterId = prefs.getString("cursor_after_id", null)
        val batch = NotificationBatch()
        // A cursor is saved after each complete page, so a failed request resumes without losing jobs.
        for (page in 0 until 20) {
            val url = MedusaPrefs.getBaseUrl(context) +
                "/api/android/notification-feed?since=" + java.net.URLEncoder.encode(since, "UTF-8") +
                (afterId?.let { "&afterId=" + java.net.URLEncoder.encode(it, "UTF-8") } ?: "")
            val request = Request.Builder().url(url).header("Authorization", "Bearer $token").build()
            val result = try {
                http.newCall(request).execute().use { response ->
                    if (!response.isSuccessful) return
                    JSONObject(response.body?.string().orEmpty())
                }
            } catch (_: Exception) { return }
            if (!result.optBoolean("ok")) return
            val notifications = result.optJSONArray("notifications") ?: return
            val next = result.optString("cursorSince")
            val more = result.optBoolean("hasMore")
            val tie = result.optString("cursorAfterId").takeIf { it.isNotBlank() && it != "null" }
            if (!batch.canAdvance(next, tie, more, since, afterId)) return
            for (index in 0 until notifications.length()) {
                val item = notifications.optJSONObject(index) ?: return
                val id = item.optString("id")
                if (id.isBlank() || id == "null") return
                if (!batch.take(id, prefs.getBoolean("seen_$id", false))) continue
                val intent = Intent(context, MainActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                }
                val notificationId = id.hashCode() and Int.MAX_VALUE
                val pending = PendingIntent.getActivity(context, notificationId, intent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                val notification = NotificationCompat.Builder(context, CHANNEL)
                    .setSmallIcon(R.drawable.ic_medusa_notif)
                    .setContentTitle(item.optString("title", "Medusa"))
                    .setContentText(item.optString("body", "Abra o Medusa para ver os detalhes."))
                    .setStyle(NotificationCompat.BigTextStyle().bigText(item.optString("body")))
                    .setContentIntent(pending)
                    .setAutoCancel(true)
                    .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
                    .setOnlyAlertOnce(true)
                    .setSilent(batch.silent(java.time.ZonedDateTime.now(MedusaPrefs.BRT_ZONE).hour))
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .build()
                try { manager.notify(id, notificationId, notification) } catch (_: SecurityException) { return }
                prefs.edit().putBoolean("seen_$id", true).apply()
            }
            if (!prefs.edit().putString("cursor_since", next).putString("cursor_after_id", tie).commit()) return
            if (!more) return
            since = next
            afterId = tie
        }
    }
}
