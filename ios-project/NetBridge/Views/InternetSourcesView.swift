import SwiftUI

struct InternetSourcesView: View {
    @Environment(\.colorScheme) private var colorScheme
    let monitor: NetworkMonitor
    let sourceManager: InternetSourceManager
    let settings: SettingsManager
    let localization: LocalizationManager

    @State private var showHotspotSheet = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    // Source A: Cellular Internet
                    Button {
                        withAnimation(.snappy) {
                            sourceManager.selectedSource = .mobileData
                        }
                    } label: {
                        VStack(alignment: .leading, spacing: 10) {
                            HStack {
                                Label(localization.sourceATitle, systemImage: "antenna.radiowaves.left.and.right")
                                    .font(.headline)
                                    .foregroundStyle(.primary)
                                Spacer()
                                if sourceManager.selectedSource == .mobileData {
                                    Image(systemName: "checkmark.seal.fill")
                                        .foregroundStyle(NetBridgeTheme.accentCyan)
                                }
                            }

                            Text(sourceManager.limitationMessage(for: .mobileData, isArabic: localization.isArabic))
                                .font(.caption)
                                .foregroundStyle(.secondary)
                                .multilineTextAlignment(.leading)

                            if monitor.currentSnapshot.interfaceKind == .cellular {
                                HStack {
                                    Text(localization.isArabic ? "متاح الآن (بيانات الجوال)" : "Active cellular path detected")
                                        .font(.caption2.weight(.semibold))
                                        .foregroundStyle(NetBridgeTheme.onlineEmerald)
                                    Spacer()
                                    if monitor.currentSnapshot.isExpensive {
                                        Text(localization.isArabic ? "بيانات محدوده/مكلفة" : "Expensive path")
                                            .font(.caption2)
                                            .foregroundStyle(NetBridgeTheme.warningAmber)
                                    }
                                }
                            }
                        }
                        .netBridgeCard()
                        .overlay(
                            RoundedRectangle(cornerRadius: 16, style: .continuous)
                                .strokeBorder(
                                    sourceManager.selectedSource == .mobileData ? NetBridgeTheme.accentCyan : Color.clear,
                                    lineWidth: 1.5
                                )
                        )
                    }
                    .buttonStyle(.plain)

                    // Source B: Existing Wi-Fi
                    Button {
                        withAnimation(.snappy) {
                            sourceManager.selectedSource = .existingWiFi
                        }
                    } label: {
                        VStack(alignment: .leading, spacing: 10) {
                            HStack {
                                Label(localization.sourceBTitle, systemImage: "wifi")
                                    .font(.headline)
                                    .foregroundStyle(.primary)
                                Spacer()
                                if sourceManager.selectedSource == .existingWiFi {
                                    Image(systemName: "checkmark.seal.fill")
                                        .foregroundStyle(NetBridgeTheme.warningAmber)
                                }
                            }

                            Text(
                                sourceManager.currentWiFiSSID
                                    ?? (localization.isArabic ? "اسم الشبكة مخفي بدون صلاحية Apple Wi-Fi Info" : sourceManager.ssidAccessNote)
                            )
                            .font(.caption.monospaced())
                            .foregroundStyle(.secondary)

                            Text(sourceManager.limitationMessage(for: .existingWiFi, isArabic: localization.isArabic))
                                .font(.caption)
                                .foregroundStyle(NetBridgeTheme.warningAmber)
                                .multilineTextAlignment(.leading)
                        }
                        .netBridgeCard()
                        .overlay(
                            RoundedRectangle(cornerRadius: 16, style: .continuous)
                                .strokeBorder(
                                    sourceManager.selectedSource == .existingWiFi ? NetBridgeTheme.warningAmber : Color.clear,
                                    lineWidth: 1.5
                                )
                        )
                    }
                    .buttonStyle(.plain)

                    // Policy Reminder Card
                    VStack(alignment: .leading, spacing: 8) {
                        Label(localization.repeaterWarningTitle, systemImage: "hand.raised.fill")
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(NetBridgeTheme.warningAmber)
                        Text(localization.repeaterWarningBody)
                            .font(.caption)
                            .foregroundStyle(.secondary)

                        Button {
                            showHotspotSheet = true
                        } label: {
                            Label(localization.openHotspotGuide, systemImage: "qrcode")
                                .font(.subheadline.weight(.semibold))
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.borderedProminent)
                        .tint(NetBridgeTheme.accentBlue)
                        .padding(.top, 4)
                    }
                    .netBridgeCard()
                }
                .padding(16)
            }
            .background(NetBridgeTheme.canvasBackground(for: colorScheme))
            .navigationTitle(localization.tabSources)
            .sheet(isPresented: $showHotspotSheet) {
                NavigationStack {
                    PersonalHotspotGuideView(settings: settings, localization: localization)
                        .toolbar {
                            ToolbarItem(placement: .confirmationAction) {
                                Button(localization.isArabic ? "تم" : "Done") {
                                    showHotspotSheet = false
                                }
                            }
                        }
                }
            }
        }
    }
}
