import SwiftData
import SwiftUI

@main
struct NetBridgeApp: App {
    @State private var monitor = NetworkMonitor()
    @State private var sourceManager = InternetSourceManager()
    @State private var statsManager = StatisticsManager()
    @State private var settings = SettingsManager()
    @State private var localization = LocalizationManager()

    var body: some Scene {
        WindowGroup {
            ContentView(
                monitor: monitor,
                sourceManager: sourceManager,
                statsManager: statsManager,
                settings: settings,
                localization: localization
            )
            .preferredColorScheme(colorScheme)
            .environment(\.layoutDirection, localization.isArabic ? .rightToLeft : .leftToRight)
        }
        .modelContainer(for: [RegisteredDevice.self, ConnectionHistoryRecord.self])
    }

    private var colorScheme: ColorScheme? {
        switch settings.themeOption {
        case .darkNavy: return .dark
        case .light: return .light
        case .system: return nil
        }
    }
}

struct ContentView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.scenePhase) private var scenePhase

    let monitor: NetworkMonitor
    let sourceManager: InternetSourceManager
    let statsManager: StatisticsManager
    let settings: SettingsManager
    let localization: LocalizationManager

    var body: some View {
        TabView {
            DashboardView(
                monitor: monitor,
                sourceManager: sourceManager,
                statsManager: statsManager,
                settings: settings,
                localization: localization
            )
            .tabItem {
                Label(localization.tabDashboard, systemImage: "personalhotspot")
            }

            InternetSourcesView(
                monitor: monitor,
                sourceManager: sourceManager,
                settings: settings,
                localization: localization
            )
            .tabItem {
                Label(localization.tabSources, systemImage: "antenna.radiowaves.left.and.right")
            }

            DevicesView(
                settings: settings,
                localization: localization
            )
            .tabItem {
                Label(localization.tabDevices, systemImage: "iphone.and.arrow.forward")
            }

            StatisticsView(
                monitor: monitor,
                statsManager: statsManager,
                localization: localization
            )
            .tabItem {
                Label(localization.tabStats, systemImage: "chart.xyaxis.line")
            }

            SettingsView(
                settings: settings,
                localization: localization
            )
            .tabItem {
                Label(localization.tabSettings, systemImage: "gearshape")
            }
        }
        .tint(NetBridgeTheme.accentCyan)
        .onAppear {
            monitor.onTransition = { snapshot, eventKind in
                Task { @MainActor in
                    ConnectionHistoryManager.recordTransition(
                        in: modelContext,
                        snapshot: snapshot,
                        eventKind: eventKind
                    )
                }
            }
            monitor.start()
            statsManager.startSampling()
            sourceManager.refreshCurrentWiFiSSID()
        }
        .onChange(of: scenePhase) { _, newPhase in
            switch newPhase {
            case .active:
                statsManager.startSampling()
                sourceManager.refreshCurrentWiFiSSID()
            case .background:
                statsManager.stopSampling()
            default:
                break
            }
        }
    }
}
