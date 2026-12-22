package com.netbridge.network

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.net.wifi.SoftApConfiguration
import android.net.wifi.WifiManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import com.netbridge.domain.model.HotspotMode
import com.netbridge.domain.model.HotspotState
import com.netbridge.domain.model.NetworkError
import com.netbridge.domain.model.SecurityType
import com.netbridge.domain.repository.HotspotRepository
import com.netbridge.service.PermissionManager
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.net.NetworkInterface

/**
 * Controls real Android Wi-Fi hotspot lifecycle using official public SDK APIs.
 *
 * - Uses WifiManager.startLocalOnlyHotspot() (API 26+) for real local WPA2 hotspot broadcasting.
 * - Does NOT bypass Android security restrictions or fabricate SoftAP activation.
 * - Provides safe Settings intents for full cellular internet tethering (which requires
 *   TETHER_PRIVILEGED on non-system apps).
 */
class HotspotController(
    private val context: Context,
    private val permissionManager: PermissionManager
) : HotspotRepository {

    private val wifiManager: WifiManager? =
        context.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager

    private val mainHandler = Handler(Looper.getMainLooper())
    private var reservation: WifiManager.LocalOnlyHotspotReservation? = null

    private val _state = MutableStateFlow<HotspotState>(HotspotState.Idle)
    override val state: StateFlow<HotspotState> = _state.asStateFlow()

    @SuppressLint("MissingPermission")
    override suspend fun startLocalHotspot() {
        val manager = wifiManager
        if (manager == null) {
            _state.value = HotspotState.Error(NetworkError.HardwareIncompatible)
            return
        }

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            _state.value = HotspotState.Error(NetworkError.ApiTooLow)
            return
        }

        if (!permissionManager.hasHotspotPermissions()) {
            _state.value = HotspotState.Error(NetworkError.PermissionDenied)
            return
        }

        if (_state.value is HotspotState.Active || _state.value is HotspotState.Starting) {
            return
        }

        _state.value = HotspotState.Starting

        try {
            manager.startLocalOnlyHotspot(
                object : WifiManager.LocalOnlyHotspotCallback() {
                    override fun onStarted(res: WifiManager.LocalOnlyHotspotReservation) {
                        reservation = res
                        val details = extractHotspotDetails(res)
                        _state.value = HotspotState.Active(
                            mode = HotspotMode.LOCAL_ONLY_HOTSPOT,
                            ssid = details.ssid,
                            passphrase = details.passphrase,
                            securityType = details.securityType,
                            bandMhz = details.bandMhz,
                            startedAtEpochMs = System.currentTimeMillis(),
                            interfaceName = findActiveSoftApInterface(),
                            routesInternetUpstream = false
                        )
                    }

                    override fun onStopped() {
                        reservation = null
                        _state.value = HotspotState.Idle
                    }

                    override fun onFailed(reason: Int) {
                        reservation = null
                        val mappedError = when (reason) {
                            ERROR_NO_CHANNEL -> NetworkError.PlatformFailure(
                                reason,
                                "No Wi-Fi channel available for LocalOnlyHotspot."
                            )
                            ERROR_GENERIC -> NetworkError.PlatformFailure(
                                reason,
                                "Android failed to start LocalOnlyHotspot."
                            )
                            ERROR_INCOMPATIBLE_MODE -> NetworkError.BusyOrTetheredBySystem
                            ERROR_TETHERING_DISALLOWED -> NetworkError.PrivilegedPermissionRequired
                            else -> NetworkError.PlatformFailure(reason, "Unknown hotspot error ($reason).")
                        }
                        _state.value = HotspotState.Error(mappedError)
                    }
                },
                mainHandler
            )
        } catch (se: SecurityException) {
            _state.value = HotspotState.Error(NetworkError.PermissionDenied)
        } catch (ise: IllegalStateException) {
            _state.value = HotspotState.Error(NetworkError.BusyOrTetheredBySystem)
        } catch (t: Throwable) {
            _state.value = HotspotState.Error(
                NetworkError.PlatformFailure(-1, t.message ?: "Unexpected failure starting hotspot.")
            )
        }
    }

    override fun stopHotspot() {
        val current = reservation
        if (current != null) {
            _state.value = HotspotState.Stopping
            runCatching { current.close() }
            reservation = null
        }
        _state.value = HotspotState.Idle
    }

    /**
     * Opens the official Android Hotspot & Tethering settings page so the user can toggle
     * full cellular internet tethering (which third-party apps cannot start silently without
     * signature|privileged permission TETHER_PRIVILEGED).
     */
    override fun openSystemTetherSettings(): Boolean {
        val candidates = listOf(
            Intent("android.settings.TETHER_SETTINGS"),
            Intent(Settings.ACTION_WIRELESS_SETTINGS),
            Intent(Settings.ACTION_WIFI_SETTINGS)
        )
        for (intent in candidates) {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            val resolved = intent.resolveActivity(context.packageManager)
            if (resolved != null) {
                val started = runCatching { context.startActivity(intent) }.isSuccess
                if (started) return true
            }
        }
        return false
    }

    /**
     * Attempts to detect whether the system SoftAP hotspot is active by checking standard
     * hotspot network interface names (ap0, softap0, swlan0, wlan1) with UP state.
     */
    fun isSystemSoftApInterfaceUp(): Boolean = findActiveSoftApInterface() != null

    private fun findActiveSoftApInterface(): String? {
        return runCatching {
            val interfaces = NetworkInterface.getNetworkInterfaces() ?: return null
            interfaces.toList().firstOrNull { iface ->
                val name = iface.name.lowercase()
                iface.isUp && !iface.isLoopback && (
                    name.startsWith("ap") ||
                        name.startsWith("softap") ||
                        name.startsWith("swlan") ||
                        name == "wlan1" ||
                        name == "wlan2"
                    )
            }?.name
        }.getOrNull()
    }

    private data class HotspotDetails(
        val ssid: String,
        val passphrase: String?,
        val securityType: SecurityType,
        val bandMhz: Int?
    )

    @Suppress("DEPRECATION")
    private fun extractHotspotDetails(res: WifiManager.LocalOnlyHotspotReservation): HotspotDetails {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val softApConfig: SoftApConfiguration = res.softApConfiguration
            val ssid = softApConfig.ssid?.removeSurrounding("\"") ?: "LocalHotspot"
            val pass = softApConfig.passphrase
            val security = when (softApConfig.securityType) {
                SoftApConfiguration.SECURITY_TYPE_WPA3_SAE,
                SoftApConfiguration.SECURITY_TYPE_WPA3_SAE_TRANSITION -> SecurityType.WPA3_SAE
                SoftApConfiguration.SECURITY_TYPE_OPEN -> SecurityType.OPEN
                else -> SecurityType.WPA2_PSK
            }
            val band = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                when (softApConfig.band) {
                    SoftApConfiguration.BAND_5GHZ -> 5180
                    SoftApConfiguration.BAND_6GHZ -> 5955
                    else -> 2437
                }
            } else {
                2437
            }
            HotspotDetails(ssid, pass, security, band)
        } else {
            val config = res.wifiConfiguration
            val ssid = config?.SSID?.removeSurrounding("\"") ?: "LocalHotspot"
            val pass = config?.preSharedKey?.removeSurrounding("\"")
            HotspotDetails(ssid, pass, SecurityType.WPA2_PSK, 2437)
        }
    }
}
