import SwiftUI

struct PersonalHotspotGuideView: View {
    @Environment(\.colorScheme) private var colorScheme
    let settings: SettingsManager
    let localization: LocalizationManager

    @State private var ssid = ""
    @State private var passphrase = ""
    @State private var security: SecurityProtocol = .wpa2
    @State private var showPassphrase = false
    @State private var selectedGuideCategory: DeviceCategory = .android

    private var isValidConfig: Bool {
        QRCodeManager.validateSSID(ssid)
            && (security == .open || QRCodeManager.validateWPA2Passphrase(passphrase))
    }

    private var qrPayload: String? {
        guard isValidConfig else { return nil }
        return QRCodeManager.buildPayload(ssid: ssid, passphrase: passphrase, security: security)
    }

    private var qrImage: UIImage? {
        guard let payload = qrPayload else { return nil }
        return QRCodeManager.makeQRCodeImage(payload: payload)
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                // Step-by-step Apple Personal Hotspot setup
                VStack(alignment: .leading, spacing: 10) {
                    Text(localization.hotspotStatusTitle)
                        .font(.headline)
                    ForEach(Array(PersonalHotspotGuide.setupSteps(isArabic: localization.isArabic).enumerated()), id: \.offset) { idx, step in
                        HStack(alignment: .top, spacing: 10) {
                            Text("\(idx + 1)")
                                .font(.caption.bold())
                                .foregroundStyle(NetBridgeTheme.navyCanvas)
                                .frame(width: 22, height: 22)
                                .background(NetBridgeTheme.accentCyan)
                                .clipShape(Circle())
                            Text(step)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }

                    Button {
                        PersonalHotspotGuide.openAppSettings()
                    } label: {
                        Label(localization.openSettingsButton, systemImage: "gear")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(NetBridgeTheme.accentBlue)
                }
                .netBridgeCard()

                // Standards-Compliant Wi-Fi QR Code Generator
                VStack(alignment: .leading, spacing: 12) {
                    Text(localization.qrTitle)
                        .font(.headline)
                    Text(localization.qrSecurityNote)
                        .font(.caption)
                        .foregroundStyle(.secondary)

                    TextField(localization.isArabic ? "اسم الشبكة (SSID)" : "Hotspot Name (SSID)", text: $ssid)
                        .textFieldStyle(.roundedBorder)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()

                    Text("\(QRCodeManager.ssidByteCount(ssid)) / 32 UTF-8 bytes")
                        .font(.caption2.monospacedDigit())
                        .environment(\.layoutDirection, .leftToRight)
                        .foregroundStyle(QRCodeManager.validateSSID(ssid) ? NetBridgeTheme.onlineEmerald : .secondary)

                    Picker(localization.isArabic ? "الأمان" : "Security", selection: $security) {
                        ForEach(SecurityProtocol.allCases) { proto in
                            Text(proto.displayName).tag(proto)
                        }
                    }
                    .pickerStyle(.segmented)

                    if security != .open {
                        HStack {
                            Group {
                                if showPassphrase {
                                    TextField(localization.isArabic ? "كلمة المرور" : "Passphrase", text: $passphrase)
                                } else {
                                    SecureField(localization.isArabic ? "كلمة المرور" : "Passphrase", text: $passphrase)
                                }
                            }
                            .textFieldStyle(.roundedBorder)
                            .environment(\.layoutDirection, .leftToRight)

                            Button {
                                showPassphrase.toggle()
                            } label: {
                                Image(systemName: showPassphrase ? "eye.slash" : "eye")
                            }
                            .buttonStyle(.bordered)
                        }

                        Button {
                            passphrase = QRCodeManager.generateSecurePassword(length: 16)
                        } label: {
                            Label(
                                localization.isArabic ? "توليد كلمة مرور آمنة" : "Generate Secure Password",
                                systemImage: "key.fill"
                            )
                            .font(.caption.weight(.semibold))
                        }
                    }

                    Toggle(
                        localization.isArabic ? "حفظ اختياري داخل Keychain على هذا الجهاز فقط" : "Opt-in: Save in this device's Keychain",
                        isOn: Binding(
                            get: { settings.rememberCredentialsInKeychain },
                            set: { enabled in
                                settings.rememberCredentialsInKeychain = enabled
                                if enabled && !ssid.isEmpty && !passphrase.isEmpty {
                                    QRCodeManager.saveOptionalCredentialsToKeychain(ssid: ssid, passphrase: passphrase)
                                }
                            }
                        )
                    )
                    .font(.caption)

                    if let image = qrImage, let payload = qrPayload {
                        VStack(spacing: 10) {
                            Image(uiImage: image)
                                .interpolation(.none)
                                .resizable()
                                .scaledToFit()
                                .frame(width: 200, height: 200)
                                .padding(12)
                                .background(Color.white)
                                .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))

                            ShareLink(
                                item: Image(uiImage: image),
                                preview: SharePreview("NetBridge Wi-Fi QR", image: Image(uiImage: image))
                            ) {
                                Label(
                                    localization.isArabic ? "مشاركة / حفظ صورة QR" : "Share / Save QR Image",
                                    systemImage: "square.and.arrow.up"
                                )
                                .frame(maxWidth: .infinity)
                            }
                            .buttonStyle(.borderedProminent)
                            .tint(NetBridgeTheme.accentCyan)

                            Text(payload)
                                .font(.caption2.monospaced())
                                .environment(\.layoutDirection, .leftToRight)
                                .foregroundStyle(.secondary)
                        }
                        .frame(maxWidth: .infinity)
                    }
                }
                .netBridgeCard()

                // Cross-Device Client Connection Instructions
                VStack(alignment: .leading, spacing: 10) {
                    Text(localization.isArabic ? "إرشادات الاتصال للأجهزة الأخرى" : "Cross-Device Client Guides")
                        .font(.headline)

                    Picker("Device", selection: $selectedGuideCategory) {
                        ForEach(DeviceCategory.allCases) { cat in
                            Text(cat.label(isArabic: localization.isArabic)).tag(cat)
                        }
                    }
                    .pickerStyle(.menu)

                    ForEach(PersonalHotspotGuide.connectionGuide(for: selectedGuideCategory, isArabic: localization.isArabic)) { step in
                        VStack(alignment: .leading, spacing: 2) {
                            Text(step.title).font(.caption.weight(.semibold))
                            Text(step.detail).font(.caption2).foregroundStyle(.secondary)
                        }
                    }
                }
                .netBridgeCard()

                // Troubleshooting Playbook
                VStack(alignment: .leading, spacing: 10) {
                    Text(localization.isArabic ? "حل المشكلات الشائعة" : "Troubleshooting")
                        .font(.headline)
                    ForEach(PersonalHotspotGuide.troubleshootingTips(isArabic: localization.isArabic)) { tip in
                        VStack(alignment: .leading, spacing: 2) {
                            Text(tip.title).font(.caption.weight(.semibold)).foregroundStyle(NetBridgeTheme.warningAmber)
                            Text(tip.resolution).font(.caption2).foregroundStyle(.secondary)
                        }
                    }
                }
                .netBridgeCard()
            }
            .padding(16)
        }
        .background(NetBridgeTheme.canvasBackground(for: colorScheme))
        .navigationTitle(localization.qrTitle)
        .onAppear {
            if settings.rememberCredentialsInKeychain,
               let saved = QRCodeManager.loadOptionalCredentialsFromKeychain() {
                ssid = saved.ssid
                passphrase = saved.passphrase
            }
        }
        .onChange(of: ssid) { _, _ in persistIfOptedIn() }
        .onChange(of: passphrase) { _, _ in persistIfOptedIn() }
    }

    private func persistIfOptedIn() {
        if settings.rememberCredentialsInKeychain && !ssid.isEmpty && !passphrase.isEmpty {
            QRCodeManager.saveOptionalCredentialsToKeychain(ssid: ssid, passphrase: passphrase)
        }
    }
}
