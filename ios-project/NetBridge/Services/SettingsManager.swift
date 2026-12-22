import Foundation
import Observation

/// Persists user theme preference and opt-in credential saving flag locally.
@Observable
final class SettingsManager {
    private let themeKey = "netbridge_ios_theme"
    private let rememberCredsKey = "netbridge_ios_remember_creds"

    var themeOption: AppThemeOption {
        didSet { UserDefaults.standard.set(themeOption.rawValue, forKey: themeKey) }
    }

    var rememberCredentialsInKeychain: Bool {
        didSet {
            UserDefaults.standard.set(rememberCredentialsInKeychain, forKey: rememberCredsKey)
            if !rememberCredentialsInKeychain {
                QRCodeManager.clearSavedCredentials()
            }
        }
    }

    init() {
        let savedTheme = UserDefaults.standard.string(forKey: themeKey) ?? AppThemeOption.darkNavy.rawValue
        self.themeOption = AppThemeOption(rawValue: savedTheme) ?? .darkNavy
        self.rememberCredentialsInKeychain = UserDefaults.standard.bool(forKey: rememberCredsKey)
    }
}
