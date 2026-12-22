import SwiftData
import SwiftUI

struct DashboardView: View {
    @Environment(\.colorScheme) private var colorScheme
    @Query(sort: \ConnectionHistoryRecord.timestamp, order: .reverse)
    private var historyRecords: [ConnectionHistoryRecord]

    let monitor: NetworkMonitor
    let sourceManager: InternetSourceManager
    let statsManager: StatisticsManager
    let settings: SettingsManager
    let localization: LocalizationManager

    @State private var showHotspotSheet = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    // Reachability & Active Source Hero Card
                    VStack(alignment: .leading, spacing: 12) {
                        HStack(alignment: .center) {
                            Label(
                                monitor.currentSnapshot.isReachable
                                    ? (localization.isArabic ? "متصل بالإنترنت" : "Internet Reachable")
                                    : (localization.isArabic ? "لا يوجد اتصال" : "Offline"),
                                systemImage: monitor.currentSnapshot.isReachable ? "checkmark.circle.fill" : "wifi.slash"
                            )
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(monitor.currentSnapshot.isReachable ? NetBridgeTheme.onlineEmerald : NetBridgeTheme.offlineRose)

                            Spacer()

                            Text(monitor.currentSnapshot.interfaceKind.localizedLabel(isArabic: localization.isArabic))
                                .font(.caption.monospaced())
                                .foregroundStyle(NetBridgeTheme.accentCyan)
                        }

                        Text(
                            sourceManager.selectedSource == .mobileData
                                ? localization.sourceATitle
                                : localization.sourceBTitle
                        )
                        .font(.title3.weight(.bold))

                        Text(localization.trafficDisclaimer)
                            .font(.caption)
                            .foregroundStyle(.secondary)

                        HStack(spacing: 10) {
                            Button {
                                showHotspotSheet = true
                            } label: {
                                Label(localization.openHotspotGuide, systemImage: "qrcode")
                                    .font(.subheadline.weight(.semibold))
                                    .frame(maxWidth: .infinity)
                            }
                            .buttonStyle(.borderedProminent)
                            .tint(NetBridgeTheme.accentBlue)

                            Button {
                                PersonalHotspotGuide.openAppSettings()
                            } label: {
                                Image(systemName: "gear")
                                    .font(.subheadline.weight(.semibold))
                            }
                            .buttonStyle(.bordered)
                            .tint(NetBridgeTheme.accentCyan)
                            .accessibilityLabel(localization.openSettingsButton)
                        }
                    }
                    .netBridgeCard()

                    // Live Session Metrics Grid (Real Darwin Interface Counters + Uptime)
                    LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
                        MetricTile(
                            title: localization.isArabic ? "تنزيل الواجهة" : "Interface Down",
                            value: StatisticsManager.formattedRate(statsManager.currentDownloadRate),
                            icon: "arrow.down.circle.fill",
                            accent: NetBridgeTheme.accentCyan
                        )
                        MetricTile(
                            title: localization.isArabic ? "رفع الواجهة" : "Interface Up",
                            value: StatisticsManager.formattedRate(statsManager.currentUploadRate),
                            icon: "arrow.up.circle.fill",
                            accent: NetBridgeTheme.accentBlue
                        )
                        MetricTile(
                            title: localization.isArabic ? "مدة التشغيل" : "Session Uptime",
                            value: StatisticsManager.formattedUptime(since: monitor.startedAt),
                            icon: "clock.fill",
                            accent: NetBridgeTheme.onlineEmerald
                        )
                        MetricTile(
                            title: localization.isArabic ? "الانقطاعات" : "Interruptions",
                            value: "\(monitor.interruptionCount)",
                            icon: "exclamationmark.triangle.fill",
                            accent: NetBridgeTheme.warningAmber
                        )
                    }

                    // Personal Hotspot Status Note
                    VStack(alignment: .leading, spacing: 6) {
                        Text(localization.hotspotStatusTitle)
                            .font(.subheadline.weight(.semibold))
                        Text(
                            localization.isArabic
                                ? "لا يوفّر iOS حالة تشغيل نقطة الاتصال الشخصية للتطبيقات. فعّلها من الإعدادات ثم استخدم QR أو دليل الأجهزة."
                                : "iOS does not expose the live Personal Hotspot toggle state. Enable it in Settings, then share via QR or cross-device guides."
                        )
                        .font(.caption)
                        .foregroundStyle(.secondary)
                    }
                    .netBridgeCard()

                    // Recent Connection History
                    VStack(alignment: .leading, spacing: 10) {
                        Text(localization.isArabic ? "آخر أحداث الاتصال" : "Recent Connection History")
                            .font(.subheadline.weight(.semibold))

                        if historyRecords.isEmpty {
                            Text(
                                localization.isArabic
                                    ? "ستظهر انتقالات NWPathMonitor الفعلية هنا تلقائياً."
                                    : "Real NWPathMonitor transitions will appear here automatically."
                            )
                            .font(.caption)
                            .foregroundStyle(.secondary)
                        } else {
                            ForEach(historyRecords.prefix(4)) { record in
                                HStack {
                                    Circle()
                                        .fill(record.isReachable ? NetBridgeTheme.onlineEmerald : NetBridgeTheme.offlineRose)
                                        .frame(width: 8, height: 8)
                                    Text(record.summary)
                                        .font(.caption)
                                    Spacer()
                                    Text(record.timestamp, style: .time)
                                        .font(.caption2.monospacedDigit())
                                        .foregroundStyle(.secondary)
                                }
                            }
                        }
                    }
                    .netBridgeCard()
                }
                .padding(16)
            }
            .background(NetBridgeTheme.canvasBackground(for: colorScheme))
            .navigationTitle(localization.appTitle)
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

private struct MetricTile: View {
    let title: String
    let value: String
    let icon: String
    let accent: Color

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Image(systemName: icon)
                .font(.title3)
                .foregroundStyle(accent)
            Text(title)
                .font(.caption)
                .foregroundStyle(.secondary)
            Text(value)
                .font(.headline.monospacedDigit())
                .environment(\.layoutDirection, .leftToRight)
                .lineLimit(1)
                .minimumScaleFactor(0.75)
        }
        .netBridgeCard()
    }
}
