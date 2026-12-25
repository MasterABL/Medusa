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
import androidx.core.content.ContextCompat
import com.medusa.personalos.data.MedusaPrefs
import com.medusa.personalos.focus.FocusDndController
import com.medusa.personalos.network.MedusaApiClient

/**
 * Localização exata (GPS nativo) + Wi-Fi como Contexto + Nível de Bateria.
 * Alimenta diretamente o Trajeto & Google Maps do site Medusa!
 */
object MedusaLocationHelper {

    fun hasLocationPermission(context: Context): Boolean {
        val fine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
        val coarse = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
        return fine || coarse
    }

    @SuppressLint("MissingPermission")
    fun getBestLastKnownLocation(context: Context): Location? {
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

    @Suppress("DEPRECATION")
    fun getCurrentWifiSsid(context: Context): String? {
        return try {
            val wm = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
            val raw = wm?.connectionInfo?.ssid.orEmpty().replace("\"", "").trim()
            if (raw.isBlank() || raw == "<unknown ssid>") null else raw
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

    fun syncLocationAndWifiContext(context: Context): String {
        val ssid = getCurrentWifiSsid(context)
        var activePlace = MedusaPrefs.getActivePlace(context)

        // Wi-Fi vira contexto automático (zero gasto de bateria!)
        if (!ssid.isNullOrBlank()) {
            val mappedPlace = MedusaPrefs.getPlaceForWifi(context, ssid)
            if (mappedPlace != null && mappedPlace != activePlace) {
                activePlace = mappedPlace
                MedusaPrefs.saveActivePlace(context, mappedPlace)
                FocusDndController.setDoNotDisturb(context, mappedPlace == "TOPPAN" || mappedPlace == "Faculdade")
            }
        }

        val loc = getBestLastKnownLocation(context)
            ?: return "Libere a permissão de Localização (GPS) para cruzar com o Maps."
        val (batteryPct, isCharging) = getBatteryInfo(context)

        val ok = MedusaApiClient.postLocation(
            context = context,
            latitude = loc.latitude,
            longitude = loc.longitude,
            accuracyMeters = loc.accuracy,
            placeLabel = activePlace,
            wifiSsid = ssid,
            batteryPct = batteryPct,
            isCharging = isCharging,
        )

        return if (ok) {
            "GPS enviado (${String.format("%.4f", loc.latitude)}, ${String.format("%.4f", loc.longitude)}) · $activePlace"
        } else {
            "GPS lido, mas faltou conexão válida com o Medusa."
        }
    }
}
