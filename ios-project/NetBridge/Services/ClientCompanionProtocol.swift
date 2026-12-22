import Foundation

/// Optional Companion Client Architecture Protocol (Design Foundation Only).
///
/// Allows a future companion NetBridge Client app on Android or iOS to voluntarily register
/// with the host device over HTTPS/TLS or local Bonjour peer-to-peer networking.
///
/// IMPORTANT: Companion client registration is STRICTLY separate from operating-system
/// Personal Hotspot client discovery (which iOS does not expose). Clients do NOT need
/// this app to connect to Personal Hotspot and access the internet.
enum ClientCompanionProtocol {
    static let protocolVersion = "1.0"
    static let bonjourServiceType = "_netbridge-companion._tcp"

    struct ClientRegistrationPayload: Codable, Identifiable, Equatable {
        let id: String
        let protocolVersion: String
        let displayName: String
        let platform: String // "android" | "ios" | "windows" | "mac"
        let appVersion: String
        let registeredAt: Date
        let consentAccepted: Bool
    }

    struct ClientStatusHeartbeat: Codable, Equatable {
        let clientId: String
        let timestamp: Date
        let isOnline: Bool
        /// Self-reported client-side Rx/Tx bytes (never presented as OS hotspot telemetry).
        let selfReportedRxBytes: UInt64
        let selfReportedTxBytes: UInt64
    }

    struct HostAcknowledgment: Codable, Equatable {
        let accepted: Bool
        let sessionTokenHint: String?
        let message: String
    }

    static func validateRegistration(_ payload: ClientRegistrationPayload) -> Bool {
        payload.consentAccepted
            && payload.protocolVersion == protocolVersion
            && !payload.id.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && !payload.displayName.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }
}
