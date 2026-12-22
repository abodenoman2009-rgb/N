import Foundation
import NetworkExtension
import Observation

/// Manages user-selected upstream internet source guidance using official Apple APIs only.
@Observable
final class InternetSourceManager {
    var selectedSource: InternetSourceType = .mobileData
    private(set) var currentWiFiSSID: String?
    private(set) var ssidAccessNote: String = "SSID display requires the Apple-approved Access Wi-Fi Information entitlement."

    func refreshCurrentWiFiSSID() {
        #if canImport(NetworkExtension)
        NEHotspotNetwork.fetchCurrent { [weak self] network in
            DispatchQueue.main.async {
                if let name = network?.ssid, !name.isEmpty {
                    self?.currentWiFiSSID = name
                    self?.ssidAccessNote = "Provided by NEHotspotNetwork."
                } else {
                    self?.currentWiFiSSID = nil
                    self?.ssidAccessNote = "Unavailable — iOS hides the current SSID without the Access Wi-Fi Information entitlement and Location permission."
                }
            }
        }
        #endif
    }

    func limitationMessage(for source: InternetSourceType, isArabic: Bool) -> String {
        switch source {
        case .mobileData:
            return isArabic
                ? "لا يسمح نظام iOS للتطبيقات العادية بتشغيل نقطة الاتصال الشخصية برمجياً. افتح الإعدادات وفعّل «السماح للآخرين بالانضمام» (قد يتطلب دعم شركة الاتصالات)."
                : "iOS does not allow third-party apps to toggle Personal Hotspot programmatically. Open Settings and enable 'Allow Others to Join' (carrier support may be required)."
        case .existingWiFi:
            return isArabic
                ? "لا يمكن لأجهزة iPhone عبر تطبيقات App Store استقبال شبكة Wi-Fi وإعادة بثّها كنقطة اتصال مستقلة. استخدم بيانات الجوال أو جهاز توجيه سفر خارجي (Travel Router)."
                : "Standard iOS App Store apps cannot repeat an existing Wi-Fi network as a separate hotspot. Use Cellular Personal Hotspot or a dedicated external travel router."
        }
    }
}
