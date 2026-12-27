package com.medusa.personalos.location

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.net.wifi.WifiManager
import android.os.BatteryManager
import android.os.Build
import android.os.CancellationSignal
import androidx.core.content.ContextCompat
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.focus.FocusDndController
import com.medusa.personalos.network.MedusaApiClient
import java.time.ZonedDateTime
import java.util.Locale
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

/**
 * Localização inteligente (v1.7.0 — Freio Real de Bateria no HyperOS):
 * - Nunca acorda o rádio GPS ativo de madrugada (23h00–06h00 BRT) ou com bateria < 15% sem carregador.
 * - Reutiliza a última posição conhecida quando permanece no mesmo Wi-Fi memorizado (Casa, TOPPAN, Faculdade)
 *   ou sem troca de rede Wi-Fi.
 * - Só aciona busca ativa de localização ao trocar de rede Wi-Fi ou quando o Abimael pede manualmente no app.
 */
object MedusaLocationHelper {
    private val MEMORIZED_PLACES = setOf("Casa", "TOPPAN", "Faculdade")
    private const val RECENT_SYNC_WINDOW_MS = 12 * 60 * 60_000L

    private data class ResolvedCoords(
        val latitude: Double,
        val longitude: Double,
        val accuracyMeters: Float,
        val usedActiveGps: Boolean,
    )

    fun hasLocationPermission(context: Context): Boolean {
        val fine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
        val coarse = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
        return fine || coarse
    }

    fun isRestWindowBrt(): Boolean {
        val hour = ZonedDateTime.now(MedusaPrefs.BRT_ZONE).hour
        return hour >= 23 || hour < 6
    }

    fun shouldSkipBackgroundGps(context: Context): Boolean {
        if (isRestWindowBrt()) return true
        val (batteryPct, isCharging) = getBatteryInfo(context)
        return !isCharging && batteryPct < 15
    }

    /**
     * Atualiza contexto leve de Wi-Fi (Casa / TOPPAN / Faculdade) sem tocar no GPS.
     * Mantém a regra dura: TOPPAN nunca ativa Não Perturbe (som livre obrigatório); apenas Faculdade silencia.
     */
    fun applyWifiContextOnly(context: Context): Pair<String?, String> {
        val ssid = getCurrentWifiSsid(context)
        var activePlace = MedusaPrefs.getActivePlace(context)

        if (!ssid.isNullOrBlank()) {
            val mappedPlace = MedusaPrefs.getPlaceForWifi(context, ssid)
            if (mappedPlace != null && mappedPlace != activePlace) {
                activePlace = mappedPlace
                MedusaPrefs.saveActivePlace(context, mappedPlace)
                // Regra inegociável do Abimael: TOPPAN nunca ativa Não Perturbe — apenas Faculdade!
                FocusDndController.setDoNotDisturb(context, mappedPlace == "Faculdade")
            }
        }
        return ssid to activePlace
    }

    @SuppressLint("MissingPermission")
    fun getPassiveLastKnownLocation(context: Context): Location? {
        if (!hasLocationPermission(context)) return null
        val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return null
        val providers = listOf(
            LocationManager.GPS_PROVIDER,
            LocationManager.NETWORK_PROVIDER,
            LocationManager.PASSIVE_PROVIDER,
        )
        var best: Location? = null
        for (p in providers) {
            val loc = try {
                if (lm.isProviderEnabled(p)) lm.getLastKnownLocation(p) else null
            } catch (_: Exception) {
                null
            }
            if (loc != null && (best == null || loc.time > best.time)) {
                best = loc
            }
        }
        return best
    }

    @SuppressLint("MissingPermission")
    private fun requestActiveLocationFix(context: Context, highAccuracyPreferred: Boolean): Location? {
        if (!hasLocationPermission(context)) return null
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return null
        val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return null

        val activeProvider = if (highAccuracyPreferred) {
            when {
                lm.isProviderEnabled(LocationManager.GPS_PROVIDER) -> LocationManager.GPS_PROVIDER
                lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER) -> LocationManager.NETWORK_PROVIDER
                else -> null
            }
        } else {
            when {
                lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER) -> LocationManager.NETWORK_PROVIDER
                lm.isProviderEnabled(LocationManager.GPS_PROVIDER) -> LocationManager.GPS_PROVIDER
                else -> null
            }
        } ?: return null

        val latch = CountDownLatch(1)
        val ref = AtomicReference<Location?>(null)
        val cancel = CancellationSignal()
        val timeoutSec = if (highAccuracyPreferred) 6L else 5L
        return try {
            lm.getCurrentLocation(activeProvider, cancel, context.mainExecutor) { fresh ->
                ref.set(fresh)
                latch.countDown()
            }
            latch.await(timeoutSec, TimeUnit.SECONDS)
            cancel.cancel()
            ref.get()
        } catch (_: Exception) {
            cancel.cancel()
            null
        }
    }

    @Suppress("DEPRECATION")
    fun getCurrentWifiSsid(context: Context): String? {
        return try {
            val wm = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
            val raw = wm?.connectionInfo?.ssid.orEmpty().replace("\"", "").trim()
            if (raw.isBlank() || raw.equals("<unknown ssid>", ignoreCase = true)) null else raw
        } catch (_: Exception) {
            null
        }
    }

    fun getBatteryInfo(context: Context): Pair<Int, Boolean> {
        val statusIntent = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val level = statusIntent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val scale = statusIntent?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        val pct = if (level >= 0 && scale > 0) (level * 100) / scale else 100
        val status = statusIntent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
        val charging = status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL
        return pct to charging
    }

    fun syncLocationAndWifiContext(context: Context, forceActiveGps: Boolean = false): String {
        val (ssid, activePlace) = applyWifiContextOnly(context)
        val (batteryPct, isCharging) = getBatteryInfo(context)

        // Freio de bateria 1: madrugada (23h00–06h00 BRT) ou bateria < 15% sem carregador no sync automático
        if (!forceActiveGps) {
            if (isRestWindowBrt()) {
                return "GPS pausado no horário de descanso (23h–06h) para economizar bateria."
            }
            if (!isCharging && batteryPct < 15) {
                return "GPS pausado com bateria em $batteryPct% (sem carregador)."
            }
        }

        if (!hasLocationPermission(context)) {
            return "Libere a localização nas permissões para atualizar o mapa."
        }

        val lastFix = MedusaPrefs.getLastLocationFix(context)
        val cleanSsid = ssid?.trim().orEmpty()
        val hasKnownSsid = cleanSsid.isNotEmpty() && !cleanSsid.equals("<unknown ssid>", ignoreCase = true)
        val lastSsid = lastFix?.wifiSsid?.trim().orEmpty()
        val mappedPlace = if (hasKnownSsid) MedusaPrefs.getPlaceForWifi(context, cleanSsid) else null
        val isMemorizedWifi = mappedPlace != null &&
            MEMORIZED_PLACES.any { it.equals(mappedPlace, ignoreCase = true) }
        val isSameMemorizedWifiRecent = isMemorizedWifi &&
            hasKnownSsid &&
            cleanSsid == lastSsid &&
            lastFix != null &&
            (System.currentTimeMillis() - lastFix.timestampMs) <= RECENT_SYNC_WINDOW_MS
        val savedWifiFix = if (isMemorizedWifi && hasKnownSsid) {
            MedusaPrefs.getSavedWifiLocationFix(context, cleanSsid)
        } else {
            null
        }
        // Em 2º plano no HyperOS o WifiManager pode retornar null / <unknown ssid>:
        // NUNCA tratar SSID indisponível como troca de Wi-Fi (evita acordar GPS a cada 15 min à toa!).
        val wifiChanged = hasKnownSsid && cleanSsid != lastSsid

        // Freio de bateria 2: só liga rádio GPS ativo se o usuário pediu manualmente
        // ou se trocou para uma rede diferente sem coordenada memorizada recente
        val allowActiveGps = when {
            forceActiveGps -> true
            isSameMemorizedWifiRecent -> false
            isMemorizedWifi && savedWifiFix != null -> false
            !wifiChanged && lastFix != null -> false
            else -> true
        }

        val passiveLoc = getPassiveLastKnownLocation(context)
        val resolved: ResolvedCoords? = if (allowActiveGps) {
            val freshPassive = passiveLoc?.takeIf {
                !forceActiveGps && it.time >= System.currentTimeMillis() - 120_000L
            }
            val activeOrPassive = freshPassive ?: requestActiveLocationFix(context, highAccuracyPreferred = forceActiveGps) ?: passiveLoc
            when {
                activeOrPassive != null -> ResolvedCoords(
                    latitude = activeOrPassive.latitude,
                    longitude = activeOrPassive.longitude,
                    accuracyMeters = activeOrPassive.accuracy,
                    usedActiveGps = freshPassive == null,
                )
                savedWifiFix != null -> ResolvedCoords(
                    latitude = savedWifiFix.latitude,
                    longitude = savedWifiFix.longitude,
                    accuracyMeters = savedWifiFix.accuracyMeters,
                    usedActiveGps = false,
                )
                lastFix != null -> ResolvedCoords(
                    latitude = lastFix.latitude,
                    longitude = lastFix.longitude,
                    accuracyMeters = lastFix.accuracyMeters,
                    usedActiveGps = false,
                )
                else -> null
            }
        } else {
            when {
                isSameMemorizedWifiRecent && lastFix != null -> ResolvedCoords(
                    latitude = lastFix.latitude,
                    longitude = lastFix.longitude,
                    accuracyMeters = lastFix.accuracyMeters,
                    usedActiveGps = false,
                )
                savedWifiFix != null -> ResolvedCoords(
                    latitude = savedWifiFix.latitude,
                    longitude = savedWifiFix.longitude,
                    accuracyMeters = savedWifiFix.accuracyMeters,
                    usedActiveGps = false,
                )
                passiveLoc != null && (lastFix == null || passiveLoc.time >= lastFix.timestampMs) -> ResolvedCoords(
                    latitude = passiveLoc.latitude,
                    longitude = passiveLoc.longitude,
                    accuracyMeters = passiveLoc.accuracy,
                    usedActiveGps = false,
                )
                lastFix != null -> ResolvedCoords(
                    latitude = lastFix.latitude,
                    longitude = lastFix.longitude,
                    accuracyMeters = lastFix.accuracyMeters,
                    usedActiveGps = false,
                )
                else -> null
            }
        }

        if (resolved == null) {
            return "Ligue a Localização do celular para enviar sua posição ao Maps."
        }

        MedusaPrefs.saveLastLocationFix(
            context = context,
            latitude = resolved.latitude,
            longitude = resolved.longitude,
            accuracyMeters = resolved.accuracyMeters,
            wifiSsid = if (hasKnownSsid) cleanSsid else lastFix?.wifiSsid,
            placeLabel = activePlace,
        )

        val ok = MedusaApiClient.postLocation(
            context = context,
            latitude = resolved.latitude,
            longitude = resolved.longitude,
            accuracyMeters = resolved.accuracyMeters,
            placeLabel = activePlace,
            wifiSsid = ssid,
            batteryPct = batteryPct,
            isCharging = isCharging,
        )

        val coordLabel = String.format(Locale.US, "%.4f, %.4f", resolved.latitude, resolved.longitude)
        val modeNote = if (resolved.usedActiveGps) "GPS atualizado" else "Posição memorizada (economia)"
        return if (ok) {
            "$modeNote ($coordLabel) · $activePlace"
        } else {
            "Posição lida, mas faltou conexão válida com o Medusa."
        }
    }
}
