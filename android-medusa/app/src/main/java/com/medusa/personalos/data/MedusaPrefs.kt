package com.medusa.personalos.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.ZoneId

data class QueuedExpenseRetry(
    val bankName: String,
    val merchant: String,
    val amount: Double,
    val queuedAtMs: Long,
)

data class DailyHealthCache(
    val dateBrt: String,
    val steps: Int,
    val kcal: Int,
    val sleepMinutes: Int,
    val exerciseMinutes: Int,
    val avgHeartRate: Int?,
    val restingHeartRate: Int?,
    val measuredAtIso: String?,
)

data class CachedLocationFix(
    val latitude: Double,
    val longitude: Double,
    val accuracyMeters: Float,
    val wifiSsid: String?,
    val placeLabel: String?,
    val timestampMs: Long,
)

object MedusaPrefs {
    private const val PREFS_NAME = "medusa_android_prefs"
    private const val KEY_TOKEN = "pairing_token"
    private const val KEY_BASE_URL = "base_url"

    val BRT_ZONE: ZoneId = ZoneId.of("America/Sao_Paulo")

    const val DEFAULT_BASE_URL = "https://medusa-livid-iota.vercel.app"

    fun getTodayBrtIso(): String = LocalDate.now(BRT_ZONE).toString()

    val DEFAULT_ALLOWED_PACKAGES = setOf(
        "com.whatsapp",
        "com.nu.production",
        "br.com.intermedium",
        "com.picpay",
        "com.mercadopago.wallet",
        "com.mercadolibre",
        "com.google.android.apps.walletnfcrel",
        "com.itau",
        "com.bradesco",
        "com.santander.app",
        "com.google.android.gm",
        "com.google.android.calendar",
    )

    fun saveToken(context: Context, token: String) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_TOKEN, token.trim())
            .apply()
    }

    fun getToken(context: Context): String {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_TOKEN, "")
            .orEmpty()
            .trim()
    }

    fun getBaseUrl(context: Context): String {
        val saved = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_BASE_URL, DEFAULT_BASE_URL)
            .orEmpty()
            .trim()
        return if (saved.startsWith("https://")) saved.trimEnd('/') else DEFAULT_BASE_URL
    }

    fun saveLastHealthSummary(context: Context, summary: String) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString("last_health_summary", summary)
            .apply()
    }

    fun getLastHealthSummary(context: Context): String {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString("last_health_summary", "Toque em Sync Saúde para atualizar")
            .orEmpty()
    }

    fun saveActivePlace(context: Context, place: String) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString("active_place", place)
            .apply()
    }

    fun getActivePlace(context: Context): String {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString("active_place", "Casa")
            .orEmpty()
    }

    fun bindWifiToPlace(context: Context, ssid: String, place: String) {
        val clean = ssid.trim()
        if (clean.isBlank()) return
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString("wifi_place_$clean", place)
            .apply()
    }

    fun getPlaceForWifi(context: Context, ssid: String): String? {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString("wifi_place_${ssid.trim()}", null)
    }

    fun setBiometricLockEnabled(context: Context, enabled: Boolean) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean("biometric_lock_enabled", enabled)
            .apply()
    }

    fun isBiometricLockEnabled(context: Context): Boolean {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getBoolean("biometric_lock_enabled", false)
    }

    fun setSoundsEnabled(context: Context, enabled: Boolean) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean("sounds_enabled", enabled)
            .apply()
    }

    fun isSoundsEnabled(context: Context): Boolean {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getBoolean("sounds_enabled", true)
    }

    fun saveDailyHealthCache(context: Context, cache: DailyHealthCache) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString("h_date_brt", cache.dateBrt)
            .putInt("h_steps", cache.steps)
            .putInt("h_kcal", cache.kcal)
            .putInt("h_sleep", cache.sleepMinutes)
            .putInt("h_exercise", cache.exerciseMinutes)
            .putInt("h_avg_hr", cache.avgHeartRate ?: 0)
            .putInt("h_resting_hr", cache.restingHeartRate ?: 0)
            .putString("h_measured_at_iso", cache.measuredAtIso.orEmpty())
            .apply()
    }

    fun getDailyHealthCache(context: Context, dateBrt: String = getTodayBrtIso()): DailyHealthCache {
        val p = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val savedDate = p.getString("h_date_brt", "").orEmpty()
        if (savedDate != dateBrt) {
            return DailyHealthCache(
                dateBrt = dateBrt,
                steps = 0,
                kcal = 0,
                sleepMinutes = 0,
                exerciseMinutes = 0,
                avgHeartRate = null,
                restingHeartRate = null,
                measuredAtIso = null,
            )
        }
        return DailyHealthCache(
            dateBrt = dateBrt,
            steps = p.getInt("h_steps", 0).coerceAtLeast(0),
            kcal = p.getInt("h_kcal", 0).coerceAtLeast(0),
            sleepMinutes = p.getInt("h_sleep", 0).coerceAtLeast(0),
            exerciseMinutes = p.getInt("h_exercise", 0).coerceAtLeast(0),
            avgHeartRate = p.getInt("h_avg_hr", 0).takeIf { it > 0 },
            restingHeartRate = p.getInt("h_resting_hr", 0).takeIf { it > 0 },
            measuredAtIso = p.getString("h_measured_at_iso", null)?.takeIf { it.isNotBlank() },
        )
    }

    fun saveHealthNumbers(context: Context, steps: Int, kcal: Int, sleepMin: Int) {
        val current = getDailyHealthCache(context)
        saveDailyHealthCache(
            context,
            current.copy(
                steps = steps,
                kcal = kcal,
                sleepMinutes = sleepMin,
            ),
        )
    }

    fun getHealthNumbers(context: Context): Triple<Int, Int, Int> {
        val c = getDailyHealthCache(context)
        return Triple(c.steps, c.kcal, c.sleepMinutes)
    }

    fun saveLastLocationFix(
        context: Context,
        latitude: Double,
        longitude: Double,
        accuracyMeters: Float,
        wifiSsid: String?,
        placeLabel: String?,
    ) {
        val nowMs = System.currentTimeMillis()
        val cleanSsid = wifiSsid?.trim().orEmpty()
        val editor = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString("loc_lat", latitude.toString())
            .putString("loc_lng", longitude.toString())
            .putFloat("loc_acc", accuracyMeters)
            .putString("loc_wifi", cleanSsid)
            .putString("loc_place", placeLabel?.trim().orEmpty())
            .putLong("loc_ts_ms", nowMs)

        if (cleanSsid.isNotEmpty() && !placeLabel.isNullOrBlank()) {
            editor
                .putString("wifi_lat_$cleanSsid", latitude.toString())
                .putString("wifi_lng_$cleanSsid", longitude.toString())
                .putFloat("wifi_acc_$cleanSsid", accuracyMeters)
                .putLong("wifi_ts_$cleanSsid", nowMs)
        }
        editor.apply()
    }

    fun getLastLocationFix(context: Context): CachedLocationFix? {
        val p = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val lat = p.getString("loc_lat", null)?.toDoubleOrNull() ?: return null
        val lng = p.getString("loc_lng", null)?.toDoubleOrNull() ?: return null
        val ts = p.getLong("loc_ts_ms", 0L)
        if (ts <= 0L) return null
        return CachedLocationFix(
            latitude = lat,
            longitude = lng,
            accuracyMeters = p.getFloat("loc_acc", 50f),
            wifiSsid = p.getString("loc_wifi", null)?.takeIf { it.isNotBlank() },
            placeLabel = p.getString("loc_place", null)?.takeIf { it.isNotBlank() },
            timestampMs = ts,
        )
    }

    fun getSavedWifiLocationFix(context: Context, ssid: String): CachedLocationFix? {
        val clean = ssid.trim()
        if (clean.isEmpty()) return null
        val p = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val lat = p.getString("wifi_lat_$clean", null)?.toDoubleOrNull() ?: return null
        val lng = p.getString("wifi_lng_$clean", null)?.toDoubleOrNull() ?: return null
        val ts = p.getLong("wifi_ts_$clean", 0L)
        return CachedLocationFix(
            latitude = lat,
            longitude = lng,
            accuracyMeters = p.getFloat("wifi_acc_$clean", 35f),
            wifiSsid = clean,
            placeLabel = getPlaceForWifi(context, clean),
            timestampMs = ts,
        )
    }

    fun getSocialLimitMinutes(context: Context): Int {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getInt("social_limit_minutes", 60)
            .coerceIn(15, 240)
    }

    fun setSocialLimitMinutes(context: Context, minutes: Int) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putInt("social_limit_minutes", minutes.coerceIn(15, 240))
            .apply()
    }

    fun wasSocialAlertSent(context: Context, appKey: String, dateIso: String): Boolean {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString("social_alert_$appKey", "") == dateIso
    }

    fun markSocialAlertSent(context: Context, appKey: String, dateIso: String) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString("social_alert_$appKey", dateIso)
            .apply()
    }

    fun isShieldPassActive(context: Context, appKey: String, nowMs: Long): Boolean {
        val until = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getLong("shield_pass_until_$appKey", 0L)
        return nowMs < until
    }

    fun getShieldPassesUsedToday(context: Context, dateIso: String): Int {
        val p = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return if (p.getString("shield_passes_date", "") == dateIso) {
            p.getInt("shield_passes_count", 0)
        } else 0
    }

    fun grantFiveMinutePass(context: Context, appKey: String, dateIso: String) {
        val used = getShieldPassesUsedToday(context, dateIso)
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString("shield_passes_date", dateIso)
            .putInt("shield_passes_count", used + 1)
            .putLong("shield_pass_until_$appKey", System.currentTimeMillis() + 5 * 60_000L)
            .apply()
    }

    fun isShieldPausedToday(context: Context, dateIso: String): Boolean {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString("shield_paused_date", "") == dateIso
    }

    fun pauseShieldForToday(context: Context, dateIso: String) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString("shield_paused_date", dateIso)
            .apply()
    }

    fun resumeShieldToday(context: Context) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .remove("shield_paused_date")
            .apply()
    }

    // Diagnóstico seguro (sem dados sensíveis/valores/texto bruto) do leitor de compras bancárias
    fun saveLastBankDetectStatus(context: Context, status: String) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString("last_bank_detect_status", status.trim().take(120))
            .apply()
    }

    fun getLastBankDetectStatus(context: Context): String {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString("last_bank_detect_status", "")
            .orEmpty()
    }

    // Fila local leve de retry para compras já filtradas quando o celular está sem rede
    private const val KEY_EXPENSE_RETRY_QUEUE = "expense_retry_queue_v1"
    private const val EXPENSE_RETRY_TTL_MS = 12L * 60L * 60L * 1000L
    private const val EXPENSE_RETRY_DEDUP_MS = 3L * 60L * 1000L
    private const val EXPENSE_RETRY_MAX_ITEMS = 10

    @Synchronized
    fun enqueueExpenseRetry(
        context: Context,
        bankName: String,
        merchant: String,
        amount: Double,
    ) {
        val nowMs = System.currentTimeMillis()
        val current = getQueuedExpenseRetries(context).toMutableList()
        val alreadyQueued = current.any {
            it.bankName.equals(bankName, ignoreCase = true) &&
                it.merchant.equals(merchant, ignoreCase = true) &&
                kotlin.math.abs(it.amount - amount) < 0.005 &&
                (nowMs - it.queuedAtMs) <= EXPENSE_RETRY_DEDUP_MS
        }
        if (alreadyQueued) return

        current.add(
            QueuedExpenseRetry(
                bankName = bankName.take(40),
                merchant = merchant.take(48),
                amount = amount,
                queuedAtMs = nowMs,
            ),
        )
        replaceQueuedExpenseRetries(context, current.takeLast(EXPENSE_RETRY_MAX_ITEMS))
    }

    @Synchronized
    fun getQueuedExpenseRetries(context: Context): List<QueuedExpenseRetry> {
        val raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_EXPENSE_RETRY_QUEUE, "")
            .orEmpty()
        if (raw.isBlank()) return emptyList()
        val nowMs = System.currentTimeMillis()
        return try {
            val arr = JSONArray(raw)
            buildList {
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    val bank = obj.optString("bankName").trim()
                    val merchant = obj.optString("merchant").trim()
                    val amount = obj.optDouble("amount", 0.0)
                    val queuedAt = obj.optLong("queuedAtMs", 0L)
                    if (
                        bank.isNotBlank() &&
                        merchant.isNotBlank() &&
                        amount > 0.0 &&
                        queuedAt > 0L &&
                        (nowMs - queuedAt) in 0L..EXPENSE_RETRY_TTL_MS
                    ) {
                        add(QueuedExpenseRetry(bank, merchant, amount, queuedAt))
                    }
                }
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    @Synchronized
    fun replaceQueuedExpenseRetries(context: Context, remaining: List<QueuedExpenseRetry>) {
        val sp = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        if (remaining.isEmpty()) {
            sp.edit().remove(KEY_EXPENSE_RETRY_QUEUE).apply()
            return
        }
        val arr = JSONArray()
        remaining.takeLast(EXPENSE_RETRY_MAX_ITEMS).forEach { item ->
            arr.put(
                JSONObject().apply {
                    put("bankName", item.bankName)
                    put("merchant", item.merchant)
                    put("amount", item.amount)
                    put("queuedAtMs", item.queuedAtMs)
                },
            )
        }
        sp.edit().putString(KEY_EXPENSE_RETRY_QUEUE, arr.toString()).apply()
    }
}
