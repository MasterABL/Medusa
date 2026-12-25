package com.medusa.personalos.commute

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.bluetooth.BluetoothDevice
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import com.medusa.personalos.MainActivity
import com.medusa.personalos.focus.FocusDndController
import java.time.LocalTime

/**
 * 1) Ritual da Tomada à noite: plugou pra carregar depois das 21h30 -> liga Não Perturbe + aviso suave.
 * 2) Modo Ônibus pelo Fone Bluetooth: conectou fone -> oferece 1 toque pra ouvir o resumo do dia.
 */
class BluetoothAndPowerReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_POWER_CONNECTED -> {
                val now = LocalTime.now()
                if (now.isAfter(LocalTime.of(21, 30)) || now.isBefore(LocalTime.of(5, 0))) {
                    val dndOn = FocusDndController.setDoNotDisturb(context, true)
                    showSoftNotification(
                        context = context,
                        notifId = 6101,
                        title = "Boa noite · Ritual de descanso",
                        body = if (dndOn) {
                            "Celular na tomada: Não Perturbe ligado para você dormir tranquilo."
                        } else {
                            "Celular na tomada: hora de desacelerar e preparar amanhã."
                        },
                        autoSpeak = false,
                    )
                }
            }

            BluetoothDevice.ACTION_ACL_CONNECTED -> {
                showSoftNotification(
                    context = context,
                    notifId = 6102,
                    title = "Fone conectado · Modo Ônibus",
                    body = "Toque para ouvir seu resumo falado do dia sem olhar a tela.",
                    autoSpeak = true,
                )
            }
        }
    }

    private fun showSoftNotification(
        context: Context,
        notifId: Int,
        title: String,
        body: String,
        autoSpeak: Boolean,
    ) {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val ch = NotificationChannel(
                "medusa_rituais",
                "Medusa · Rotina & Ônibus",
                NotificationManager.IMPORTANCE_DEFAULT,
            )
            nm.createNotificationChannel(ch)
        }
        val openIntent = Intent(context, MainActivity::class.java).apply {
            putExtra("auto_speak_briefing", autoSpeak)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pi = PendingIntent.getActivity(
            context,
            notifId,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val notif = NotificationCompat.Builder(context, "medusa_rituais")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentTitle(title)
            .setContentText(body)
            .setContentIntent(pi)
            .setAutoCancel(true)
            .build()
        nm.notify(notifId, notif)
    }
}
