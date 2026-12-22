# NetBridge for iOS (SwiftUI · iOS 17+)

Complete cross-device iOS internet management platform using official Apple APIs only. An iPhone acts as the host via Apple's native **Personal Hotspot**, while Android phones, other iPhones, Windows PCs, Macs, and other Wi-Fi devices connect without needing any app installed.

## Architecture (MVVM + Swift Concurrency + SwiftData)

- `Models/NetBridgeModels.swift`: Domain types (`InternetSourceType`, `DeviceCategory`, `TrafficSample`, `RegisteredDevice`, `ConnectionHistoryRecord`).
- `Services/NetworkMonitor.swift`: Real-time `NWPathMonitor` reachability, interface type, interruption detection, and handoff events.
- `Services/InternetSourceManager.swift`: Source A (Cellular 4G/5G guidance) and Source B (Existing Wi-Fi + explicit repeater impossibility notice).
- `Services/PersonalHotspotGuide.swift`: Official Settings handoff, cross-device setup instructions (Android, iPhone, Windows, Mac, Other), and troubleshooting playbook.
- `Services/DeviceRegistry.swift`: User-managed SwiftData device registry (explicitly separated from OS hotspot client discovery).
- `Services/QRCodeManager.swift`: Standards-compliant Wi-Fi QR (`CoreImage`), `SecRandomCopyBytes` password generator, and strictly opt-in Keychain storage.
- `Services/StatisticsManager.swift`: Foreground session `getifaddrs` (`en0` / `pdp_ip0`) deltas, uptime, and `NWPathMonitor` stability calculation.
- `Services/ConnectionHistoryManager.swift`: Persists and prunes `NWPathMonitor` path transitions in SwiftData.
- `Services/LocalizationManager.swift`: Full English and Arabic RTL localization.
- `Services/ClientCompanionProtocol.swift`: Optional future companion client protocol foundation (v1.0).
- `Theme/NetBridgeTheme.swift`: Dark navy canvas (`#0A1325`) with blue/cyan accents (`#3B82F6` / `#22D3EE`).

## Honest iOS Platform Boundaries

- **No Wi-Fi Repeating:** Ordinary iOS apps cannot turn an existing Wi-Fi connection into a separate Wi-Fi hotspot.
- **No Programmatic Hotspot Toggle:** iOS requires users to toggle Personal Hotspot manually in Settings.
- **No Hidden Client List or Blocking:** iOS never exposes connected Personal Hotspot clients, per-client bytes, device blocking, or bandwidth limits to App Store apps.

## Build & Run (macOS + Xcode 16+)

```bash
brew install xcodegen
cd ios-project
xcodegen generate
open NetBridge.xcodeproj
```

1. Select your Apple Developer Team under **Signing & Capabilities**.
2. Choose a physical iPhone (iOS 17+) for real `NWPathMonitor` Cellular/Wi-Fi and Personal Hotspot testing.
3. Press `Cmd + R` to build and run, or `Cmd + U` to run `NetBridgeTests` and `NetBridgeUITests`.

See `DISTRIBUTION.md`, `APP_STORE_CHECKLIST.md`, and `OPTIONAL_CLIENT_PROTOCOL.md` for release instructions.
