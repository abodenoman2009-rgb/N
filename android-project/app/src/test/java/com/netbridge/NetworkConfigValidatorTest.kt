package com.netbridge

import com.netbridge.domain.validation.NetworkConfigValidator
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class NetworkConfigValidatorTest {

    @Test
    fun `empty ssid is rejected`() {
        val result = NetworkConfigValidator.validateSsid("   ")
        assertEquals(
            NetworkConfigValidator.ValidationResult.Invalid(
                NetworkConfigValidator.ValidationReason.SSID_EMPTY
            ),
            result
        )
    }

    @Test
    fun `valid utf8 ssid up to 32 bytes is accepted`() {
        val result = NetworkConfigValidator.validateSsid("NetBridge-Host-2026")
        assertTrue(result is NetworkConfigValidator.ValidationResult.Valid)
    }

    @Test
    fun `ssid exceeding 32 utf8 bytes is rejected`() {
        val arabicLong = "شبكة_إنترنت_عالية_السرعة_للهاتف_المحمول"
        val result = NetworkConfigValidator.validateSsid(arabicLong)
        assertEquals(
            NetworkConfigValidator.ValidationResult.Invalid(
                NetworkConfigValidator.ValidationReason.SSID_TOO_LONG
            ),
            result
        )
    }

    @Test
    fun `wpa2 passphrase boundaries enforced`() {
        assertEquals(
            NetworkConfigValidator.ValidationResult.Invalid(
                NetworkConfigValidator.ValidationReason.PASSPHRASE_TOO_SHORT
            ),
            NetworkConfigValidator.validateWpa2Passphrase("short1")
        )
        assertTrue(
            NetworkConfigValidator.validateWpa2Passphrase("ValidPass123!") is NetworkConfigValidator.ValidationResult.Valid
        )
        assertEquals(
            NetworkConfigValidator.ValidationResult.Invalid(
                NetworkConfigValidator.ValidationReason.PASSPHRASE_TOO_LONG
            ),
            NetworkConfigValidator.validateWpa2Passphrase("a".repeat(64))
        )
    }

    @Test
    fun `wifi qr payload escapes special delimiters`() {
        val payload = NetworkConfigValidator.buildWifiQrPayload("Net;Bridge:1", "p@ss,word\\x")
        assertEquals("WIFI:T:WPA;S:Net\\;Bridge\\:1;P:p@ss\\,word\\\\x;;", payload)
    }
}
