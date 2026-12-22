package com.netbridge.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import com.netbridge.network.SpeedMonitor
import com.netbridge.ui.MainUiState
import com.netbridge.ui.components.MetricCell
import com.netbridge.ui.components.NetBridgeCard
import com.netbridge.ui.components.ThroughputLineChart
import com.netbridge.ui.components.formatUptime

@Composable
fun StatisticsScreen(state: MainUiState) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text(
                text = "Network Analytics",
                style = MaterialTheme.typography.headlineSmall
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Device-wide TrafficStats measurements are strictly separated from per-client traffic. Per-client usage is displayed only when legitimately measurable.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                MetricCell(
                    label = "Device Download",
                    value = SpeedMonitor.formatBytes(state.traffic?.sessionDownloadedBytes),
                    modifier = Modifier.weight(1f)
                )
                MetricCell(
                    label = "Device Upload",
                    value = SpeedMonitor.formatBytes(state.traffic?.sessionUploadedBytes),
                    modifier = Modifier.weight(1f)
                )
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                MetricCell(
                    label = "Hotspot Uptime",
                    value = formatUptime(state.uptimeSeconds),
                    modifier = Modifier.weight(1f)
                )
                MetricCell(
                    label = "Per-Client Traffic",
                    value = "N/A",
                    sublabel = "Requires eBPF/root",
                    modifier = Modifier.weight(1f)
                )
            }
        }

        item {
            ThroughputLineChart(
                samples = state.throughputHistory,
                downloadLabel = "Download",
                uploadLabel = "Upload"
            )
        }

        if (state.recentSessions.isNotEmpty()) {
            item {
                Text(
                    text = "Recorded Session History (Room)",
                    style = MaterialTheme.typography.titleMedium
                )
            }
            items(state.recentSessions, key = { it.id }) { session ->
                NetBridgeCard {
                    Text(
                        text = session.ssid,
                        style = MaterialTheme.typography.titleMedium.copy(fontFamily = FontFamily.Monospace)
                    )
                    Text(
                        text = "${SpeedMonitor.formatBytes(session.totalDownloadedBytes)} down · ${SpeedMonitor.formatBytes(session.totalUploadedBytes)} up · ${session.peakClientCount} peak",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        } else {
            item {
                NetBridgeCard {
                    Text(
                        text = "No Completed Sessions Yet",
                        style = MaterialTheme.typography.titleMedium
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Real hotspot sessions and TrafficStats totals will appear here automatically after running on a physical Android device.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}
