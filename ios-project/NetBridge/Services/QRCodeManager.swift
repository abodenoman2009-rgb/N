import CoreImage.CIFilterBuiltins
import Foundation
import Security
import UIKit

/// Generates standards-compliant Wi-Fi QR codes from user-provided credentials only.
/// Never reads private Personal Hotspot passwords from iOS.
/// Supports strictly opt-in Keychain persistence using WhenUnlockedThisDeviceOnly protection.
enum QRCodeManager {
    private static let context = CIContext()
    private static let keychainService = "com.netbridge.ios.hotspot-qr"
    private static let keychainAccountSSID = "saved_hotspot_ssid"
    private static let keychainAccountPass = "saved_hotspot_pass"

    static func escapeWifiField(_ value: String) -> String {
        value
            .replacingOccurrences(of: "\\", with: "\\\\")
            .replacingOccurrences(of: ";", with: "\\;")
            .replacingOccurrences(of: ",", with: "\\,")
            .replacingOccurrences(of: ":", with: "\\:")
    }

    static func validateSSID(_ ssid: String) -> Bool {
        let trimmed = ssid.trimmingCharacters(in: .whitespacesAndNewlines)
        let bytes = trimmed.utf8.count
        return bytes >= 1 && bytes <= 32
    }

    static func ssidByteCount(_ ssid: String) -> Int {
        ssid.trimmingCharacters(in: .whitespacesAndNewlines).utf8.count
    }

    static func validateWPA2Passphrase(_ passphrase: String) -> Bool {
        guard passphrase.count >= 8 && passphrase.count <= 63 else { return false }
        return passphrase.unicodeScalars.allSatisfy { $0.value >= 0x20 && $0.value <= 0x7E }
    }

    static func buildPayload(ssid: String, passphrase: String, security: SecurityProtocol) -> String {
        let cleanSSID = escapeWifiField(ssid.trimmingCharacters(in: .whitespacesAndNewlines))
        if security == .open || passphrase.isEmpty {
            return "WIFI:T:nopass;S:\(cleanSSID);;"
        }
        let cleanPass = escapeWifiField(passphrase)
        return "WIFI:T:\(security.rawValue);S:\(cleanSSID);P:\(cleanPass);;"
    }

    static func makeQRCodeImage(payload: String, scale: CGFloat = 12) -> UIImage? {
        let filter = CIFilter.qrCodeGenerator()
        filter.message = Data(payload.utf8)
        filter.correctionLevel = "M"

        guard let outputImage = filter.outputImage else { return nil }
        let transformed = outputImage.transformed(by: CGAffineTransform(scaleX: scale, y: scale))
        guard let cgImage = context.createCGImage(transformed, from: transformed.extent) else {
            return nil
        }
        return UIImage(cgImage: cgImage)
    }

    /// Generates a cryptographically secure passphrase using SecRandomCopyBytes.
    static func generateSecurePassword(length: Int = 16) -> String {
        let clamped = max(12, min(63, length))
        let alphabet = Array("ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_=")
        var bytes = [UInt8](repeating: 0, count: clamped)
        let status = SecRandomCopyBytes(kSecRandomDefault, clamped, &bytes)
        guard status == errSecSuccess else {
            return UUID().uuidString.replacingOccurrences(of: "-", with: "").prefix(clamped).description
        }
        return String(bytes.map { alphabet[Int($0) % alphabet.count] })
    }

    // MARK: - Opt-In Keychain Storage

    @discardableResult
    static func saveOptionalCredentialsToKeychain(ssid: String, passphrase: String) -> Bool {
        let s1 = saveKeychainItem(account: keychainAccountSSID, value: ssid)
        let s2 = saveKeychainItem(account: keychainAccountPass, value: passphrase)
        return s1 && s2
    }

    static func loadOptionalCredentialsFromKeychain() -> (ssid: String, passphrase: String)? {
        guard let ssid = readKeychainItem(account: keychainAccountSSID),
              let pass = readKeychainItem(account: keychainAccountPass) else {
            return nil
        }
        return (ssid, pass)
    }

    static func clearSavedCredentials() {
        deleteKeychainItem(account: keychainAccountSSID)
        deleteKeychainItem(account: keychainAccountPass)
    }

    private static func saveKeychainItem(account: String, value: String) -> Bool {
        let data = Data(value.utf8)
        deleteKeychainItem(account: account)
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: account,
            kSecValueData as String: data,
            kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
        ]
        return SecItemAdd(query as CFDictionary, nil) == errSecSuccess
    }

    private static func readKeychainItem(account: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var result: AnyObject?
        guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess,
              let data = result as? Data else {
            return nil
        }
        return String(data: data, encoding: .utf8)
    }

    private static func deleteKeychainItem(account: String) {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: account,
        ]
        SecItemDelete(query as CFDictionary)
    }
}
