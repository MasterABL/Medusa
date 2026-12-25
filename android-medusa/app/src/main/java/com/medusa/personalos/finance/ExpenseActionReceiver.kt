package com.medusa.personalos.finance

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import com.medusa.personalos.network.MedusaApiClient
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

/**
 * Recebe cliques nos botões [Confirmar gasto ✓] e [Ignorar] direto da notificação
 * (funciona tanto no celular quanto espelhado no smartwatch!).
 */
class ExpenseActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val pendingId = intent.getStringExtra(EXTRA_PENDING_ID).orEmpty()
        val action = intent.getStringExtra(EXTRA_ACTION).orEmpty()
        val notifId = intent.getIntExtra(EXTRA_NOTIF_ID, 0)
        if (pendingId.isBlank() || action.isBlank()) return

        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        if (notifId != 0) nm?.cancel(notifId)

        val pendingResult = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                MedusaApiClient.confirmPendingExpense(context.applicationContext, pendingId, action)
            } finally {
                pendingResult.finish()
            }
        }
    }

    companion object {
        private const val CHANNEL_ID = "medusa_quanto_sobra"
        const val EXTRA_PENDING_ID = "pending_id"
        const val EXTRA_ACTION = "expense_action"
        const val EXTRA_NOTIF_ID = "notif_id"

        fun showQuantoSobraNotification(
            context: Context,
            pendingId: String,
            title: String,
            body: String,
        ) {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val ch = NotificationChannel(
                    CHANNEL_ID,
                    "Medusa · Quanto Me Sobra",
                    NotificationManager.IMPORTANCE_HIGH,
                )
                nm.createNotificationChannel(ch)
            }

            val notifId = (System.currentTimeMillis() % 100000).toInt() + 5000

            val confirmIntent = Intent(context, ExpenseActionReceiver::class.java).apply {
                putExtra(EXTRA_PENDING_ID, pendingId)
                putExtra(EXTRA_ACTION, "confirm")
                putExtra(EXTRA_NOTIF_ID, notifId)
            }
            val confirmPi = PendingIntent.getBroadcast(
                context,
                notifId + 1,
                confirmIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            )

            val ignoreIntent = Intent(context, ExpenseActionReceiver::class.java).apply {
                putExtra(EXTRA_PENDING_ID, pendingId)
                putExtra(EXTRA_ACTION, "ignore")
                putExtra(EXTRA_NOTIF_ID, notifId)
            }
            val ignorePi = PendingIntent.getBroadcast(
                context,
                notifId + 2,
                ignoreIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            )

            val notif = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .addAction(0, "Confirmar ✓", confirmPi)
                .addAction(0, "Ignorar", ignorePi)
                .setAutoCancel(true)
                .build()

            nm.notify(notifId, notif)
        }
    }
}
