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
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import com.netbridge.network.DeviceCompatibilitySummary
import com.netbridge.network.InternetSourceType
import com.netbridge.network.SourceStatus
import com.netbridge.ui.components.NetBridgeCard

@Composable
fun NetworkSourceScreen(
    sources: List<SourceStatus>,
    selectedSource: InternetSourceType,
    compatibility: DeviceCompatibilitySummary?,
    onSelectSource: (InternetSourceType) -> Unit,
    onRefresh: () -> Unit,
    onOpenSystemSettings: () -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = "Internet Sources",
                    style = MaterialTheme.typography.headlineSmall
                )
                OutlinedButton(onClick = onRefresh) {
                    Text("Refresh")
                }
            }
        }

        items(sources, key = { it.type.name }) { source ->
            val isSelected = source.type == selectedSource
            NetBridgeCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = if (source.type == InternetSourceType.MOBILE_DATA) {
                            "Source A: Mobile Data (4G/5G)"
                        } else {
                            "Source B: Existing Wi-Fi"
                        },
                        style = MaterialTheme.typography.titleMedium
                    )
                    Text(
                        text = if (isSelected) "Selected" else if (source.hasValidatedInternet) "Validated" else "Unavailable",
                        style = MaterialTheme.typography.bodySmall.copy(fontFamily = FontFamily.Monospace),
                        color = when {
                            isSelected -> MaterialTheme.colorScheme.primary
                            source.hasValidatedInternet -> MaterialTheme.colorScheme.secondary
                            else -> MaterialTheme.colorScheme.error
                        }
                    )
                }

                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Connected: ${if (source.isConnected) "Yes" else "No"} · Internet Verified: ${if (source.hasValidatedInternet) "Yes" else "No"}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )

                if (source.labelDetail != null) {
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = source.labelDetail,
                        style = MaterialTheme.typography.bodySmall.copy(fontFamily = FontFamily.Monospace)
                    )
                }

                if (source.signalInfo != null) {
                    Text(
                        text = source.signalInfo,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }

                if (source.limitationReason != null) {
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = source.limitationReason,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }

                Spacer(modifier = Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = { onSelectSource(source.type) },
                        enabled = !isSelected
                    ) {
                        Text(if (isSelected) "Active Source" else "Select Source")
                    }
                    if (source.type == InternetSourceType.MOBILE_DATA) {
                        OutlinedButton(onClick = onOpenSystemSettings) {
                            Text("System Hotspot")
                        }
                    }
                }
            }
        }

        if (compatibility != null) {
            item {
                NetBridgeCard {
                    Text(
                        text = "Pre-Flight Device Compatibility",
                        style = MaterialTheme.typography.titleMedium
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "${compatibility.manufacturer} ${compatibility.model} · Android ${compatibility.androidRelease} (API ${compatibility.sdkInt})",
                        style = MaterialTheme.typography.bodySmall.copy(fontFamily = FontFamily.Monospace)
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "LocalOnlyHotspot: ${if (compatibility.supportsLocalOnlyHotspot) "Supported" else "Unsupported"} · STA+AP Concurrency: ${if (compatibility.supportsStaApConcurrency) "Supported" else "Unsupported"}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    compatibility.recommendations.forEach { rec ->
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "• $rec",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }
    }
}
