package com.netbridge.network

import com.netbridge.domain.validation.NetworkConfigValidator

/**
 * Produces standards-compliant Wi-Fi QR payloads (`WIFI:T:WPA;S:...;P:...;;`) ready to be
 * encoded by ZXing or platform QR renderers without exposing credentials in logs.
 */
object QRCodeGenerator {

    enum class QrSecurityType(val token: String) {
        WPA2("WPA"),
        WPA3("SAE"),
        OPEN("nopass")
    }

    data class QrShareSpec(
        val ssid: String,
        val securityType: QrSecurityType,
        val payload: String
    )

    fun buildShareSpec(
        ssid: String,
        passphrase: String?,
        securityType: QrSecurityType = QrSecurityType.WPA2
    ): QrShareSpec {
        val safeSsid = ssid.trim()
        val payload = when (securityType) {
            QrSecurityType.OPEN -> NetworkConfigValidator.buildWifiQrPayload(safeSsid, null, isOpen = true)
            QrSecurityType.WPA2 -> NetworkConfigValidator.buildWifiQrPayload(safeSsid, passphrase, isOpen = false)
            QrSecurityType.WPA3 -> {
                val base = NetworkConfigValidator.buildWifiQrPayload(safeSsid, passphrase, isOpen = false)
                base.replaceFirst("WIFI:T:WPA;", "WIFI:T:SAE;")
            }
        }
        return QrShareSpec(
            ssid = safeSsid,
            securityType = securityType,
            payload = payload
        )
    }
}
