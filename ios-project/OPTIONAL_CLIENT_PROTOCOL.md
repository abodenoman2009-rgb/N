# Optional Companion Client Protocol (`v1.0`)

NetBridge's primary internet-sharing experience **does not require clients to install any app** — Android phones, iPhones, Windows PCs, and Macs join the iPhone's standard Apple Personal Hotspot directly.

For teams or families who later want an **optional** companion NetBridge Client app (Android or iOS), `Services/ClientCompanionProtocol.swift` defines a clean, consent-first design foundation:

## Transport & Discovery
- **Discovery:** Local Bonjour / mDNS service type `_netbridge-companion._tcp` (requires `NSLocalNetworkUsageDescription`, already declared in `Info.plist`).
- **Transport:** Mutual-verified TLS 1.3 or paired session token exchanged via QR code.

## Message Schemas
1. **Registration (`ClientRegistrationPayload`)**
   - Fields: `id`, `protocolVersion`, `displayName`, `platform`, `appVersion`, `registeredAt`, `consentAccepted`.
   - Host stores `companionClientId` on `RegisteredDevice` in SwiftData **only** after explicit consent on both devices.
2. **Heartbeat (`ClientStatusHeartbeat`)**
   - Fields: `clientId`, `timestamp`, `isOnline`, `selfReportedRxBytes`, `selfReportedTxBytes`.
   - Always displayed as **self-reported client telemetry**, never confused with operating-system Personal Hotspot client discovery.
3. **Host Acknowledgment (`HostAcknowledgment`)**
   - Fields: `accepted`, `sessionTokenHint`, `message`.

## Policy & Honesty Rule
- Do not present voluntary companion registrations as a complete list of every device connected to Apple's Personal Hotspot.
- Clients connecting solely via Wi-Fi without the companion app remain invisible to third-party iOS apps by design.
