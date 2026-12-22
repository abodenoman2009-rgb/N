import Foundation
import UIKit

/// Provides official iOS Personal Hotspot setup guidance, cross-device client instructions
/// (Android, iPhone/iPad, Windows, Mac, Other Wi-Fi), and troubleshooting steps.
/// Never claims programmatic control over Apple's Personal Hotspot toggle.
enum PersonalHotspotGuide {
    static func openAppSettings() {
        guard let url = URL(string: UIApplication.openSettingsURLString) else { return }
        UIApplication.shared.open(url)
    }

    static func setupSteps(isArabic: Bool) -> [String] {
        if isArabic {
            return [
                "افتح تطبيق «الإعدادات» (Settings) على جهاز iPhone.",
                "انتقل إلى «نقطة الاتصال الشخصية» (Personal Hotspot) أو «خلوي» ثم «نقطة الاتصال الشخصية».",
                "فعّل خيار «السماح للآخرين بالانضمام» (Allow Others to Join).",
                "لأجهزة Android وWindows الأقدم، فعّل «زيادة التوافق» (Maximize Compatibility) لاستخدام 2.4 GHz.",
                "أدخل اسم الشبكة وكلمة المرور يدوياً في مولّد QR لمشاركتهما بأمان بدون الحاجة لتثبيت تطبيق على العميل."
            ]
        }
        return [
            "Open the iOS Settings app on your iPhone.",
            "Tap Personal Hotspot (or Cellular → Personal Hotspot).",
            "Toggle on 'Allow Others to Join'.",
            "Enable 'Maximize Compatibility' (2.4 GHz) if older Android or Windows devices cannot see the network.",
            "Optionally enter your hotspot SSID and password in the QR tool below so clients connect in one scan."
        ]
    }

    static func connectionGuide(for category: DeviceCategory, isArabic: Bool) -> [ClientGuideStep] {
        switch category {
        case .android:
            return isArabic
                ? [
                    ClientGuideStep(title: "1. افتح إعدادات Wi-Fi", detail: "اسحب شريط الإشعارات في هاتف Android واختر شبكة Wi-Fi."),
                    ClientGuideStep(title: "2. امسح رمز QR أو اختر الاسم", detail: "امسح رمز NetBridge QR أو اضغط على اسم جهاز iPhone وأدخل كلمة المرور."),
                    ClientGuideStep(title: "3. إذا لم تظهر الشبكة", detail: "فعّل «زيادة التوافق» في إعدادات نقطة الاتصال الشخصية على iPhone."),
                ]
                : [
                    ClientGuideStep(title: "1. Open Wi-Fi Settings", detail: "Open Settings → Network & Internet → Wi-Fi on the Android phone."),
                    ClientGuideStep(title: "2. Scan QR or Join Network", detail: "Tap the QR scanner icon or select your iPhone's name and enter the hotspot password."),
                    ClientGuideStep(title: "3. Network Not Visible?", detail: "Turn on 'Maximize Compatibility' (2.4 GHz) in iPhone Personal Hotspot settings."),
                ]
        case .iphone:
            return isArabic
                ? [
                    ClientGuideStep(title: "1. انضمام فوري أو يدوي", detail: "أجهزة نفس حساب Apple ID تظهر تلقائياً؛ غير ذلك اختر الشبكة من إعدادات Wi-Fi."),
                    ClientGuideStep(title: "2. مسح رمز QR بالكاميرا", detail: "افتح كاميرا iPhone العميل ووجّهها إلى رمز QR للانضمام فوراً."),
                ]
                : [
                    ClientGuideStep(title: "1. Instant Hotspot or Wi-Fi", detail: "Devices signed into the same Apple ID join automatically; otherwise pick the iPhone under Wi-Fi."),
                    ClientGuideStep(title: "2. Camera QR Scan", detail: "Open the client iPhone's Camera app and point at the NetBridge QR code to join instantly."),
                ]
        case .windows:
            return isArabic
                ? [
                    ClientGuideStep(title: "1. قائمة الشبكات", detail: "اضغط على أيقونة Wi-Fi في شريط مهام Windows واختر اسم جهاز iPhone."),
                    ClientGuideStep(title: "2. إدخال كلمة المرور", detail: "أدخل كلمة مرور نقطة الاتصال وتحقق من ظهور حالة «Connected, secured»."),
                    ClientGuideStep(title: "3. بديل USB الموثوق", detail: "يمكن توصيل iPhone بكابل USB مع iTunes/Apple Devices لمشاركة أكثر استقراراً."),
                ]
                : [
                    ClientGuideStep(title: "1. Open Wi-Fi Tray", detail: "Click the network icon in the Windows taskbar and choose your iPhone's hotspot name."),
                    ClientGuideStep(title: "2. Enter Passphrase", detail: "Type the Personal Hotspot password and verify status reads 'Connected, secured'."),
                    ClientGuideStep(title: "3. USB Fallback", detail: "For maximum stability or charging, connect via USB cable with Apple Devices installed on Windows."),
                ]
        case .mac:
            return isArabic
                ? [
                    ClientGuideStep(title: "1. قائمة Wi-Fi في macOS", detail: "اضغط على أيقونة Wi-Fi في شريط القوائم واختر iPhone من قسم Personal Hotspot."),
                    ClientGuideStep(title: "2. التحقق من وضع الطاقة المنخفضة", detail: "إيقاف Low Data Mode يحسن سرعة التحميل على جهاز Mac."),
                ]
                : [
                    ClientGuideStep(title: "1. macOS Wi-Fi Menu", detail: "Click Wi-Fi in the menu bar and select your iPhone under Personal Hotspot."),
                    ClientGuideStep(title: "2. Check Data Mode", detail: "Disable Low Data Mode in macOS Wi-Fi details if downloads feel throttled."),
                ]
        case .other:
            return isArabic
                ? [
                    ClientGuideStep(title: "1. استخدم وضع 2.4 GHz", detail: "فعّل «زيادة التوافق» على iPhone لتتمكن الأجهزة اللوحية أو إنترنت الأشياء من رؤية الشبكة."),
                    ClientGuideStep(title: "2. تحقق من دعم WPA2", detail: "تجنب أحرف الرموز المعقدة إذا كان الجهاز القديم يواجه مشكلة في المصادقة."),
                ]
                : [
                    ClientGuideStep(title: "1. Enable 2.4 GHz Mode", detail: "Toggle 'Maximize Compatibility' on iPhone so older tablets, TVs, or IoT devices discover the SSID."),
                    ClientGuideStep(title: "2. Verify Security Type", detail: "Prefer WPA2 and printable ASCII passphrases for widest cross-device compatibility."),
                ]
        }
    }

    static func troubleshootingTips(isArabic: Bool) -> [TroubleshootingTip] {
        if isArabic {
            return [
                TroubleshootingTip(
                    title: "نقطة الاتصال لا تظهر في الإعدادات",
                    resolution: "تأكد من تفعيل بيانات الجوال وأن باقتك لدى شركة الاتصالات تدعم مشاركة الإنترنت (Tethering)."
                ),
                TroubleshootingTip(
                    title: "الجهاز متصل بدون إنترنت",
                    resolution: "افحص حالة NWPathMonitor داخل NetBridge؛ إن كان المسار غير متاح، جرّب تشغيل وضع الطيران 10 ثوانٍ ثم إيقافه."
                ),
                TroubleshootingTip(
                    title: "انقطاع الاتصال بعد قفل الشاشة",
                    resolution: "أبقِ شاشة نقطة الاتصال مفتوحة أثناء انضمام الأجهزة الجديدة؛ يدخل iOS وضع السكون لتوفير البطارية عند عدم وجود حركة."
                ),
            ]
        }
        return [
            TroubleshootingTip(
                title: "Personal Hotspot Missing in Settings",
                resolution: "Confirm Cellular Data is enabled and verify your carrier plan includes tethering/hotspot support."
            ),
            TroubleshootingTip(
                title: "Client Connected With No Internet",
                resolution: "Check NetBridge's NWPathMonitor reachability card. If cellular is offline, toggle Airplane Mode for 10 seconds."
            ),
            TroubleshootingTip(
                title: "Hotspot Drops After Screen Lock",
                resolution: "Keep the Personal Hotspot Settings screen open while new devices pair; iOS sleeps idle radios to save battery."
            ),
        ]
    }
}
