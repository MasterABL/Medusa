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
}
