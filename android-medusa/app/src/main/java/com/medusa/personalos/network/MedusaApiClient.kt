package com.medusa.personalos.network

import android.content.Context
import com.medusa.personalos.data.MedusaPrefs
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

object MedusaApiClient {
    private val jsonType = "application/json; charset=utf-8".toMediaType()
    private val http = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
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
        activeCalories: Long,
        exerciseMinutes: Long,
        sourceApp: String = "Health Connect",
    ): Boolean {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return false
        val body = JSONObject().apply {
            put("snapshotDate", snapshotDate)
            put("stepsCount", stepsCount)
            put("sleepMinutes", sleepMinutes)
            if (avgHeartRate != null && avgHeartRate > 0) put("avgHeartRate", avgHeartRate)
            put("activeCalories", activeCalories)
            put("exerciseMinutes", exerciseMinutes)
            put("sourceApp", sourceApp)
        }
        return executePost("${MedusaPrefs.getBaseUrl(context)}/api/android/health", token, body)
    }

    fun fetchPendingFocusCommands(context: Context): List<Pair<String, String>> {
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
                        if (id.isNotBlank() && cmd.isNotBlank()) add(id to cmd)
                    }
                }
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun ackFocusCommand(context: Context, commandId: String): Boolean {
        val token = MedusaPrefs.getToken(context)
        if (token.isBlank()) return false
        val body = JSONObject().apply { put("commandId", commandId) }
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
