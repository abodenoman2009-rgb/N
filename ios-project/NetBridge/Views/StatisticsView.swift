import Charts
import SwiftData
import SwiftUI

struct StatisticsView: View {
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.modelContext) private var modelContext
    @Query(sort: \ConnectionHistoryRecord.timestamp, order: .reverse)
    private var historyRecords: [ConnectionHistoryRecord]

    let monitor: NetworkMonitor
    let statsManager: StatisticsManager
    let localization: LocalizationManager

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    // Transparency Banner
                    VStack(alignment: .leading, spacing: 6) {
                        Text(localization.interfaceTrafficLabel)
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(NetBridgeTheme.accentCyan)
                        Text(localization.trafficDisclaimer)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                    .netBridgeCard()

                    // Session totals
                    HStack(spacing: 12) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(localization.isArabic ? "استقرار المسار" : "Path Stability")
                                .font(.caption).foregroundStyle(.secondary)
                            Text(String(format: "%.0f%%", StatisticsManager.stabilityPercent(from: monitor.history)))
                                .font(.title2.bold().monospacedDigit())
                        }
                        .netBridgeCard()

                        VStack(alignment: .leading, spacing: 4) {
                            Text(localization.isArabic ? "مجموع الجلسة" : "Session Rx / Tx")
                                .font(.caption).foregroundStyle(.secondary)
                            Text(StatisticsManager.formattedBytes(statsManager.sessionDownloadBytes &+ statsManager.sessionUploadBytes))
                                .font(.title2.bold().monospacedDigit())
                                .environment(\.layoutDirection, .leftToRight)
                        }
                        .netBridgeCard()
                    }

                    // Swift Charts: Interface throughput timeline
                    VStack(alignment: .leading, spacing: 10) {
                        Text(localization.isArabic ? "حركة الواجهة المباشرة (KB/s)" : "Interface Throughput (KB/s)")
                            .font(.subheadline.weight(.semibold))

                        if statsManager.samples.isEmpty {
                            Text(localization.isArabic ? "يبدأ القياس عند نشاط التطبيق." : "Sampling begins while NetBridge is active in the foreground.")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        } else {
                            Chart(statsManager.samples) { sample in
                                LineMark(
                                    x: .value("Time", sample.timestamp),
                                    y: .value("Download", sample.downloadBytesPerSec / 1024.0)
                                )
                                .foregroundStyle(NetBridgeTheme.accentCyan)

                                LineMark(
                                    x: .value("Time", sample.timestamp),
                                    y: .value("Upload", sample.uploadBytesPerSec / 1024.0)
                                )
                                .foregroundStyle(NetBridgeTheme.accentBlue)
                            }
                            .frame(height: 190)
                        }
                    }
                    .netBridgeCard()

                    // Swift Charts: Reachability history bars
                    VStack(alignment: .leading, spacing: 10) {
                        Text(localization.isArabic ? "استمرارية المسار (NWPathMonitor)" : "Reachability Timeline (NWPathMonitor)")
                            .font(.subheadline.weight(.semibold))

                        if monitor.history.isEmpty {
                            Text(localization.isArabic ? "بانتظار قراءات NWPathMonitor…" : "Waiting for NWPathMonitor snapshots…")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        } else {
                            Chart(monitor.history.suffix(30)) { snapshot in
                                BarMark(
                                    x: .value("Time", snapshot.timestamp),
                                    y: .value("Reachable", snapshot.isReachable ? 1 : 0.15)
                                )
                                .foregroundStyle(snapshot.isReachable ? NetBridgeTheme.onlineEmerald : NetBridgeTheme.offlineRose)
                            }
                            .chartYAxis(.hidden)
                            .frame(height: 110)
                        }
                    }
                    .netBridgeCard()

                    // Full Connection History List
                    VStack(alignment: .leading, spacing: 10) {
                        HStack {
                            Text(localization.isArabic ? "سجل الاتصال الكامل" : "Connection History")
                                .font(.subheadline.weight(.semibold))
                            Spacer()
                            if !historyRecords.isEmpty {
                                Button(localization.isArabic ? "مسح" : "Clear", role: .destructive) {
                                    ConnectionHistoryManager.clearAll(in: modelContext)
                                }
                                .font(.caption)
                            }
                        }

                        if historyRecords.isEmpty {
                            Text(localization.isArabic ? "لا توجد تغييرات مسجلة بعد." : "No path transitions recorded yet.")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        } else {
                            ForEach(historyRecords.prefix(25)) { item in
                                HStack {
                                    Image(systemName: item.isReachable ? "arrow.up.arrow.down.circle.fill" : "exclamationmark.circle.fill")
                                        .foregroundStyle(item.isReachable ? NetBridgeTheme.onlineEmerald : NetBridgeTheme.offlineRose)
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(item.summary).font(.caption.weight(.medium))
                                        Text(item.interfaceKind.localizedLabel(isArabic: localization.isArabic))
                                            .font(.caption2).foregroundStyle(.secondary)
                                    }
                                    Spacer()
                                    Text(item.timestamp, style: .time)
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
            .navigationTitle(localization.tabStats)
        }
    }
}
