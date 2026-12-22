import Foundation
import Network
import Observation

/// Monitors real network path availability, interface type, and interruptions using Apple's Network.framework.
/// Never claims access to private Personal Hotspot client lists or system hotspot control APIs.
@Observable
final class NetworkMonitor {
    private let monitor = NWPathMonitor()
    private let queue = DispatchQueue(label: "com.netbridge.nwpathmonitor")

    private(set) var currentSnapshot = NetworkPathSnapshot(
        timestamp: Date(),
        isReachable: false,
        interfaceKind: .none,
        isExpensive: false,
        isConstrained: false,
        note: "Monitoring not started"
    )
    private(set) var history: [NetworkPathSnapshot] = []
    private(set) var startedAt: Date?
    private(set) var lastDisconnectedAt: Date?
    private(set) var interruptionCount: Int = 0
    private(set) var isRunning: Bool = false

    /// Optional hook triggered on meaningful transitions so ConnectionHistoryManager persists to SwiftData.
    var onTransition: ((NetworkPathSnapshot, String) -> Void)?

    func start() {
        guard !isRunning else { return }
        isRunning = true
        startedAt = Date()

        monitor.pathUpdateHandler = { [weak self] path in
            let kind: PathInterfaceKind
            if path.usesInterfaceType(.cellular) {
                kind = .cellular
            } else if path.usesInterfaceType(.wifi) {
                kind = .wifi
            } else if path.usesInterfaceType(.wiredEthernet) {
                kind = .wiredEthernet
            } else if path.status == .satisfied {
                kind = .other
            } else {
                kind = .none
            }

            let reachable = path.status == .satisfied
            let note = reachable
                ? "Path satisfied (\(kind.rawValue))"
                : "Internet path unavailable"

            let snapshot = NetworkPathSnapshot(
                timestamp: Date(),
                isReachable: reachable,
                interfaceKind: kind,
                isExpensive: path.isExpensive,
                isConstrained: path.isConstrained,
                note: note
            )

            DispatchQueue.main.async {
                guard let self else { return }
                let previous = self.currentSnapshot
                self.currentSnapshot = snapshot
                self.history.append(snapshot)
                if self.history.count > 180 {
                    self.history.removeFirst(self.history.count - 180)
                }

                let eventKind: String?
                if !self.history.isEmpty && previous.isReachable && !reachable {
                    self.interruptionCount += 1
                    self.lastDisconnectedAt = snapshot.timestamp
                    eventKind = "interruption"
                } else if !previous.isReachable && reachable {
                    eventKind = "connected"
                } else if previous.interfaceKind != kind {
                    eventKind = "handoff"
                } else {
                    eventKind = nil
                }

                if let eventKind {
                    self.onTransition?(snapshot, eventKind)
                }
            }
        }
        monitor.start(queue: queue)
    }

    func stop() {
        guard isRunning else { return }
        monitor.cancel()
        isRunning = false
    }

    deinit {
        stop()
    }
}
