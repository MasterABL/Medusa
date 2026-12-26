package com.medusa.personalos.commute

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.bluetooth.BluetoothClass
import android.bluetooth.BluetoothDevice
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.os.Build
import androidx.core.app.NotificationCompat
import com.medusa.personalos.MainActivity
import com.medusa.personalos.R
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.focus.FocusDndController
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalTime

/**
 * 1) Ritual da Tomada à noite: plugou pra carregar depois das 21h30 -> liga Não Perturbe + aviso suave preparando amanhã.
 * 2) Gatilho de Virada de Turno (Modo Ônibus pelo Fone Bluetooth): conectou fone -> oferece 1 toque pra ouvir o resumo na voz Gemini.
 */
class BluetoothAndPowerReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_POWER_CONNECTED -> {
                val now = LocalTime.now()
                if (now.isAfter(LocalTime.of(21, 30)) || now.isBefore(LocalTime.of(5, 0))) {
                    // Ritual de descanso com expiração máxima às 06:20 (~8h) e desligamento ao tirar da tomada
                    val dndOn = FocusDndController.setDoNotDisturb(context, true, durationMinutes = 510)
                    showSoftNotification(
                        context = context,
                        notifId = 6101,
                        subText = "Ritual de descanso",
                        title = "Boa noite · Hora de desacelerar",
                        body = if (dndOn) {
                            "Celular na tomada: Não Perturbe ligado (desliga ao tirar da tomada). Bom descanso!"
                        } else {
                            "Celular na tomada: hora de desacelerar e preparar amanhã."
                        },
                        actionLabel = "Ouvir resumo",
                        autoSpeak = false,
                        accentColor = 0xFFC6B7F5.toInt(),
                    )
                }
            }

            Intent.ACTION_POWER_DISCONNECTED -> {
                // Desliga o Não Perturbe apenas se foi ligado pelo próprio Medusa (nunca mexe no DND manual)
                if (FocusDndController.isMedusaFocusOwned(context)) {
                    val now = LocalTime.now()
                    if (now.isAfter(LocalTime.of(5, 0)) && now.isBefore(LocalTime.of(10, 0))) {
                        FocusDndController.setDoNotDisturb(context, false)
                    }
                }
            }

            BluetoothDevice.ACTION_ACL_CONNECTED -> {
                // Só oferece Modo Ônibus para fones/áudio Bluetooth — ignora relógio, teclado ou periféricos!
                val device: BluetoothDevice? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE, BluetoothDevice::class.java)
                } else {
                    @Suppress("DEPRECATION")
                    intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE)
                }
                val isAudioDevice = try {
                    val major = device?.bluetoothClass?.majorDeviceClass
                    major == BluetoothClass.Device.Major.AUDIO_VIDEO
                } catch (_: SecurityException) {
                    false
                }
                if (!isAudioDevice) return

                val now = LocalTime.now()
                val place = MedusaPrefs.getActivePlace(context)
                val dow = LocalDate.now().dayOfWeek
                val isAfterToppan = place == "TOPPAN" || (dow != DayOfWeek.SATURDAY && dow != DayOfWeek.SUNDAY && now.hour in 13..15)
                val isMorningBus = now.hour in 6..8
                val title = when {
                    isAfterToppan -> "Saindo do turno · Modo Ônibus"
                    isMorningBus -> "Bom trajeto · Resumo da manhã"
                    else -> "Fone conectado · Modo Ônibus"
                }
                showSoftNotification(
                    context = context,
                    notifId = 6102,
                    subText = "Voz Gemini PT-BR",
                    title = title,
                    body = "Toque para ouvir agenda, faturas e passos em 25s sem olhar a tela.",
                    actionLabel = "Ouvir agora (25s)",
                    autoSpeak = true,
                    accentColor = 0xFF9ACBF5.toInt(),
                )
            }
        }
    }

    private fun showSoftNotification(
        context: Context,
        notifId: Int,
        subText: String,
        title: String,
        body: String,
        actionLabel: String,
        autoSpeak: Boolean,
        accentColor: Int,
    ) {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val ch = NotificationChannel(
                "medusa_rituais_v2",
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
        val largeIcon = try {
            BitmapFactory.decodeResource(context.resources, R.mipmap.ic_launcher)
        } catch (_: Exception) {
            null
        }
        val builder = NotificationCompat.Builder(context, "medusa_rituais_v2")
            .setSmallIcon(R.drawable.ic_medusa_notif)
            .setColor(accentColor)
            .setSubText(subText)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(pi)
            .addAction(0, actionLabel, pi)
            .setAutoCancel(true)
        if (largeIcon != null) builder.setLargeIcon(largeIcon)
        nm.notify(notifId, builder.build())
    }
}
