package com.netbridge.network

import android.content.Context
import android.os.Build
import com.netbridge.domain.model.ConnectedDevice
import com.netbridge.domain.model.DiscoverySource
import java.io.BufferedReader
import java.io.File
import java.io.FileReader
import java.net.InetAddress

/**
 * Discovers real connected hotspot clients strictly through permitted OS sources.
 * Never fabricates IP addresses, MAC addresses, hostnames, or bandwidth numbers.
 */
class DeviceDiscoveryService(private val context: Context) {

    data class DiscoveryResult(
        val devices: List<ConnectedDevice>,
        val limitationNote: String?
    )

    fun discoverConnectedClients(): DiscoveryResult {
        val arpFile = File(ARP_PATH)
        val canReadArp = runCatching { arpFile.exists() && arpFile.canRead() }.getOrDefault(false)

        if (!canReadArp) {
            val reason = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                "Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT}) blocks third-party access to /proc/net/arp via SELinux. Official TetheringEventCallback requires system permission TETHER_PRIVILEGED."
            } else {
                "Kernel ARP table is unreadable on this device firmware."
            }
            return DiscoveryResult(devices = emptyList(), limitationNote = reason)
        }

        val discovered = mutableListOf<ConnectedDevice>()
        val now = System.currentTimeMillis()

        runCatching {
            BufferedReader(FileReader(arpFile)).useLines { lines ->
                lines.drop(1).forEach { line ->
                    val parsed = parseArpLine(line, now)
                    if (parsed != null) {
                        discovered += parsed
                    }
                }
            }
        }.onFailure { error ->
            return DiscoveryResult(
                devices = emptyList(),
                limitationNote = "Unable to read ARP table: ${error.message ?: "Permission denied"}"
            )
        }

        val note = if (discovered.isEmpty()) {
            "ARP table is readable, but no reachable hotspot clients are currently registered."
        } else {
            "Per-device byte usage and disconnect actions require root/OEM network privileges."
        }

        return DiscoveryResult(devices = discovered, limitationNote = note)
    }

    /**
     * Parses a standard Linux /proc/net/arp row:
     * IP address       HW type     Flags       HW address            Mask     Device
     */
    internal fun parseArpLine(line: String, nowEpochMs: Long): ConnectedDevice? {
        val parts = line.trim().split(Regex("\\s+"))
        if (parts.size < 6) return null

        val ip = parts[0]
        val flags = parts[2]
        val mac = parts[3]
        val iface = parts[5]

        // 0x2 = ATF_COM (completed ARP entry); ignore incomplete/stale 0x0 rows
        if (flags != "0x2") return null
        if (mac == "00:00:00:00:00:00") return null

        val lowerIface = iface.lowercase()
        val isHotspotIface = lowerIface.startsWith("ap") ||
            lowerIface.startsWith("softap") ||
            lowerIface.startsWith("swlan") ||
            lowerIface.startsWith("wlan") ||
            lowerIface.startsWith("rndis")
        if (!isHotspotIface) return null

        val resolvedName = runCatching {
            val host = InetAddress.getByName(ip).canonicalHostName
            if (host != ip && host.isNotBlank()) host else null
        }.getOrNull()

        return ConnectedDevice(
            id = "${mac.lowercase()}_$ip",
            ipAddress = ip,
            macAddress = mac.uppercase(),
            displayName = resolvedName,
            interfaceName = iface,
            isCurrentlyConnected = true,
            firstSeenEpochMs = nowEpochMs,
            lastSeenEpochMs = nowEpochMs,
            rxBytesMeasured = null,
            txBytesMeasured = null,
            discoverySource = DiscoverySource.PROC_NET_ARP
        )
    }

    private companion object {
        const val ARP_PATH = "/proc/net/arp"
    }
}
