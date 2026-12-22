# NetBridge iOS Distribution Guide

NetBridge supports two Apple distribution tracks. Choose the track that matches your team's Apple Developer Program membership and audience.

---

## Track A: Public App Store Release

1. **Bundle Identifier & Signing**
   - Open `NetBridge.xcodeproj` in Xcode 16+.
   - Select target `NetBridge` → **Signing & Capabilities**.
   - Confirm Bundle ID (replace `com.netbridge.ios` with your unique reverse-DNS ID).
   - Enable **Automatically manage signing** and select your Apple Developer Team.
2. **App Icon & Launch Screen**
   - Drop a `1024x1024` RGB PNG (no alpha channel) into `NetBridge/Assets.xcassets/AppIcon.appiconset`.
   - Launch screen automatically uses `BackgroundNavy` (`#0A1325`) from `Info.plist`.
3. **Privacy & Export Compliance**
   - `PrivacyInfo.xcprivacy` is bundled with `NSPrivacyTracking = false` and `UserDefaults` reason `CA92.1`.
   - `ITSAppUsesNonExemptEncryption = false` is set in `Info.plist`.
4. **Archive & Upload**
   - Select **Any iOS Device (arm64)**.
   - Product → **Archive** → **Distribute App** → **App Store Connect** → **Upload**.
5. **App Store Connect Metadata**
   - Add English and Arabic app descriptions explaining clearly that NetBridge guides Apple's native Personal Hotspot, monitors `NWPathMonitor` reachability, and generates Wi-Fi QR codes — never promising Wi-Fi repeating or private hotspot controls.

---

## Track B: Private Distribution

### 1. TestFlight (Internal & External Beta)
- Upload the Release Archive to App Store Connect.
- Add internal testers (up to 100 App Store Connect users) or submit for Beta App Review for up to 10,000 external testers.

### 2. Ad Hoc Distribution (Up to 100 Devices/Year)
- Collect recipient iPhone UDIDs and register them in Apple Developer Portal → **Certificates, Identifiers & Profiles → Devices**.
- Archive → **Distribute App** → **Release Testing (Ad Hoc)** → export `.ipa`.

### 3. Apple Business Manager (Custom Apps)
- Ideal for organizations deploying NetBridge privately to company-owned iPhones via MDM.
- Upload to App Store Connect → **Pricing and Availability → Private (Apple Business Manager)** and specify Organization IDs.

### 4. Apple Developer Enterprise Program (Eligible Only)
- Use only if your organization already holds an eligible Enterprise membership and distributes strictly to employees.
- Archive → **Distribute App** → **Enterprise** → sign with In-House provisioning profile.

## Command-Line Release Archive Example

```bash
xcodebuild -project NetBridge.xcodeproj \
  -scheme NetBridge \
  -configuration Release \
  -destination 'generic/platform=iOS' \
  archive -archivePath build/NetBridge.xcarchive
```
