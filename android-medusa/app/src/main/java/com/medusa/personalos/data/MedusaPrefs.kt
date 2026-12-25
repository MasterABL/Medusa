package com.medusa.personalos.data

import android.content.Context

object MedusaPrefs {
    private const val PREFS_NAME = "medusa_android_prefs"
    private const val KEY_TOKEN = "pairing_token"
    private const val KEY_BASE_URL = "base_url"

    const val DEFAULT_BASE_URL = "https://medusa-livid-iota.vercel.app"

    val DEFAULT_ALLOWED_PACKAGES = setOf(
        "com.whatsapp",
        "com.nu.production",
        "br.com.intermedium",
        "com.picpay",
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

    fun saveHealthNumbers(context: Context, steps: Int, kcal: Int, sleepMin: Int) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putInt("h_steps", steps)
            .putInt("h_kcal", kcal)
            .putInt("h_sleep", sleepMin)
            .apply()
    }

    fun getHealthNumbers(context: Context): Triple<Int, Int, Int> {
        val p = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return Triple(p.getInt("h_steps", 0), p.getInt("h_kcal", 0), p.getInt("h_sleep", 0))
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
}
