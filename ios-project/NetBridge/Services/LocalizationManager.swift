import Foundation
import Observation

/// Centralized English/Arabic localization manager with full RTL layout support.
@Observable
final class LocalizationManager {
    private let langKey = "netbridge_ios_lang"

    var language: AppLanguageOption {
        didSet { UserDefaults.standard.set(language.rawValue, forKey: langKey) }
    }

    var isArabic: Bool { language == .arabic }

    init(defaultLanguage: AppLanguageOption? = nil) {
        if let defaultLanguage {
            self.language = defaultLanguage
        } else {
            let saved = UserDefaults.standard.string(forKey: langKey) ?? AppLanguageOption.english.rawValue
            self.language = AppLanguageOption(rawValue: saved) ?? .english
        }
    }

    // Navigation
    var tabDashboard: String { isArabic ? "الرئيسية" : "Dashboard" }
    var tabSources: String { isArabic ? "المصادر" : "Sources" }
    var tabDevices: String { isArabic ? "الأجهزة" : "Devices" }
    var tabStats: String { isArabic ? "الإحصائيات" : "Stats" }
    var tabSettings: String { isArabic ? "الإعدادات" : "Settings" }

    // Dashboard & Sources
    var appTitle: String { "NetBridge" }
    var hotspotStatusTitle: String { isArabic ? "حالة نقطة الاتصال الشخصية" : "Personal Hotspot Setup" }
    var openHotspotGuide: String { isArabic ? "إعداد المشاركة وQR" : "Hotspot Setup & QR" }
    var openSettingsButton: String { isArabic ? "فتح الإعدادات" : "Open iOS Settings" }
    var sourceATitle: String { isArabic ? "المصدر أ: بيانات الجوال (4G / 5G)" : "Source A: Cellular Internet (4G / 5G)" }
    var sourceBTitle: String { isArabic ? "المصدر ب: شبكة Wi-Fi حالية" : "Source B: Existing Wi-Fi" }
    var repeaterWarningTitle: String { isArabic ? "قيود iOS: لا يوجد تكرار Wi-Fi" : "iOS Policy: No Wi-Fi Repeating" }
    var repeaterWarningBody: String {
        isArabic
            ? "لا تسمح تطبيقات App Store باستقبال شبكة Wi-Fi وإعادة بثّها كنقطة اتصال مستقلة. لمشاركة الإنترنت استخدم بيانات الجوال أو راوتر سفر خارجي."
            : "Ordinary iOS apps cannot turn an existing Wi-Fi connection into a separate Wi-Fi hotspot. Use Cellular Personal Hotspot or an external travel router."
    }

    // Traffic transparency
    var interfaceTrafficLabel: String { isArabic ? "حركة الواجهة (en0 / pdp_ip0)" : "Device Interface Traffic" }
    var trafficDisclaimer: String {
        isArabic
            ? "ملاحظة: يميّز iOS بين عدادات الواجهة/التطبيق ولا يعرض استهلاك كل عميل في نقطة الاتصال الشخصية."
            : "Note: Reflects session interface/app counters only. iOS never exposes per-client Personal Hotspot byte totals."
    }

    // Devices
    var deviceDisclaimerTitle: String { isArabic ? "سجل أجهزة يدوي" : "User-Managed Device Registry" }
    var deviceDisclaimerBody: String {
        isArabic
            ? "لا يكشف نظام iOS قائمة الأجهزة المتصلة بنقطة الاتصال الشخصية أو إمكانية حظرها أو تحديد سرعتها للتطبيقات العادية."
            : "iOS does not expose the live Personal Hotspot client list or allow third-party device blocking or bandwidth caps."
    }

    // QR
    var qrTitle: String { isArabic ? "مشاركة QR لنقطة الاتصال" : "Wi-Fi QR Code Sharing" }
    var qrSecurityNote: String {
        isArabic
            ? "لا يقرأ NetBridge كلمة مرور نقطة الاتصال تلقائياً؛ أدخلها يدوياً وتُحفظ في Keychain فقط عند التفعيل."
            : "NetBridge never reads your hotspot password automatically. Credentials stay in memory unless you opt in to Keychain storage."
    }
}
