package com.medusa.personalos.health

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.HealthConnectFeatures
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.RestingHeartRateRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.medusa.personalos.data.DailyHealthCache
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.focus.FocusDndController
import com.medusa.personalos.location.MedusaLocationHelper
import com.medusa.personalos.network.MedusaApiClient
import com.medusa.personalos.notifications.NativeNotificationSync
import com.medusa.personalos.service.MedusaNotificationListenerService
import com.medusa.personalos.update.AppUpdateManager
import com.medusa.personalos.usage.ScreenTimeGuardian
import com.medusa.personalos.widget.MedusaWidgetProvider
import org.json.JSONObject
import java.time.Instant
import java.time.LocalDate
import java.util.concurrent.TimeUnit

/**
 * Worker periódico do Medusa Android (v1.7.0):
 * 1) Lê Health Connect em 2º plano (quando suportado e autorizado), incluindo RestingHeartRateRecord.
 * 2) Proteção Anti-Zero no fuso America/Sao_Paulo: atraso do Mi Fitness nunca zera passos/sono já lidos no dia.
 * 3) Freio de bateria no HyperOS: pula GPS na madrugada (23h–06h BRT), bateria < 15% sem tomada
 *    e reutiliza posição no mesmo Wi-Fi memorizado (Casa, TOPPAN, Faculdade).
 */
class HealthConnectSyncWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        NativeNotificationSync.poll(applicationContext)

        // 0. Reenvia compras bancárias filtradas que ficaram na fila local durante queda de rede
        MedusaNotificationListenerService.flushQueuedExpenseRetries(applicationContext)

        // 1. Aplica comandos pendentes de Não Perturbe / Modo Foco (respeitando regra TOPPAN som livre)
        FocusDndController.pollAndApplyPendingCommands(applicationContext)

        // 2. Lê dados reais do Health Connect (com suporte a 2º plano + batimento em repouso + proteção anti-zero)
        syncHealthNow(applicationContext)

        // 3. Atualiza contexto leve de Wi-Fi sempre (zero GPS) e só sincroniza localização fora da madrugada / bateria fraca
        MedusaLocationHelper.applyWifiContextOnly(applicationContext)
        if (
            MedusaLocationHelper.hasLocationPermission(applicationContext) &&
            !MedusaLocationHelper.shouldSkipBackgroundGps(applicationContext)
        ) {
            MedusaLocationHelper.syncLocationAndWifiContext(applicationContext, forceActiveGps = false)
        }

        // 4. Guardião de Tempo de Tela (avisa gentilmente se TikTok/Instagram/YouTube bater o limite diário)
        ScreenTimeGuardian.checkAndNotifyIfLimitReached(applicationContext)

        // 5. Verifica atualização fora do horário de sono
        if (!MedusaLocationHelper.isRestWindowBrt()) {
            val update = AppUpdateManager.checkForUpdate(applicationContext)
            if (update != null) {
                AppUpdateManager.notifyUpdateAvailable(applicationContext, update)
            }
        }
        return Result.success()
    }

    companion object {
        val BASE_HEALTH_PERMISSIONS: Set<String> = setOf(
            HealthPermission.getReadPermission(StepsRecord::class),
            HealthPermission.getReadPermission(SleepSessionRecord::class),
            HealthPermission.getReadPermission(HeartRateRecord::class),
            HealthPermission.getReadPermission(RestingHeartRateRecord::class),
            HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class),
            HealthPermission.getReadPermission(ExerciseSessionRecord::class),
        )

        val REQUIRED_PERMISSIONS: Set<String>
            get() = BASE_HEALTH_PERMISSIONS

        fun isBackgroundReadSupported(client: HealthConnectClient): Boolean {
            return try {
                client.features.getFeatureStatus(
                    HealthConnectFeatures.FEATURE_READ_HEALTH_DATA_IN_BACKGROUND,
                ) == HealthConnectFeatures.FEATURE_STATUS_AVAILABLE
            } catch (_: Throwable) {
                false
            }
        }

        fun buildPermissionsToRequest(context: Context): Set<String> {
            return try {
                if (HealthConnectClient.getSdkStatus(context) != HealthConnectClient.SDK_AVAILABLE) {
                    return BASE_HEALTH_PERMISSIONS
                }
                val client = HealthConnectClient.getOrCreate(context)
                if (isBackgroundReadSupported(client)) {
                    BASE_HEALTH_PERMISSIONS + HealthPermission.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND
                } else {
                    BASE_HEALTH_PERMISSIONS
                }
            } catch (_: Throwable) {
                BASE_HEALTH_PERMISSIONS
            }
        }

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
            val granted = try {
                client.permissionController.getGrantedPermissions()
            } catch (_: Exception) {
                emptySet()
            }
            if (granted.isEmpty()) {
                return "Permissões do Health Connect ainda não concedidas."
            }

            val zone = MedusaPrefs.BRT_ZONE
            val today = LocalDate.now(zone)
            val todayIso = today.toString()
            val startOfDay = today.atStartOfDay(zone).toInstant()
            val now = Instant.now()
            val sleepStart = today.minusDays(1).atTime(20, 0).atZone(zone).toInstant()

            val cached = MedusaPrefs.getDailyHealthCache(context, todayIso)

            val hasSteps = HealthPermission.getReadPermission(StepsRecord::class) in granted
            val hasSleep = HealthPermission.getReadPermission(SleepSessionRecord::class) in granted
            val hasHr = HealthPermission.getReadPermission(HeartRateRecord::class) in granted
            val hasRestingHr = HealthPermission.getReadPermission(RestingHeartRateRecord::class) in granted
            val hasKcal = HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class) in granted
            val hasExercise = HealthPermission.getReadPermission(ExerciseSessionRecord::class) in granted
            val bgSupported = isBackgroundReadSupported(client)
            val bgGranted = HealthPermission.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND in granted

            var steps = 0L
            var avgHr: Long? = null
            var restingHr: Long? = null
            var restingHrTime: Instant? = null
            var activeKcal = 0L
            var exerciseMin = 0L
            var sleepMin = 0L
            var anyReadSucceeded = false

            if (hasSteps && hasHr && hasKcal && hasExercise) {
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
                    // Se falhar em segundo plano ou por permissão parcial, tenta individualmente abaixo
                }
            }

            if (!anyReadSucceeded) {
                if (hasSteps) {
                    try {
                        val res = client.aggregate(
                            AggregateRequest(
                                metrics = setOf(StepsRecord.COUNT_TOTAL),
                                timeRangeFilter = TimeRangeFilter.between(startOfDay, now),
                            ),
                        )
                        steps = res[StepsRecord.COUNT_TOTAL] ?: 0L
                        anyReadSucceeded = true
                    } catch (_: Exception) {}
                }
                if (hasHr) {
                    try {
                        val res = client.aggregate(
                            AggregateRequest(
                                metrics = setOf(HeartRateRecord.BPM_AVG),
                                timeRangeFilter = TimeRangeFilter.between(startOfDay, now),
                            ),
                        )
                        avgHr = res[HeartRateRecord.BPM_AVG]
                        anyReadSucceeded = true
                    } catch (_: Exception) {}
                }
                if (hasKcal) {
                    try {
                        val res = client.aggregate(
                            AggregateRequest(
                                metrics = setOf(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL),
                                timeRangeFilter = TimeRangeFilter.between(startOfDay, now),
                            ),
                        )
                        activeKcal = res[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.inKilocalories?.toLong() ?: 0L
                        anyReadSucceeded = true
                    } catch (_: Exception) {}
                }
                if (hasExercise) {
                    try {
                        val res = client.aggregate(
                            AggregateRequest(
                                metrics = setOf(ExerciseSessionRecord.EXERCISE_DURATION_TOTAL),
                                timeRangeFilter = TimeRangeFilter.between(startOfDay, now),
                            ),
                        )
                        exerciseMin = res[ExerciseSessionRecord.EXERCISE_DURATION_TOTAL]?.toMinutes() ?: 0L
                        anyReadSucceeded = true
                    } catch (_: Exception) {}
                }
            }

            if (hasSleep) {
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
                    // Permissão de sono opcional ou bloqueio temporário em 2º plano
                }
            }

            if (hasRestingHr) {
                try {
                    val restRes = client.readRecords(
                        ReadRecordsRequest(
                            recordType = RestingHeartRateRecord::class,
                            timeRangeFilter = TimeRangeFilter.between(sleepStart, now),
                        ),
                    )
                    val latestRest = restRes.records
                        .filter { it.beatsPerMinute in 30L..220L }
                        .maxByOrNull { it.time }
                    if (latestRest != null) {
                        restingHr = latestRest.beatsPerMinute
                        restingHrTime = latestRest.time
                    } else {
                        val restAgg = client.aggregate(
                            AggregateRequest(
                                metrics = setOf(RestingHeartRateRecord.BPM_AVG),
                                timeRangeFilter = TimeRangeFilter.between(sleepStart, now),
                            ),
                        )
                        restingHr = restAgg[RestingHeartRateRecord.BPM_AVG]?.takeIf { it in 30L..220L }
                    }
                    anyReadSucceeded = true
                } catch (_: Exception) {
                    // Permissão opcional ou versão antiga sem registro ainda
                }
            }

            // Nunca sobrescreve dados reais com tudo zerado quando a leitura falhou ou bloqueou em 2º plano
            if (!anyReadSucceeded) {
                return if (bgSupported && !bgGranted) {
                    "Libere leitura em 2º plano no Health Connect (dados anteriores preservados)."
                } else {
                    "Falha ao ler Health Connect — dados anteriores preservados."
                }
            }

            val hasPrimaryPositive =
                steps > 0L ||
                    sleepMin > 0L ||
                    activeKcal > 0L ||
                    exerciseMin > 0L
            val validAvgHr = avgHr?.takeIf { it in 30L..240L }
            val validRestingHr = restingHr?.takeIf { it in 30L..220L }
            val hasFreshPositiveData = hasPrimaryPositive || validAvgHr != null || validRestingHr != null

            if (!hasFreshPositiveData) {
                return "Aguardando novos dados do relógio (sem sobrescrever leitura válida de hoje)."
            }

            // Proteção Anti-Zero no mesmo dia (America/Sao_Paulo): se o Mi Fitness atrasar sono ou passos,
            // preserva o último valor válido de hoje em vez de enviar 0 falso por cima!
            val finalSteps = if (steps > 0L) maxOf(steps, cached.steps.toLong()) else cached.steps.toLong()
            val finalSleep = if (sleepMin > 0L) sleepMin else cached.sleepMinutes.toLong()
            val finalKcal = if (activeKcal > 0L) maxOf(activeKcal, cached.kcal.toLong()) else cached.kcal.toLong()
            val finalExercise = if (exerciseMin > 0L) maxOf(exerciseMin, cached.exerciseMinutes.toLong()) else cached.exerciseMinutes.toLong()
            val finalAvgHr = validAvgHr ?: cached.avgHeartRate?.toLong()
            val finalRestingHr = validRestingHr ?: cached.restingHeartRate?.toLong()

            // Só envia measuredAtIso = now quando houver leitura real nova (se passos/sono/calorias vierem 0
            // ou idênticos ao cache do dia, preserva o timestamp real anterior sem mascarar como dado fresco).
            val hasPrimaryDelta =
                steps > cached.steps.toLong() ||
                    (sleepMin > 0L && sleepMin != cached.sleepMinutes.toLong()) ||
                    activeKcal > cached.kcal.toLong() ||
                    exerciseMin > cached.exerciseMinutes.toLong()
            val hasHrDelta =
                (validAvgHr != null && validAvgHr.toInt() != cached.avgHeartRate) ||
                    (validRestingHr != null && validRestingHr.toInt() != cached.restingHeartRate)

            val measuredAtIso: String? = when {
                hasPrimaryDelta || (hasPrimaryPositive && cached.measuredAtIso == null) -> now.toString()
                hasHrDelta && hasPrimaryPositive -> now.toString()
                hasHrDelta && !hasPrimaryPositive -> restingHrTime?.toString() ?: cached.measuredAtIso
                else -> cached.measuredAtIso
            }

            val rawSummary = JSONObject().apply {
                if (!measuredAtIso.isNullOrBlank()) {
                    put("measuredAt", measuredAtIso)
                    put("lastFreshReadAt", measuredAtIso)
                }
                put("hasFreshReading", hasPrimaryDelta || hasHrDelta)
                if (restingHrTime != null) {
                    put("restingHeartRateMeasuredAt", restingHrTime.toString())
                }
                put("backgroundReadSupported", bgSupported)
                put("backgroundReadGranted", bgGranted)
                put("timezone", "America/Sao_Paulo")
            }

            val sent = MedusaApiClient.postHealthSnapshot(
                context = context,
                snapshotDate = todayIso,
                stepsCount = finalSteps,
                sleepMinutes = finalSleep,
                avgHeartRate = finalAvgHr,
                restingHeartRate = finalRestingHr,
                activeCalories = finalKcal,
                exerciseMinutes = finalExercise,
                rawSummary = rawSummary,
            )

            val restNote = if (finalRestingHr != null && finalRestingHr > 0L) " · ${finalRestingHr} bpm rep." else ""
            val summary = "$finalSteps passos · ${finalKcal} kcal · ${finalSleep / 60}h${finalSleep % 60}m sono$restNote"

            MedusaPrefs.saveLastHealthSummary(context, summary)
            MedusaPrefs.saveDailyHealthCache(
                context,
                DailyHealthCache(
                    dateBrt = todayIso,
                    steps = finalSteps.toInt(),
                    kcal = finalKcal.toInt(),
                    sleepMinutes = finalSleep.toInt(),
                    exerciseMinutes = finalExercise.toInt(),
                    avgHeartRate = finalAvgHr?.toInt(),
                    restingHeartRate = finalRestingHr?.toInt(),
                    measuredAtIso = measuredAtIso,
                ),
            )
            MedusaWidgetProvider.updateAll(context)

            return if (sent) {
                "Sincronizado: $summary"
            } else {
                "Lido ($finalSteps passos), mas faltou token válido para enviar ao Medusa."
            }
        }
    }
}
