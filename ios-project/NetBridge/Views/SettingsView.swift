import SwiftUI

struct SettingsView: View {
    @Environment(\.colorScheme) private var colorScheme
    let settings: SettingsManager
    let localization: LocalizationManager

    @State private var clearedBanner = false

    var body: some View {
        NavigationStack {
            Form {
                Section(localization.isArabic ? "اللغة والاتجاه" : "Language & Direction") {
                    Picker(
                        localization.isArabic ? "اللغة" : "Language",
                        selection: Binding(
                            get: { localization.language },
                            set: { localization.language = $0 }
                        )
                    ) {
                        Text("English (LTR)").tag(AppLanguageOption.english)
                        Text("العربية (RTL)").tag(AppLanguageOption.arabic)
                    }
                }

                Section(localization.isArabic ? "المظهر" : "Appearance") {
                    Picker(
                        localization.isArabic ? "السمة" : "Theme",
                        selection: Binding(
                            get: { settings.themeOption },
                            set: { settings.themeOption = $0 }
                        )
                    ) {
                        Text(localization.isArabic ? "أزرق داكن (الافتراضي)" : "Dark Navy (Default)").tag(AppThemeOption.darkNavy)
                        Text(localization.isArabic ? "النظام" : "System").tag(AppThemeOption.system)
                        Text(localization.isArabic ? "فاتح" : "Light").tag(AppThemeOption.light)
                    }
                }

                Section(localization.isArabic ? "الأمان والخصوصية" : "Security & Privacy") {
                    Toggle(
                        localization.isArabic ? "السماح بحفظ بيانات QR في Keychain" : "Allow Saving QR Credentials in Keychain",
                        isOn: Binding(
                            get: { settings.rememberCredentialsInKeychain },
                            set: { settings.rememberCredentialsInKeychain = $0 }
                        )
                    )

                    Button(role: .destructive) {
                        QRCodeManager.clearSavedCredentials()
                        settings.rememberCredentialsInKeychain = false
                        clearedBanner = true
                    } label: {
                        Text(localization.isArabic ? "حذف بيانات QR المحفوظة" : "Clear Saved QR Credentials")
                    }

                    if clearedBanner {
                        Text(localization.isArabic ? "تم حذف بيانات Keychain بأمان." : "Keychain credentials cleared.")
                            .font(.caption)
                            .foregroundStyle(NetBridgeTheme.onlineEmerald)
                    }
                }

                Section(localization.isArabic ? "بروتوكول العميل الاختياري" : "Optional Companion Client") {
                    Text(
                        localization.isArabic
                            ? "يدعم NetBridge بروتوكول تسجيل اختياري (ClientCompanionProtocol v1.0) لتطبيق عميل مستقبلي على Android وiOS. لا يحتاج الضيوف إلى التطبيق للاتصال بالإنترنت."
                            : "Includes ClientCompanionProtocol v1.0 foundation for a future optional Android/iOS client app. Guests never need an app to connect to Personal Hotspot."
                    )
                    .font(.caption)
                    .foregroundStyle(.secondary)
                }

                Section(localization.isArabic ? "توافق متجر App Store" : "App Store & Privacy Compliance") {
                    Text(
                        localization.isArabic
                            ? "يستخدم واجهات Apple الرسمية فقط (Network.framework وCoreImage وSwiftData). لا يحتوي على واجهات خاصة أو تتبع أو تكرار Wi-Fi وهمي."
                            : "Official Apple APIs only (Network.framework, CoreImage, SwiftData, Keychain). Zero private APIs, zero tracking, zero fake Wi-Fi repeating."
                    )
                    .font(.caption)
                    .foregroundStyle(.secondary)

                    HStack {
                        Text(localization.isArabic ? "الإصدار" : "Version")
                        Spacer()
                        Text("1.0.0 (Build 1)").foregroundStyle(.secondary).monospacedDigit()
                    }
                }
            }
            .scrollContentBackground(.hidden)
            .background(NetBridgeTheme.canvasBackground(for: colorScheme))
            .navigationTitle(localization.tabSettings)
        }
    }
}
