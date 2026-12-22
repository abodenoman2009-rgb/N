# App Store Submission Checklist — NetBridge iOS

## Technical & Compliance
- [ ] Physical iPhone testing completed on iOS 17+ (Cellular, Wi-Fi, Airplane Mode transitions).
- [ ] Cross-device connectivity verified with Android phone, second iPhone, Windows PC, and Mac.
- [ ] Scannable Wi-Fi QR tested with Android Camera and iPhone Camera (English + Arabic SSIDs).
- [ ] Complete Arabic RTL layout checked across all 5 tabs and modal sheets.
- [ ] Zero private APIs used; zero unauthorized entitlements enabled.
- [ ] `PrivacyInfo.xcprivacy` verified in Xcode Archive Privacy Report.
- [ ] `ITSAppUsesNonExemptEncryption` set to `false` in `Info.plist`.
- [ ] `NetBridgeTests` and `NetBridgeUITests` passing cleanly.

## Assets & Metadata
- [ ] `1024x1024` opaque App Icon added to `AppIcon.appiconset`.
- [ ] 6.7" & 6.1" App Store screenshots captured in Dark Navy (English & Arabic).
- [ ] Privacy Policy URL published describing zero tracking and opt-in-only Keychain storage.
- [ ] Review Notes include exact clarification:
  > "NetBridge uses Apple's official Network.framework (NWPathMonitor), CoreImage QR generation, and SwiftData. It does not toggle Personal Hotspot programmatically, repeat existing Wi-Fi, or access private client lists. Users configure Personal Hotspot directly in iOS Settings."
- [ ] Age Rating questionnaire completed (`4+`).
- [ ] Version (`1.0.0`) and Build (`1`) incremented before each upload.
