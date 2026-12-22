package com.netbridge.network

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import com.netbridge.domain.model.AccessTier
import com.netbridge.domain.model.CapabilityItem
import com.netbridge.domain.model.CapabilityReport
import java.io.File

/**
 * Inspects real Android OS version, hardware capabilities, and permission boundaries at runtime.
 */
class CapabilityInspector(private val context: Context) {

    fun inspect(): CapabilityReport {
        val sdk = Build.VERSION.SDK_INT
        val hasWifi = context.packageManager.hasSystemFeature(PackageManager.FEATURE_WIFI)
        val localOnlySupported = hasWifi && sdk >= Build.VERSION_CODES.O
        val tetheringApiPresent = sdk >= Build.VERSION_CODES.R
        val canWriteSettings = Settings.System.canWrite(context)
        val arpReadable = runCatching {
            val file = File("/proc/net/arp")
            file.exists() && file.canRead()
        }.getOrDefault(false)

        val items = listOf(
            CapabilityItem(
                id = "local_only_hotspot",
                title = "LocalOnlyHotspot (LAN Wi-Fi Sharing)",
                supported = localOnlySupported,
                tier = AccessTier.PUBLIC_SDK,
                minApi = Build.VERSION_CODES.O,
                detail = if (localOnlySupported) {
                    "Supported via WifiManager.startLocalOnlyHotspot(). Creates a real WPA2 hotspot for nearby devices."
                } else {
                    "Requires Android 8.0 (API 26+) and Wi-Fi hardware."
                },
                fallbackNote = "Does not route cellular mobile data to clients; use System Hotspot Settings for full internet tethering."
            ),
            CapabilityItem(
                id = "system_tethering_control",
                title = "Direct Cellular SoftAP Tethering Control",
                supported = false,
                tier = AccessTier.PRIVILEGED_SYSTEM,
                minApi = Build.VERSION_CODES.R,
                detail = "TetheringManager.startTethering() requires signature|privileged permission TETHER_PRIVILEGED.",
                fallbackNote = "NetBridge opens the official Android Hotspot & Tethering Settings screen via Intent."
            ),
            CapabilityItem(
                id = "custom_softap_credentials",
                title = "Custom SoftAP SSID & Password Write",
                supported = false,
                tier = AccessTier.PRIVILEGED_SYSTEM,
                minApi = Build.VERSION_CODES.O,
                detail = "Setting system hotspot credentials programmatically requires OVERRIDE_WIFI_CONFIG or carrier/OEM privileges.",
                fallbackNote = "LocalOnlyHotspot generates OS-managed random WPA2 credentials on standard devices; Android 13+ exposes them via SoftApConfiguration."
            ),
            CapabilityItem(
                id = "traffic_stats",
                title = "Device Throughput & Total Data Usage",
                supported = true,
                tier = AccessTier.PUBLIC_SDK,
                minApi = Build.VERSION_CODES.N,
                detail = "Measured via android.net.TrafficStats total RX/TX byte deltas sampled every second."
            ),
            CapabilityItem(
                id = "connectivity_monitor",
                title = "Upstream Network Monitoring & Recovery",
                supported = true,
                tier = AccessTier.PUBLIC_SDK,
                minApi = Build.VERSION_CODES.N,
                detail = "Monitored via ConnectivityManager.NetworkCallback checking NET_CAPABILITY_INTERNET and NET_CAPABILITY_VALIDATED."
            ),
            CapabilityItem(
                id = "client_arp_discovery",
                title = "Connected Client IP / MAC Discovery",
                supported = arpReadable,
                tier = if (sdk >= Build.VERSION_CODES.Q) AccessTier.OEM_OR_ROOT else AccessTier.PUBLIC_SDK,
                minApi = Build.VERSION_CODES.N,
                detail = if (arpReadable) {
                    "/proc/net/arp is readable on this firmware version."
                } else {
                    "Android 10+ (API 29+) SELinux blocks third-party apps from reading /proc/net/arp."
                },
                fallbackNote = "Official TetheringManager.registerTetheringEventCallback() requires TETHER_PRIVILEGED or READ_NETWORK_USAGE_HISTORY on most devices."
            ),
            CapabilityItem(
                id = "per_device_bandwidth",
                title = "Per-Client Bandwidth & Disconnect Controls",
                supported = false,
                tier = AccessTier.OEM_OR_ROOT,
                minApi = Build.VERSION_CODES.N,
                detail = "Traffic accounting and blocking per downstream client IP requires iptables/nftables/eBPF control (root or OEM firmware).",
                fallbackNote = "NetBridge clearly displays 'Not measurable' instead of fabricating per-client statistics."
            ),
            CapabilityItem(
                id = "write_settings_special",
                title = "Modify System Settings Special Access",
                supported = canWriteSettings,
                tier = AccessTier.SPECIAL_ACCESS,
                minApi = Build.VERSION_CODES.M,
                detail = if (canWriteSettings) {
                    "Granted by user via Settings.ACTION_MANAGE_WRITE_SETTINGS."
                } else {
                    "Not granted. Only needed for legacy pre-Oreo helpers; not required for LocalOnlyHotspot."
                }
            )
        )

        return CapabilityReport(
            sdkInt = sdk,
            androidRelease = Build.VERSION.RELEASE ?: sdk.toString(),
            hasWifiHardware = hasWifi,
            isLocalOnlyHotspotSupported = localOnlySupported,
            isTetheringApiPresent = tetheringApiPresent,
            canModifySystemSettings = canWriteSettings,
            isArpReadable = arpReadable,
            items = items
        )
    }
}
