# NetBridge — Android Wi-Fi Internet Sharing Application

Production-oriented Kotlin & Jetpack Compose Android application built with Clean Architecture, real Android Connectivity APIs, `TrafficStats`, Room Database, DataStore, Material 3, Light/Dark themes, and full Arabic/English RTL support.

## Honest Capability Matrix (No Simulated Functionality)

NetBridge never fabricates hotspot activation, connected devices, MAC addresses, or network speeds. It implements every API officially permitted for standard Android apps and clearly documents system-privileged boundaries:

| Feature | API / Mechanism | Privilege Level | NetBridge Implementation |
|---|---|---|---|
| Local Wi-Fi Hotspot (LAN) | `WifiManager.startLocalOnlyHotspot()` | Public SDK (API 26+) | Real activation, OS-managed WPA2 credentials, Foreground Service |
| Full Cellular Internet Tethering | `TetheringManager.startTethering()` | `TETHER_PRIVILEGED` (system/signature) | Opens official Android Hotspot & Tethering Settings via `Intent` |
| Upstream Internet Monitoring | `ConnectivityManager.NetworkCallback` | Public SDK (API 24+) | Live validated internet status, transport type & recovery flow |
| Real Download / Upload Speed | `android.net.TrafficStats` | Public SDK (API 24+) | 1-second RX/TX byte delta loop persisted to Room |
| Session & Device History | Room Database + KSP | Public SDK | Persistent sessions, traffic samples & discovered devices |
| Client IP / MAC Discovery | `/proc/net/arp` & `TetheringEventCallback` | Public API 24–28; SELinux-blocked API 29+ | Reads kernel ARP when permitted; honest empty state on Android 10+ |
| Per-Device Bandwidth & Block | `iptables` / `nftables` / eBPF | Root / OEM system firmware | Displays `Not measurable` instead of guessing per-client traffic |

## Architecture

```
com.netbridge/
├── di/AppContainer.kt                      # Clean manual dependency injection
├── domain/
│   ├── model/HotspotModels.kt              # Pure Kotlin domain models & error types
│   ├── repository/NetBridgeRepositories.kt # Contracts keeping networking decoupled from UI
│   └── validation/NetworkConfigValidator.kt# IEEE 802.11 SSID & WPA2 rules + QR builder
├── data/
│   ├── local/NetBridgeDatabase.kt          # Room Entities, DAOs, Database
│   ├── local/PreferencesDataStore.kt       # Theme, Language (EN/AR), SSID preferences
│   └── repository/                         # StatisticsRepositoryImpl, DeviceRepositoryImpl
├── network/
│   ├── CapabilityInspector.kt              # Runtime SDK & privilege boundary detector
│   ├── HotspotController.kt                # Real LocalOnlyHotspot + System Settings handoff
│   ├── DeviceDiscoveryService.kt           # Guarded ARP reader (never fabricates devices)
│   ├── NetworkMonitorService.kt            # Real ConnectivityManager NetworkCallback
│   └── SpeedMonitor.kt                     # Real TrafficStats delta sampler
├── service/
│   ├── HotspotForegroundService.kt         # connectedDevice Foreground Service + WakeLock
│   └── PermissionManager.kt                # API-level runtime permission resolver
└── ui/
    ├── theme/Theme.kt                      # Material 3 Light & Dark color schemes
    ├── MainViewModel.kt                    # Unified StateFlow state holder
    ├── MainActivity.kt                     # Edge-to-edge host + RTL LayoutDirection + perms
    ├── components/NetBridgeComponents.kt   # Cards, MetricCell, ThroughputLineChart
    └── screens/                            # DashboardScreen, DevicesScreen, NetworkSettingsScreen
```

## Build & Debug APK Generation

### Prerequisites
- Android Studio Ladybug (2024.2.1+) or Meerkat
- JDK 17
- Android SDK Platform 35 (`compileSdk = 35`, `minSdk = 24`)

### Steps
1. Open this `android-project/` directory in Android Studio.
2. Let Gradle sync using the included version catalog (`gradle/libs.versions.toml`).
3. To run unit tests from terminal:
   ```bash
   ./gradlew testDebugUnitTest
   ```
4. To build a Debug APK from terminal:
   ```bash
   ./gradlew assembleDebug
   ```
   Output APK location:
   ```
   app/build/outputs/apk/debug/app-debug.apk
   ```
5. To install directly onto a connected physical Android device via ADB:
   ```bash
   adb install -r app/build/outputs/apk/debug/app-debug.apk
   ```

> **Note:** Always test Wi-Fi hotspot features on **physical Android devices**. Android Emulators lack real SoftAP Wi-Fi hardware for broadcasting a hotspot to other phones.

## Permissions Breakdown

- `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE`, `CHANGE_WIFI_STATE`, `CHANGE_NETWORK_STATE`, `WAKE_LOCK` — Normal permissions for network monitoring and keeping the hotspot service alive.
- `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_CONNECTED_DEVICE` — Required for persistent background monitoring on Android 14+ (API 34+).
- `NEARBY_WIFI_DEVICES` (`usesPermissionFlags="neverForLocation"`) — Required on Android 13+ (API 33+) to launch `LocalOnlyHotspot` without GPS location prompts.
- `ACCESS_FINE_LOCATION` (`maxSdkVersion="32"`) — Required only on Android 7–12 (API 24–32) for `LocalOnlyHotspot`.
- `POST_NOTIFICATIONS` — Required on Android 13+ (API 33+) for the Foreground Service notification.
- `WRITE_SETTINGS` — Optional special access; NetBridge functions without it on modern Android.
- `TETHER_PRIVILEGED` — **Intentionally NOT requested as runtime** because it is `signature|privileged` and cannot be granted to standard Play Store or sideloaded apps.
