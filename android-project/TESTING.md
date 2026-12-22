# NetBridge — Physical Device Testing Guide

Use two or more physical Android devices (1 host phone + 1 or more client phones). Emulators cannot broadcast real SoftAP Wi-Fi networks.

## 1. Hotspot Activation Test (Host Device)
- Install `app-debug.apk` via `adb install -r app/build/outputs/apk/debug/app-debug.apk`.
- Launch NetBridge and grant requested permissions (`NEARBY_WIFI_DEVICES` on Android 13+ or Location on Android 7–12, plus Notifications).
- Tap **Start Local Hotspot**.
- **Expected:** Status transitions `Idle -> Starting -> Local Hotspot Active`. Real OS-generated SSID and WPA2 passphrase appear. Persistent Foreground Service notification appears.

## 2. Multiple Client Connection Test
- On 2+ client Android phones, open Wi-Fi Settings and join the displayed SSID using the copied passphrase.
- **Expected:** Clients obtain DHCP addresses on the host's local subnet.
- Check the **Devices** tab in NetBridge:
  - Android 9 and below (readable `/proc/net/arp`): Real IP/MAC rows appear with `Connected` status and are stored in Room history.
  - Android 10+ (SELinux blocked): Honest explanation appears stating why `/proc/net/arp` is restricted—zero fake clients are shown.

## 3. Full Cellular Internet Sharing Verification
- Tap **Open System Hotspot Settings** on the host Dashboard.
- Enable the system Mobile Hotspot manually.
- Connect a client phone and load a webpage or run a ping test.
- Verify internet availability flows through the host's cellular connection.

## 4. Network Disconnection & Recovery Test
- While NetBridge is monitoring, toggle Airplane Mode on for 10 seconds, then off.
- **Expected:** Upstream status transitions `Online (Validated) -> No Internet Connection -> Reconnecting… -> Online (Validated)` via `ConnectivityManager.NetworkCallback`.

## 5. Permission Denial Test
- Revoke Nearby Wi-Fi Devices / Location in Android App Info.
- Relaunch NetBridge and tap **Start Local Hotspot**.
- **Expected:** App catches denial cleanly without crashing and displays the Grant Permissions CTA plus error text.

## 6. Real Data Monitoring Test
- With monitoring active, transfer a known file on the host device (e.g., 10 MB download).
- **Expected:** `Download Speed` and `Total Downloaded` update every second from `android.net.TrafficStats`, plot on the Compose line chart, and persist in Room `hotspot_sessions` when stopped.

## 7. RTL & Dual-Theme Check
- Open **Settings**, switch Language to **العربية**.
- **Expected:** Entire Compose layout mirrors to RTL (`LayoutDirection.Rtl`) with translated Arabic strings.
- Toggle Light / Dark / System themes and confirm contrast remains readable on all cards and text fields.
