package com.netbridge.network

import android.content.Context
import android.content.pm.PackageManager
import android.net.wifi.WifiManager
import android.os.Build
import com.netbridge.service.PermissionManager

data class DeviceCompatibilitySummary(
    val sdkInt: Int,
    val androidRelease: String,
    val manufacturer: String,
    val model: String,
    val hasWifiHardware: Boolean,
    val supportsLocalOnlyHotspot: Boolean,
    val supportsStaApConcurrency: Boolean,
    val missingRuntimePermissions: List<String>,
    val recommendations: List<String>
)

/**
 * Pre-flight compatibility checker executed before starting any hotspot operation.
 */
class TetheringCapabilityChecker(
    private val context: Context,
    private val permissionManager: PermissionManager
) {

    fun check(): DeviceCompatibilitySummary {
        val sdk = Build.VERSION.SDK_INT
        val hasWifi = context.packageManager.hasSystemFeature(PackageManager.FEATURE_WIFI)
        val wifiManager = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
        val localOnly = hasWifi && sdk >= Build.VERSION_CODES.O
        val staAp = hasWifi && sdk >= Build.VERSION_CODES.R &&
            runCatching { wifiManager?.isStaApConcurrencySupported == true }.getOrDefault(false)
        val missing = permissionManager.missingPermissions()

        val recommendations = buildList {
            if (!hasWifi) add("Device lacks Wi-Fi hardware; hotspot features cannot operate.")
            if (!localOnly) add("Upgrade to Android 8.0 (API 26+) to use official LocalOnlyHotspot.")
            if (!staAp) add("Wi-Fi-to-Wi-Fi repeating is unsupported on this device; use Mobile Data tethering or a dedicated travel router.")
            if (missing.isNotEmpty()) add("Grant required runtime permissions before activating hotspot controls.")
            add("For full cellular internet forwarding on non-system apps, use Android System Hotspot Settings.")
        }

        return DeviceCompatibilitySummary(
            sdkInt = sdk,
            androidRelease = Build.VERSION.RELEASE ?: sdk.toString(),
            manufacturer = Build.MANUFACTURER ?: "Unknown",
            model = Build.MODEL ?: "Unknown",
            hasWifiHardware = hasWifi,
            supportsLocalOnlyHotspot = localOnly,
            supportsStaApConcurrency = staAp,
            missingRuntimePermissions = missing,
            recommendations = recommendations
        )
    }
}
