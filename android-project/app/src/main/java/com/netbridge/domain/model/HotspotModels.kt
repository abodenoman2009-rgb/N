package com.netbridge.domain.model

/**
 * Represents the lifecycle state of the Wi-Fi hotspot managed or observed by NetBridge.
 */
sealed interface HotspotState {
    data object Idle : HotspotState
    data object Starting : HotspotState
    data class Active(
        val mode: HotspotMode,
        val ssid: String,
        val passphrase: String?,
        val securityType: SecurityType,
        val bandMhz: Int?,
        val startedAtEpochMs: Long,
        val interfaceName: String?,
        val routesInternetUpstream: Boolean
    ) : HotspotState
    data object Stopping : HotspotState
    data class Error(val error: NetworkError) : HotspotState
}

enum class HotspotMode {
    /** Official public SDK API 26+ (no root, no system signature, LAN-only between peers). */
    LOCAL_ONLY_HOTSPOT,
    /** Detects/opens system SoftAP tethering settings (full cellular internet sharing). */
    SYSTEM_TETHERING_HANDOFF
}

enum class SecurityType {
    WPA2_PSK,
    WPA3_SAE,
    OPEN
}

data class HotspotConfig(
    val preferredSsid: String = "NetBridge",
    val preferredPassphrase: String = "",
    val mode: HotspotMode = HotspotMode.LOCAL_ONLY_HOTSPOT,
    val autoMonitorRecovery: Boolean = true
)

/**
 * Represents a real discovered client. Nullable fields are never fabricated when
 * restricted by Android privacy/SELinux policies.
 */
data class ConnectedDevice(
    val id: String,
    val ipAddress: String,
    val macAddress: String?,
    val displayName: String?,
    val interfaceName: String?,
    val isCurrentlyConnected: Boolean,
    val firstSeenEpochMs: Long,
    val lastSeenEpochMs: Long,
    val rxBytesMeasured: Long?,
    val txBytesMeasured: Long?,
    val discoverySource: DiscoverySource
)

enum class DiscoverySource {
    /** Official TetheringManager / WifiManager callback (when OS grants access). */
    TETHERING_CALLBACK,
    /** Parsed from /proc/net/arp on Android 9 and below or permissive OEM kernels. */
    PROC_NET_ARP,
    /** Restored historical record from local Room database (not live). */
    ROOM_HISTORY
}

/**
 * Real byte counters sampled from TrafficStats. Null values indicate TrafficStats.UNSUPPORTED.
 */
data class TrafficSnapshot(
    val timestampEpochMs: Long,
    val downloadBytesPerSec: Long?,
    val uploadBytesPerSec: Long?,
    val sessionDownloadedBytes: Long?,
    val sessionUploadedBytes: Long?,
    val isSupported: Boolean
)

data class SessionSummary(
    val id: Long,
    val ssid: String,
    val mode: HotspotMode,
    val startedAtEpochMs: Long,
    val endedAtEpochMs: Long?,
    val totalDownloadedBytes: Long,
    val totalUploadedBytes: Long,
    val peakClientCount: Int
)

enum class UpstreamTransport {
    NONE,
    CELLULAR,
    WIFI,
    ETHERNET,
    OTHER
}

data class UpstreamConnectionState(
    val isConnected: Boolean,
    val isInternetValidated: Boolean,
    val transport: UpstreamTransport,
    val isRecovering: Boolean,
    val lastChangedEpochMs: Long
)

sealed interface NetworkError {
    data object ApiTooLow : NetworkError
    data object PermissionDenied : NetworkError
    data object LocationServicesDisabled : NetworkError
    data object HardwareIncompatible : NetworkError
    data object BusyOrTetheredBySystem : NetworkError
    data object PrivilegedPermissionRequired : NetworkError
    data class PlatformFailure(val code: Int, val message: String) : NetworkError
}

enum class AccessTier {
    PUBLIC_SDK,
    SPECIAL_ACCESS,
    PRIVILEGED_SYSTEM,
    OEM_OR_ROOT
}

data class CapabilityItem(
    val id: String,
    val title: String,
    val supported: Boolean,
    val tier: AccessTier,
    val minApi: Int,
    val detail: String,
    val fallbackNote: String? = null
)

data class CapabilityReport(
    val sdkInt: Int,
    val androidRelease: String,
    val hasWifiHardware: Boolean,
    val isLocalOnlyHotspotSupported: Boolean,
    val isTetheringApiPresent: Boolean,
    val canModifySystemSettings: Boolean,
    val isArpReadable: Boolean,
    val items: List<CapabilityItem>
)

enum class AppThemeMode { SYSTEM, LIGHT, DARK }
enum class AppLanguage(val tag: String) { EN("en"), AR("ar") }

data class UserPreferences(
    val themeMode: AppThemeMode = AppThemeMode.SYSTEM,
    val language: AppLanguage = AppLanguage.EN,
    val hotspotMode: HotspotMode = HotspotMode.LOCAL_ONLY_HOTSPOT,
    val preferredSsid: String = "NetBridge",
    val autoMonitorRecovery: Boolean = true
)
