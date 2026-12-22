import Foundation
import SwiftData

/// Records real NWPathMonitor state transitions in SwiftData and prunes stale history entries.
@MainActor
enum ConnectionHistoryManager {
    static let maxRetainedRecords = 250

    static func recordTransition(
        in context: ModelContext,
        snapshot: NetworkPathSnapshot,
        eventKind: String
    ) {
        let summary: String
        switch eventKind {
        case "interruption":
            summary = "Connection interrupted"
        case "connected":
            summary = "Connected via \(snapshot.interfaceKind.rawValue)"
        case "handoff":
            summary = "Switched path to \(snapshot.interfaceKind.rawValue)"
        default:
            summary = snapshot.note ?? "Network updated"
        }

        let record = ConnectionHistoryRecord(
            timestamp: snapshot.timestamp,
            interfaceKind: snapshot.interfaceKind,
            isReachable: snapshot.isReachable,
            eventKind: eventKind,
            summary: summary
        )
        context.insert(record)
        try? context.save()
        pruneIfNeeded(in: context)
    }

    static func pruneIfNeeded(in context: ModelContext) {
        let descriptor = FetchDescriptor<ConnectionHistoryRecord>(
            sortBy: [SortDescriptor(\.timestamp, order: .reverse)]
        )
        guard let all = try? context.fetch(descriptor), all.count > maxRetainedRecords else { return }
        for stale in all.dropFirst(maxRetainedRecords) {
            context.delete(stale)
        }
        try? context.save()
    }

    static func clearAll(in context: ModelContext) {
        let descriptor = FetchDescriptor<ConnectionHistoryRecord>()
        guard let all = try? context.fetch(descriptor) else { return }
        for item in all {
            context.delete(item)
        }
        try? context.save()
    }
}
