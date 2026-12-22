import Foundation
import SwiftData

enum InternetSourceType: String, CaseIterable, Identifiable, Codable {
    case mobileData
    case existingWiFi

    var id: String { rawValue }
}

enum AppThemeOption: String, CaseIterable, Identifiable {
    case darkNavy
    case system
    case light

    var id: String { rawValue }
}

enum AppLanguageOption: String, CaseIterable, Identifiable {
    case english = "en"
    case arabic = "ar"

    var id: String { rawValue }
}

enum SecurityProtocol: String, CaseIterable, Identifiable, Codable {
    case wpa2 = "WPA"
    case wpa3 = "SAE"
    case open = "nopass"

    var id: String { rawValue }

    var displayName: String {
        switch self {
        case .wpa2: return "WPA2"
        case .wpa3: return "WPA3"
        case .open: return "Open"
        }
    }
}

enum DeviceCategory: String, CaseIterable, Identifiable, Codable {
    case android
    case iphone
    case windows
    case mac
    case other

    var id: String { rawValue }

    var systemImage: String {
        switch self {
        case .android: return "smartphone"
        case .iphone: return "iphone"
        case .windows: return "desktopcomputer"
        case .mac: return "laptopcomputer"
        case .other: return "wifi"
        }
    }

    func label(isArabic: Bool) -> String {
        switch self {
        case .android: return isArabic ? "هاتف Android" : "Android Phone"
        case .iphone: return isArabic ? "iPhone / iPad" : "iPhone / iPad"
        case .windows: return isArabic ? "كمبيوتر Windows" : "Windows PC"
        case .mac: return isArabic ? "كمبيوتر Mac" : "Mac"
        case .other: return isArabic ? "جهاز Wi-Fi آخر" : "Other Wi-Fi Device"
        }
    }
}

enum PathInterfaceKind: String, Codable {
    case cellular
    case wifi
    case wiredEthernet
    case other
    case none

    func localizedLabel(isArabic: Bool) -> String {
        switch self {
        case .cellular: return isArabic ? "بيانات الجوال (4G/5G)" : "Cellular (4G/5G)"
        case .wifi: return "Wi-Fi"
        case .wiredEthernet: return isArabic ? "إيثرنت سلكي" : "Wired Ethernet"
        case .other: return isArabic ? "مسار آخر" : "Other"
        case .none: return isArabic ? "غير متصل" : "Offline"
        }
    }
}

struct NetworkPathSnapshot: Identifiable, Equatable {
    let id = UUID()
    let timestamp: Date
    let isReachable: Bool
    let interfaceKind: PathInterfaceKind
    let isExpensive: Bool
    let isConstrained: Bool
    let note: String?
}

struct TrafficSample: Identifiable, Equatable {
    let id = UUID()
    let timestamp: Date
    let downloadBytesPerSec: Double
    let uploadBytesPerSec: Double
    let totalDownloadBytes: UInt64
    let totalUploadBytes: UInt64
    /// Clearly marks whether the figure comes from device interface counters (en0/pdp_ip0)
    /// rather than private per-client Personal Hotspot traffic (never exposed by iOS).
    let scope: TrafficScope
}

enum TrafficScope: String, Codable {
    case appSessionOnly
    case deviceInterfaceTotals
}

struct ClientGuideStep: Identifiable, Equatable {
    let id = UUID()
    let title: String
    let detail: String
}

struct TroubleshootingTip: Identifiable, Equatable {
    let id = UUID()
    let title: String
    let resolution: String
}

/// Persisted user-managed device entry. Never confused with OS Personal Hotspot discovery.
@Model
final class RegisteredDevice {
    @Attribute(.unique) var id: UUID
    var label: String
    var categoryRaw: String
    var notes: String
    var addedAt: Date
    var lastVerifiedAt: Date?
    /// Optional ID populated ONLY when a future companion NetBridge Client app registers explicitly.
    var companionClientId: String?

    var category: DeviceCategory {
        get { DeviceCategory(rawValue: categoryRaw) ?? .other }
        set { categoryRaw = newValue.rawValue }
    }

    init(
        id: UUID = UUID(),
        label: String,
        category: DeviceCategory = .android,
        notes: String = "",
        addedAt: Date = Date(),
        lastVerifiedAt: Date? = nil,
        companionClientId: String? = nil
    ) {
        self.id = id
        self.label = label
        self.categoryRaw = category.rawValue
        self.notes = notes
        self.addedAt = addedAt
        self.lastVerifiedAt = lastVerifiedAt
        self.companionClientId = companionClientId
    }
}

@Model
final class ConnectionHistoryRecord {
    @Attribute(.unique) var id: UUID
    var timestamp: Date
    var interfaceKindRaw: String
    var isReachable: Bool
    var eventKindRaw: String
    var summary: String

    var interfaceKind: PathInterfaceKind {
        PathInterfaceKind(rawValue: interfaceKindRaw) ?? .none
    }

    init(
        id: UUID = UUID(),
        timestamp: Date = Date(),
        interfaceKind: PathInterfaceKind,
        isReachable: Bool,
        eventKind: String = "path_change",
        summary: String
    ) {
        self.id = id
        self.timestamp = timestamp
        self.interfaceKindRaw = interfaceKind.rawValue
        self.isReachable = isReachable
        self.eventKindRaw = eventKind
        self.summary = summary
    }
}
