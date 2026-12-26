package com.medusa.personalos.health

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.focus.FocusDndController
import com.medusa.personalos.location.MedusaLocationHelper
import com.medusa.personalos.network.MedusaApiClient
import com.medusa.personalos.update.AppUpdateManager
import com.medusa.personalos.usage.ScreenTimeGuardian
import com.medusa.personalos.widget.MedusaWidgetProvider
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.util.concurrent.TimeUnit

/**
 * Worker periódico do Medusa Android (Fase 5B):
 * 1) Lê agregados oficiais do Health Connect (passos, sono, FC média, calorias e treinos).
 * 2) Envia snapshot diário para /api/android/health (alimentando Corpo e Painel "Agora").
 * 3) Aplica comandos pendentes de Não Perturbe (/api/android/focus).
 */
class HealthConnectSyncWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        // 1. Aplica comandos pendentes de Não Perturbe / Modo Foco
        FocusDndController.pollAndApplyPendingCommands(applicationContext)

        // 2. Lê dados reais do Health Connect (se disponível e autorizado)
        syncHealthNow(applicationContext)

        // 3. Atualiza localização exata (GPS) e contexto de Wi-Fi se autorizado
        if (MedusaLocationHelper.hasLocationPermission(applicationContext)) {
            MedusaLocationHelper.syncLocationAndWifiContext(applicationContext)
        }

        // 4. Guardião de Tempo de Tela (avisa gentilmente se TikTok/Instagram/YouTube bater o limite diário)
        ScreenTimeGuardian.checkAndNotifyIfLimitReached(applicationContext)

        // 5. Verifica se saiu uma versão nova do Medusa OS e avisa por notificação
        val update = AppUpdateManager.checkForUpdate(applicationContext)
        if (update != null) {
            AppUpdateManager.notifyUpdateAvailable(applicationContext, update)
        }
        return Result.success()
    }

    companion object {
        val REQUIRED_PERMISSIONS: Set<String> = setOf(
            HealthPermission.getReadPermission(StepsRecord::class),
            HealthPermission.getReadPermission(SleepSessionRecord::class),
            HealthPermission.getReadPermission(HeartRateRecord::class),
            HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class),
            HealthPermission.getReadPermission(ExerciseSessionRecord::class),
        )

        fun schedulePeriodic(context: Context) {
            val req = PeriodicWorkRequestBuilder<HealthConnectSyncWorker>(15, TimeUnit.MINUTES)
                .build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                "medusa_android_bridge_sync",
                ExistingPeriodicWorkPolicy.UPDATE,
                req,
            )
        }

        suspend fun syncHealthNow(context: Context): String {
            val sdkStatus = HealthConnectClient.getSdkStatus(context)
            if (sdkStatus != HealthConnectClient.SDK_AVAILABLE) {
                return "Health Connect indisponível neste aparelho."
            }

            val client = HealthConnectClient.getOrCreate(context)
            val granted = client.permissionController.getGrantedPermissions()
            if (granted.isEmpty()) {
                return "Permissões do Health Connect ainda não concedidas."
            }

            val zone = ZoneId.systemDefault()
            val today = LocalDate.now(zone)
            val startOfDay = today.atStartOfDay(zone).toInstant()
            val now = Instant.now()
            val sleepStart = today.minusDays(1).atTime(20, 0).atZone(zone).toInstant()

            var steps = 0L
            var avgHr: Long? = null
            var activeKcal = 0L
            var exerciseMin = 0L
            var sleepMin = 0L
            var anyReadSucceeded = false

            try {
                val dayAgg = client.aggregate(
                    AggregateRequest(
                        metrics = setOf(
                            StepsRecord.COUNT_TOTAL,
                            HeartRateRecord.BPM_AVG,
                            ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL,
                            ExerciseSessionRecord.EXERCISE_DURATION_TOTAL,
                        ),
                        timeRangeFilter = TimeRangeFilter.between(startOfDay, now),
                    ),
                )
                steps = dayAgg[StepsRecord.COUNT_TOTAL] ?: 0L
                avgHr = dayAgg[HeartRateRecord.BPM_AVG]
                activeKcal = dayAgg[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.inKilocalories?.toLong() ?: 0L
                exerciseMin = dayAgg[ExerciseSessionRecord.EXERCISE_DURATION_TOTAL]?.toMinutes() ?: 0L
                anyReadSucceeded = true
            } catch (_: Exception) {
                // Alguma permissão parcial pode não ter sido concedida
            }

            try {
                val sleepAgg = client.aggregate(
                    AggregateRequest(
                        metrics = setOf(SleepSessionRecord.SLEEP_DURATION_TOTAL),
                        timeRangeFilter = TimeRangeFilter.between(sleepStart, now),
                    ),
                )
                sleepMin = sleepAgg[SleepSessionRecord.SLEEP_DURATION_TOTAL]?.toMinutes() ?: 0L
                anyReadSucceeded = true
            } catch (_: Exception) {
                // Permissão de sono opcional
            }

            // Nunca sobrescreve dados reais com tudo zerado quando a leitura falhou por falta de permissão
            if (!anyReadSucceeded) {
                return "Falha ao ler Health Connect — dados anteriores preservados."
            }
            if (steps == 0L && activeKcal == 0L && sleepMin == 0L && avgHr == null && exerciseMin == 0L) {
                return "Aguardando novos dados do relógio (sem sobrescrever leitura anterior)."
            }

            val sent = MedusaApiClient.postHealthSnapshot(
                context = context,
                snapshotDate = today.toString(),
                stepsCount = steps,
                sleepMinutes = sleepMin,
                avgHeartRate = avgHr,
                activeCalories = activeKcal,
                exerciseMinutes = exerciseMin,
            )

            val summary = "$steps passos · ${activeKcal} kcal · ${sleepMin / 60}h${sleepMin % 60}m sono"
            MedusaPrefs.saveLastHealthSummary(context, summary)
            MedusaPrefs.saveHealthNumbers(context, steps.toInt(), activeKcal.toInt(), sleepMin.toInt())
            MedusaWidgetProvider.updateAll(context)

            return if (sent) {
                "Sincronizado: $summary"
            } else {
                "Lido ($steps passos), mas faltou token válido para enviar ao Medusa."
            }
        }
    }
}
