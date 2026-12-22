package com.netbridge.domain.validation

import java.nio.charset.StandardCharsets

/**
 * Validates Wi-Fi SSID and WPA2 passphrase strictly according to IEEE 802.11 rules.
 */
object NetworkConfigValidator {

    const val MIN_SSID_BYTES = 1
    const val MAX_SSID_BYTES = 32
    const val MIN_WPA2_LENGTH = 8
    const val MAX_WPA2_LENGTH = 63

    sealed interface ValidationResult {
        data object Valid : ValidationResult
        data class Invalid(val reason: ValidationReason) : ValidationResult
    }

    enum class ValidationReason {
        SSID_EMPTY,
        SSID_TOO_LONG,
        PASSPHRASE_TOO_SHORT,
        PASSPHRASE_TOO_LONG,
        PASSPHRASE_NON_ASCII
    }

    fun validateSsid(ssid: String): ValidationResult {
        val trimmed = ssid.trim()
        if (trimmed.isEmpty()) {
            return ValidationResult.Invalid(ValidationReason.SSID_EMPTY)
        }
        val byteCount = trimmed.toByteArray(StandardCharsets.UTF_8).size
        return if (byteCount > MAX_SSID_BYTES) {
            ValidationResult.Invalid(ValidationReason.SSID_TOO_LONG)
        } else {
            ValidationResult.Valid
        }
    }

    fun validateWpa2Passphrase(passphrase: String): ValidationResult {
        if (passphrase.length < MIN_WPA2_LENGTH) {
            return ValidationResult.Invalid(ValidationReason.PASSPHRASE_TOO_SHORT)
        }
        if (passphrase.length > MAX_WPA2_LENGTH) {
            return ValidationResult.Invalid(ValidationReason.PASSPHRASE_TOO_LONG)
        }
        val isPrintableAscii = passphrase.all { ch -> ch.code in 0x20..0x7E }
        return if (!isPrintableAscii) {
            ValidationResult.Invalid(ValidationReason.PASSPHRASE_NON_ASCII)
        } else {
            ValidationResult.Valid
        }
    }

    /**
     * Builds a standard Wi-Fi QR payload (`WIFI:T:WPA;S:...;P:...;;`) for easy client onboarding.
     */
    fun buildWifiQrPayload(ssid: String, passphrase: String?, isOpen: Boolean = false): String {
        val escapedSsid = escapeWifiField(ssid)
        if (isOpen || passphrase.isNullOrEmpty()) {
            return "WIFI:T:nopass;S:$escapedSsid;;"
        }
        val escapedPass = escapeWifiField(passphrase)
        return "WIFI:T:WPA;S:$escapedSsid;P:$escapedPass;;"
    }

    private fun escapeWifiField(value: String): String {
        return value
            .replace("\\", "\\\\")
            .replace(";", "\\;")
            .replace(",", "\\,")
            .replace(":", "\\:")
    }
}
