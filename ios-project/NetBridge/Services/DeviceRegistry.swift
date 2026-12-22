import Foundation
import SwiftData

/// Persists user-managed device profiles in SwiftData.
/// Explicitly separate from OS Personal Hotspot client discovery (which iOS does not expose).
@MainActor
enum DeviceRegistry {
    @discardableResult
    static func addDevice(
        in context: ModelContext,
        label: String,
        category: DeviceCategory,
        notes: String = "",
        companionClientId: String? = nil
    ) -> RegisteredDevice? {
        let cleanLabel = label.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !cleanLabel.isEmpty else { return nil }
        let device = RegisteredDevice(
            label: cleanLabel,
            category: category,
            notes: notes.trimmingCharacters(in: .whitespacesAndNewlines),
            companionClientId: companionClientId
        )
        context.insert(device)
        try? context.save()
        return device
    }

    static func markVerified(_ device: RegisteredDevice, in context: ModelContext) {
        device.lastVerifiedAt = Date()
        try? context.save()
    }

    static func delete(_ device: RegisteredDevice, in context: ModelContext) {
        context.delete(device)
        try? context.save()
    }

    static func categoryCounts(for devices: [RegisteredDevice]) -> [DeviceCategory: Int] {
        Dictionary(grouping: devices, by: \.category).mapValues(\.count)
    }

    static func filtered(_ devices: [RegisteredDevice], query: String, category: DeviceCategory?) -> [RegisteredDevice] {
        let q = query.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        return devices.filter { device in
            let matchesCategory = category == nil || device.category == category
            let matchesQuery = q.isEmpty
                || device.label.lowercased().contains(q)
                || device.notes.lowercased().contains(q)
            return matchesCategory && matchesQuery
        }
    }
}
