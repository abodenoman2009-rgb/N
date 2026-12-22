package com.netbridge.network

import android.annotation.SuppressLint
import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.wifi.WifiManager
import android.os.Build
import android.telephony.TelephonyManager
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

enum class InternetSourceType {
    MOBILE_DATA,
    EXISTING_WIFI
}

data class SourceStatus(
    val type: InternetSourceType,
    val isAvailable: Boolean,
    val isConnected: Boolean,
    val hasValidatedInternet: Boolean,
    val labelDetail: String?,
    val signalInfo: String?,
    val canShareOverHotspot: Boolean,
    val limitationReason: String?
)

/**
 * Inspects Source A (Mobile Data 4G/5G) and Source B (Existing Wi-Fi) using official APIs.
 * Explicitly detects STA+AP concurrency before allowing Wi-Fi-to-Wi-Fi sharing claims.
 */
class NetworkSourceManager(private val context: Context) {

    private val connectivityManager =
        context.applicationContext.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    private val wifiManager =
        context.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
    private val telephonyManager =
        context.applicationContext.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager

    private val _selectedSource = MutableStateFlow(InternetSourceType.MOBILE_DATA)
    val selectedSource: StateFlow<InternetSourceType> = _selectedSource.asStateFlow()

    private val _sources = MutableStateFlow(listOf(inspectMobileData(), inspectExistingWifi()))
    val sources: StateFlow<List<SourceStatus>> = _sources.asStateFlow()

    fun selectSource(source: InternetSourceType) {
        _selectedSource.value = source
        refresh()
    }

    fun refresh() {
        _sources.value = listOf(inspectMobileData(), inspectExistingWifi())
    }

    fun isStaApConcurrencySupported(): Boolean {
        val manager = wifiManager ?: return false
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            runCatching { manager.isStaApConcurrencySupported }.getOrDefault(false)
        } else {
            false
        }
    }

    @SuppressLint("MissingPermission")
    private fun inspectMobileData(): SourceStatus {
        val networks = connectivityManager.allNetworks
        var cellularConnected = false
        var cellularValidated = false
        var bandwidthKbps: Int? = null

        for (net in networks) {
            val caps = connectivityManager.getNetworkCapabilities(net) ?: continue
            if (caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) {
                cellularConnected = true
                if (caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)) {
                    cellularValidated = true
                }
                bandwidthKbps = caps.linkDownstreamBandwidthKbps.takeIf { it > 0 }
                break
            }
        }

        val simReady = telephonyManager?.simState == TelephonyManager.SIM_STATE_READY
        val carrierName = runCatching {
            telephonyManager?.networkOperatorName?.takeIf { it.isNotBlank() }
        }.getOrNull()

        val generation = runCatching {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                when (telephonyManager?.dataNetworkType) {
                    TelephonyManager.NETWORK_TYPE_NR -> "5G NR"
                    TelephonyManager.NETWORK_TYPE_LTE -> "4G LTE"
                    TelephonyManager.NETWORK_TYPE_HSPAP,
                    TelephonyManager.NETWORK_TYPE_HSPA,
                    TelephonyManager.NETWORK_TYPE_UMTS -> "3G"
                    else -> null
                }
            } else {
                null
            }
        }.getOrNull()

        val detail = listOfNotNull(carrierName, generation).joinToString(" · ").ifBlank { null }
        val signal = bandwidthKbps?.let { "Est. link capacity ${it / 1000} Mbps" }

        return SourceStatus(
            type = InternetSourceType.MOBILE_DATA,
            isAvailable = simReady || cellularConnected,
            isConnected = cellularConnected,
            hasValidatedInternet = cellularValidated,
            labelDetail = detail,
            signalInfo = signal,
            canShareOverHotspot = simReady && cellularValidated,
            limitationReason = when {
                !simReady && !cellularConnected -> "No active SIM card detected for mobile data sharing."
                !cellularValidated -> "Mobile data is not currently validated for internet access."
                else -> "Full cellular tethering requires user toggle in Android System Hotspot Settings (TETHER_PRIVILEGED restriction)."
            }
        )
    }

    @SuppressLint("MissingPermission")
    @Suppress("DEPRECATION")
    private fun inspectExistingWifi(): SourceStatus {
        val activeNetwork = connectivityManager.activeNetwork
        val caps = activeNetwork?.let { connectivityManager.getNetworkCapabilities(it) }
        val wifiConnected = caps?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true
        val wifiValidated = wifiConnected &&
            caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) == true

        val ssid = if (wifiConnected) {
            runCatching {
                val info = wifiManager?.connectionInfo
                info?.ssid?.removeSurrounding("\"")?.takeIf { it != "<unknown ssid>" }
            }.getOrNull()
        } else {
            null
        }

        val rssi = if (wifiConnected) {
            runCatching {
                wifiManager?.connectionInfo?.rssi?.takeIf { it in -127..-1 }
            }.getOrNull()
        } else {
            null
        }

        val staApSupported = isStaApConcurrencySupported()

        return SourceStatus(
            type = InternetSourceType.EXISTING_WIFI,
            isAvailable = wifiConnected,
            isConnected = wifiConnected,
            hasValidatedInternet = wifiValidated,
            labelDetail = ssid ?: if (wifiConnected) "SSID hidden (permission required)" else null,
            signalInfo = rssi?.let { "RSSI $it dBm" },
            canShareOverHotspot = wifiValidated && staApSupported,
            limitationReason = when {
                !wifiConnected -> "Device is not currently connected to an upstream Wi-Fi network."
                !staApSupported -> "This device does not report STA+AP concurrency support (Android API 30+). Wi-Fi-to-Wi-Fi sharing is unavailable — use Mobile Data tethering or an external travel router."
                !wifiValidated -> "Connected Wi-Fi does not currently have validated internet access."
                else -> "STA+AP hardware supported; actual forwarding is still controlled by the OEM system hotspot service."
            }
        )
    }
}
