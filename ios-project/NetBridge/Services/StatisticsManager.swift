import Darwin
import Foundation
import Observation

/// Tracks app uptime, NWPathMonitor stability, and session-scoped Darwin interface byte deltas.
/// IMPORTANT: iOS does NOT expose per-client Personal Hotspot byte counters to App Store apps.
/// Interface counters (`en0` Wi-Fi / `pdp_ip0` Cellular) reflect device-wide traffic during the foreground
/// session only and are always labeled distinctly from hidden Personal Hotspot client usage.
@Observable
final class StatisticsManager {
    private(set) var samples: [TrafficSample] = []
    private(set) var sessionDownloadBytes: UInt64 = 0
    private(set) var sessionUploadBytes: UInt64 = 0
    private(set) var currentDownloadRate: Double = 0
    private(set) var currentUploadRate: Double = 0

    private var timer: Timer?
    private var previousSample: (timestamp: Date, rx: UInt64, tx: UInt64)?

    func startSampling(interval: TimeInterval = 2.0) {
        stopSampling()
        let initial = readInterfaceCounters()
        previousSample = (Date(), initial.rx, initial.tx)

        timer = Timer.scheduledTimer(withTimeInterval: interval, repeats: true) { [weak self] _ in
            self?.captureSample()
        }
    }

    func stopSampling() {
        timer?.invalidate()
        timer = nil
        previousSample = nil
    }

    func captureSample() {
        let now = Date()
        let current = readInterfaceCounters()
        guard let prev = previousSample else {
            previousSample = (now, current.rx, current.tx)
            return
        }

        let elapsed = max(0.5, now.timeIntervalSince(prev.timestamp))
        // Guard against counter resets (e.g. radio sleep or wrap-around).
        let deltaRx = current.rx >= prev.rx ? current.rx - prev.rx : 0
        let deltaTx = current.tx >= prev.tx ? current.tx - prev.tx : 0

        sessionDownloadBytes &+= deltaRx
        sessionUploadBytes &+= deltaTx
        currentDownloadRate = Double(deltaRx) / elapsed
        currentUploadRate = Double(deltaTx) / elapsed

        let sample = TrafficSample(
            timestamp: now,
            downloadBytesPerSec: currentDownloadRate,
            uploadBytesPerSec: currentUploadRate,
            totalDownloadBytes: sessionDownloadBytes,
            totalUploadBytes: sessionUploadBytes,
            scope: .deviceInterfaceTotals
        )
        samples.append(sample)
        if samples.count > 60 {
            samples.removeFirst(samples.count - 60)
        }
        previousSample = (now, current.rx, current.tx)
    }

    func resetSession() {
        samples.removeAll()
        sessionDownloadBytes = 0
        sessionUploadBytes = 0
        currentDownloadRate = 0
        currentUploadRate = 0
        let initial = readInterfaceCounters()
        previousSample = (Date(), initial.rx, initial.tx)
    }

    /// Reads standard public Darwin `getifaddrs` counters for Wi-Fi (`en0`) and Cellular (`pdp_ip0`).
    /// Never uses private frameworks or undocumented APIs.
    private func readInterfaceCounters() -> (rx: UInt64, tx: UInt64) {
        var ifaddr: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&ifaddr) == 0, let first = ifaddr else {
            return (0, 0)
        }
        defer { freeifaddrs(ifaddr) }

        var totalRx: UInt64 = 0
        var totalTx: UInt64 = 0
        var ptr: UnsafeMutablePointer<ifaddrs>? = first

        while let current = ptr {
            let name = String(cString: current.pointee.ifa_name)
            if name.hasPrefix("en") || name.hasPrefix("pdp_ip") {
                if let addr = current.pointee.ifa_addr, addr.pointee.sa_family == UInt8(AF_LINK),
                   let data = current.pointee.ifa_data?.assumingMemoryBound(to: if_data.self) {
                    totalRx &+= UInt64(data.pointee.ifi_ibytes)
                    totalTx &+= UInt64(data.pointee.ifi_obytes)
                }
            }
            ptr = current.pointee.ifa_next
        }
        return (totalRx, totalTx)
    }

    static func stabilityPercent(from snapshots: [NetworkPathSnapshot]) -> Double {
        guard !snapshots.isEmpty else { return 0 }
        let reachableCount = snapshots.filter(\.isReachable).count
        return (Double(reachableCount) / Double(snapshots.count)) * 100.0
    }

    static func formattedUptime(since startDate: Date?, now: Date = Date()) -> String {
        guard let startDate else { return "00:00:00" }
        let elapsed = max(0, Int(now.timeIntervalSince(startDate)))
        let h = elapsed / 3600
        let m = (elapsed % 3600) / 60
        let s = elapsed % 60
        return String(format: "%02d:%02d:%02d", h, m, s)
    }

    static func formattedRate(_ bytesPerSec: Double) -> String {
        if bytesPerSec < 1024 {
            return String(format: "%.0f B/s", bytesPerSec)
        } else if bytesPerSec < 1024 * 1024 {
            return String(format: "%.1f KB/s", bytesPerSec / 1024)
        } else {
            return String(format: "%.2f MB/s", bytesPerSec / (1024 * 1024))
        }
    }

    static func formattedBytes(_ bytes: UInt64) -> String {
        let formatter = ByteCountFormatter()
        formatter.countStyle = .binary
        return formatter.string(fromByteCount: Int64(min(bytes, UInt64(Int64.max))))
    }

    deinit {
        stopSampling()
    }
}
