import XCTest
@testable import NetBridge

final class NetBridgeTests: XCTestCase {
    func testSSIDValidationEnforcesUTF8ByteLimit() {
        XCTAssertTrue(QRCodeManager.validateSSID("NetBridge-iPhone"))
        XCTAssertFalse(QRCodeManager.validateSSID(""))
        XCTAssertFalse(QRCodeManager.validateSSID(String(repeating: "A", count: 33)))
        // Arabic characters consume 2 bytes each in UTF-8: 16 chars = 32 bytes (valid), 17 = 34 bytes (invalid).
        XCTAssertTrue(QRCodeManager.validateSSID(String(repeating: "ن", count: 16)))
        XCTAssertFalse(QRCodeManager.validateSSID(String(repeating: "ن", count: 17)))
    }

    func testWPA2PassphraseValidation() {
        XCTAssertTrue(QRCodeManager.validateWPA2Passphrase("Strong#2026"))
        XCTAssertFalse(QRCodeManager.validateWPA2Passphrase("short"))
        XCTAssertFalse(QRCodeManager.validateWPA2Passphrase("مرحبا1234"))
    }

    func testWiFiQRPayloadEscaping() {
        let wpa2 = QRCodeManager.buildPayload(ssid: "Net;Bridge:1", passphrase: "Pass\\word,2", security: .wpa2)
        XCTAssertEqual(wpa2, "WIFI:T:WPA;S:Net\\;Bridge\\:1;P:Pass\\\\word\\,2;;")

        let open = QRCodeManager.buildPayload(ssid: "Guest", passphrase: "", security: .open)
        XCTAssertEqual(open, "WIFI:T:nopass;S:Guest;;")
    }

    func testSecurePasswordGeneratorCreatesValidPassphrases() {
        let p1 = QRCodeManager.generateSecurePassword(length: 16)
        let p2 = QRCodeManager.generateSecurePassword(length: 16)
        XCTAssertEqual(p1.count, 16)
        XCTAssertTrue(QRCodeManager.validateWPA2Passphrase(p1))
        XCTAssertNotEqual(p1, p2)
    }

    func testStabilityCalculation() {
        let snapshots = [
            NetworkPathSnapshot(timestamp: Date(), isReachable: true, interfaceKind: .cellular, isExpensive: true, isConstrained: false, note: nil),
            NetworkPathSnapshot(timestamp: Date(), isReachable: true, interfaceKind: .cellular, isExpensive: true, isConstrained: false, note: nil),
            NetworkPathSnapshot(timestamp: Date(), isReachable: false, interfaceKind: .none, isExpensive: false, isConstrained: false, note: nil),
            NetworkPathSnapshot(timestamp: Date(), isReachable: true, interfaceKind: .wifi, isExpensive: false, isConstrained: false, note: nil),
        ]
        XCTAssertEqual(StatisticsManager.stabilityPercent(from: snapshots), 75.0, accuracy: 0.01)
    }

    func testCrossDeviceGuidesExistForAllCategories() {
        for category in DeviceCategory.allCases {
            XCTAssertFalse(PersonalHotspotGuide.connectionGuide(for: category, isArabic: false).isEmpty)
            XCTAssertFalse(PersonalHotspotGuide.connectionGuide(for: category, isArabic: true).isEmpty)
        }
    }

    func testCompanionClientProtocolValidation() {
        let valid = ClientCompanionProtocol.ClientRegistrationPayload(
            id: "dev-123",
            protocolVersion: ClientCompanionProtocol.protocolVersion,
            displayName: "Work Android",
            platform: "android",
            appVersion: "1.0.0",
            registeredAt: Date(),
            consentAccepted: true
        )
        let rejected = ClientCompanionProtocol.ClientRegistrationPayload(
            id: "dev-124",
            protocolVersion: ClientCompanionProtocol.protocolVersion,
            displayName: "No Consent",
            platform: "ios",
            appVersion: "1.0.0",
            registeredAt: Date(),
            consentAccepted: false
        )
        XCTAssertTrue(ClientCompanionProtocol.validateRegistration(valid))
        XCTAssertFalse(ClientCompanionProtocol.validateRegistration(rejected))
    }

    func testFormattedRateAndUptime() {
        XCTAssertEqual(StatisticsManager.formattedRate(512), "512 B/s")
        XCTAssertEqual(StatisticsManager.formattedRate(2048), "2.0 KB/s")
        let start = Date(timeIntervalSince1970: 0)
        let now = Date(timeIntervalSince1970: 3665)
        XCTAssertEqual(StatisticsManager.formattedUptime(since: start, now: now), "01:01:05")
    }
}
