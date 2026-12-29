package com.medusa.personalos.network

import android.content.Context
import com.medusa.personalos.data.MedusaPrefs
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.concurrent.TimeUnit

data class DetectedExpenseResult(
    val pendingId: String,
    val title: String,
    val body: String,
    val autoRecorded: Boolean,
    val deduplicated: Boolean = false,
)

data class PendingExpenseUi(
    val id: String,
    val bankName: String,
    val merchant: String,
    val amount: Double,
    val remainingFreeCash: Double?,
    val status: String,
)

data class PendingFocusCommand(
    val id: String,
    val command: String,
    val durationMinutes: Int = 45,
)

object MedusaApiClient {
    private val jsonType = "application/json; charset=utf-8".toMediaType()
    private val http = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(28, TimeUnit.SECONDS)
        .build()

    fun pingConnection(context: Context): Pair<Boolean, String> {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return false to "Cole a chave primeiro."
        val req = Request.Builder()
            .url("${MedusaPrefs.getBaseUrl(context)}/api/android/ping")
            .header("Authorization", "Bearer $token")
            .get()
            .build()
        return try {
            http.newCall(req).execute().use { res ->
                val raw = res.body?.string().orEmpty()
                val obj = try { JSONObject(raw) } catch (_: Exception) { JSONObject() }
                if (res.isSuccessful && obj.optBoolean("ok", false)) {
                    val name = obj.optString("deviceName", "Celular conectado")
                    true to "Conectado: $name"
                } else {
                    val err = obj.optString("error", "Chave recusada (HTTP ${res.code})")
                    false to err
                }
            }
        } catch (e: Exception) {
            false to "Sem conexão com o Medusa: ${e.message ?: "erro de rede"}"
        }
    }

    fun postQuickCapture(
        context: Context,
        text: String,
        sourceType: String = "quick_text",
    ): Pair<Boolean, String> {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return false to "Conecte sua chave no Medusa primeiro."
        val body = JSONObject().apply {
            put("text", text.trim())
            put("sourceType", sourceType)
        }
        val req = Request.Builder()
            .url("${MedusaPrefs.getBaseUrl(context)}/api/android/capture")
            .header("Authorization", "Bearer $token")
            .post(body.toString().toRequestBody(jsonType))
            .build()
        return try {
            http.newCall(req).execute().use { res ->
                val obj = try { JSONObject(res.body?.string().orEmpty()) } catch (_: Exception) { JSONObject() }
                if (res.isSuccessful && obj.optBoolean("ok", false)) {
                    true to obj.optString("message", "Salvo no seu Medusa!")
                } else {
                    false to obj.optString("error", "Falha ao enviar (HTTP ${res.code})")
                }
            }
        } catch (e: Exception) {
            false to "Erro de rede: ${e.message ?: "tente novamente"}"
        }
    }

    fun detectExpense(
        context: Context,
        bankName: String,
        merchant: String,
        amount: Double,
        isTest: Boolean = false,
    ): DetectedExpenseResult? {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return null
        val body = JSONObject().apply {
            put("bankName", bankName)
            put("merchant", merchant)
            put("amount", amount)
            put("isTest", isTest)
        }
        val req = Request.Builder()
            .url("${MedusaPrefs.getBaseUrl(context)}/api/android/expense-detect")
            .header("Authorization", "Bearer $token")
            .post(body.toString().toRequestBody(jsonType))
            .build()
        return try {
            http.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return null
                val obj = JSONObject(res.body?.string().orEmpty())
                if (!obj.optBoolean("ok", false)) return null
                DetectedExpenseResult(
                    pendingId = obj.optString("pendingId"),
                    title = obj.optString("notificationTitle"),
                    body = obj.optString("notificationBody"),
                    autoRecorded = obj.optBoolean("autoRecorded", !isTest),
                    deduplicated = obj.optBoolean("deduplicated", false),
                )
            }
        } catch (_: Exception) {
            null
        }
    }

    fun postScreenTime(
        context: Context,
        usageDate: String,
        tiktokMinutes: Int,
        instagramMinutes: Int,
        youtubeMinutes: Int,
        limitMinutes: Int,
        shieldActive: Boolean,
    ): Boolean {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return false
        val body = JSONObject().apply {
            put("usageDate", usageDate)
            put("tiktokMinutes", tiktokMinutes)
            put("instagramMinutes", instagramMinutes)
            put("youtubeMinutes", youtubeMinutes)
            put("limitMinutes", limitMinutes)
            put("shieldActive", shieldActive)
        }
        return executePost("${MedusaPrefs.getBaseUrl(context)}/api/android/screen-time", token, body)
    }

    fun confirmPendingExpense(context: Context, pendingId: String, action: String): Boolean {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return false
        val body = JSONObject().apply {
            put("pendingId", pendingId)
            put("action", action)
        }
        return executePost("${MedusaPrefs.getBaseUrl(context)}/api/android/expense-confirm", token, body)
    }

    fun postLocation(
        context: Context,
        latitude: Double,
        longitude: Double,
        accuracyMeters: Float,
        placeLabel: String?,
        wifiSsid: String?,
        batteryPct: Int,
        isCharging: Boolean,
    ): Boolean {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return false
        val body = JSONObject().apply {
            put("latitude", latitude)
            put("longitude", longitude)
            put("accuracyMeters", accuracyMeters.toDouble())
            if (!placeLabel.isNullOrBlank()) put("placeLabel", placeLabel)
            if (!wifiSsid.isNullOrBlank()) put("wifiSsid", wifiSsid)
            put("batteryPct", batteryPct)
            put("isCharging", isCharging)
        }
        return executePost("${MedusaPrefs.getBaseUrl(context)}/api/android/location", token, body)
    }

    fun downloadVoiceBriefingAudio(context: Context, cacheDir: File): Pair<File, String>? {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return null
        val req = Request.Builder()
            .url("${MedusaPrefs.getBaseUrl(context)}/api/android/briefing?format=audio")
            .header("Authorization", "Bearer $token")
            .get()
            .build()
        return try {
            http.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return null
                val bytes = res.body?.bytes() ?: return null
                if (bytes.size < 500) return null
                val contentType = res.header("Content-Type").orEmpty().lowercase()
                val ext = if (contentType.contains("wav") || (bytes.size > 4 && String(bytes.copyOfRange(0, 4)) == "RIFF")) "wav" else "mp3"
                val destFile = File(cacheDir, "medusa_briefing_ptbr.$ext")
                destFile.writeBytes(bytes)
                val engine = res.header("X-Medusa-Voice-Engine").orEmpty().ifBlank { "voz-natural" }
                destFile to engine
            }
        } catch (_: Exception) {
            null
        }
    }

    fun fetchPendingExpenses(context: Context): List<PendingExpenseUi> {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return emptyList()
        val req = Request.Builder()
            .url("${MedusaPrefs.getBaseUrl(context)}/api/android/expense-detect")
            .header("Authorization", "Bearer $token")
            .get()
            .build()
        return try {
            http.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return emptyList()
                val obj = JSONObject(res.body?.string().orEmpty())
                val arr = obj.optJSONArray("items") ?: return emptyList()
                buildList {
                    for (i in 0 until arr.length()) {
                        val it = arr.optJSONObject(i) ?: continue
                        val rem = if (it.isNull("remaining_free_cash")) null else it.optDouble("remaining_free_cash")
                        add(
                            PendingExpenseUi(
                                id = it.optString("id"),
                                bankName = it.optString("bank_name", "Banco"),
                                merchant = it.optString("merchant", "Compra"),
                                amount = it.optDouble("amount", 0.0),
                                remainingFreeCash = rem,
                                status = it.optString("status", "pending"),
                            ),
                        )
                    }
                }
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun fetchVoiceBriefing(context: Context): String? {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return null
        val req = Request.Builder()
            .url("${MedusaPrefs.getBaseUrl(context)}/api/android/briefing")
            .header("Authorization", "Bearer $token")
            .get()
            .build()
        return try {
            http.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return null
                val obj = JSONObject(res.body?.string().orEmpty())
                obj.optString("speechText").takeIf { it.isNotBlank() }
            }
        } catch (_: Exception) {
            null
        }
    }

    fun postNotification(
        context: Context,
        packageName: String,
        appLabel: String,
        title: String,
        text: String,
        postedAtIso: String,
    ): Boolean {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return false
        val body = JSONObject().apply {
            put("packageName", packageName)
            put("appLabel", appLabel)
            put("title", title)
            put("text", text)
            put("postedAtIso", postedAtIso)
        }
        return executePost("${MedusaPrefs.getBaseUrl(context)}/api/android/notifications", token, body)
    }

    fun postHealthSnapshot(
        context: Context,
        snapshotDate: String,
        stepsCount: Long,
        sleepMinutes: Long,
        avgHeartRate: Long?,
        restingHeartRate: Long? = null,
        activeCalories: Long,
        exerciseMinutes: Long,
        sourceApp: String = "Health Connect",
        rawSummary: JSONObject? = null,
    ): Boolean {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return false
        val body = JSONObject().apply {
            put("snapshotDate", snapshotDate)
            put("stepsCount", stepsCount)
            put("sleepMinutes", sleepMinutes)
            if (avgHeartRate != null && avgHeartRate > 0) put("avgHeartRate", avgHeartRate)
            if (restingHeartRate != null && restingHeartRate > 0) put("restingHeartRate", restingHeartRate)
            put("activeCalories", activeCalories)
            put("exerciseMinutes", exerciseMinutes)
            put("sourceApp", sourceApp)
            if (rawSummary != null) put("rawSummary", rawSummary)
        }
        return executePost("${MedusaPrefs.getBaseUrl(context)}/api/android/health", token, body)
    }

    fun fetchPendingFocusCommands(context: Context): List<PendingFocusCommand> {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return emptyList()
        val req = Request.Builder()
            .url("${MedusaPrefs.getBaseUrl(context)}/api/android/focus")
            .header("Authorization", "Bearer $token")
            .get()
            .build()
        return try {
            http.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return emptyList()
                val raw = res.body?.string().orEmpty()
                val obj = JSONObject(raw)
                val arr: JSONArray = obj.optJSONArray("commands") ?: return emptyList()
                buildList {
                    for (i in 0 until arr.length()) {
                        val item = arr.optJSONObject(i) ?: continue
                        val id = item.optString("id")
                        val cmd = item.optString("command")
                        val dur = item.optInt("duration_minutes", 45).coerceIn(1, 480)
                        if (id.isNotBlank() && cmd.isNotBlank()) {
                            add(PendingFocusCommand(id = id, command = cmd, durationMinutes = dur))
                        }
                    }
                }
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun ackFocusCommand(
        context: Context,
        commandId: String,
        reason: String? = null,
        status: String = "acked",
    ): Boolean {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return false
        val body = JSONObject().apply {
            put("commandId", commandId)
            put("status", status)
            if (!reason.isNullOrBlank()) put("reason", reason)
        }
        val req = Request.Builder()
            .url("${MedusaPrefs.getBaseUrl(context)}/api/android/focus")
            .header("Authorization", "Bearer $token")
            .patch(body.toString().toRequestBody(jsonType))
            .build()
        return try {
            http.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) {
            false
        }
    }

    private fun executePost(url: String, token: String, payload: JSONObject): Boolean {
        val req = Request.Builder()
            .url(url)
            .header("Authorization", "Bearer $token")
            .post(payload.toString().toRequestBody(jsonType))
            .build()
        return try {
            http.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) {
            false
        }
    }
}
