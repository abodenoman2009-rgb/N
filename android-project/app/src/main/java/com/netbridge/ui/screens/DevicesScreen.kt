package com.netbridge.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import com.netbridge.R
import com.netbridge.domain.model.ConnectedDevice
import com.netbridge.network.SpeedMonitor
import com.netbridge.ui.MainUiState
import com.netbridge.ui.components.NetBridgeCard

@Composable
fun DevicesScreen(
    state: MainUiState,
    onRefresh: () -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "${stringResource(R.string.devices_title)} (${state.liveDevices.size})",
                    style = MaterialTheme.typography.headlineSmall
                )
                OutlinedButton(onClick = onRefresh) {
                    Text(stringResource(R.string.action_refresh))
                }
            }
        }

        if (state.liveDevices.isEmpty()) {
            item {
                NetBridgeCard {
                    Text(
                        text = stringResource(R.string.devices_empty_title),
                        style = MaterialTheme.typography.titleMedium
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = state.discoveryNote ?: stringResource(R.string.devices_empty_body),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = stringResource(R.string.devices_access_control_note),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        } else {
            items(state.liveDevices, key = { it.id }) { device ->
                DeviceRowCard(device = device)
            }
        }

        if (state.deviceHistory.isNotEmpty()) {
            item {
                Text(
                    text = stringResource(R.string.devices_history_title),
                    style = MaterialTheme.typography.titleMedium
                )
            }
            items(state.deviceHistory, key = { "hist_${it.id}" }) { device ->
                DeviceRowCard(device = device)
            }
        }
    }
}

@Composable
private fun DeviceRowCard(device: ConnectedDevice) {
    NetBridgeCard {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = device.displayName ?: device.ipAddress,
                style = MaterialTheme.typography.titleMedium
            )
            Text(
                text = stringResource(
                    if (device.isCurrentlyConnected) R.string.device_status_active
                    else R.string.device_status_seen
                ),
                style = MaterialTheme.typography.bodySmall,
                color = if (device.isCurrentlyConnected) MaterialTheme.colorScheme.primary
                else MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        Spacer(modifier = Modifier.height(6.dp))
        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
                text = "${stringResource(R.string.device_ip)}: ${device.ipAddress}",
                style = MaterialTheme.typography.bodySmall.copy(fontFamily = FontFamily.Monospace)
            )
            Text(
                text = "${stringResource(R.string.device_mac)}: ${device.macAddress ?: stringResource(R.string.label_not_available)}",
                style = MaterialTheme.typography.bodySmall.copy(fontFamily = FontFamily.Monospace)
            )
            val usage = if (device.rxBytesMeasured != null || device.txBytesMeasured != null) {
                "${SpeedMonitor.formatBytes(device.rxBytesMeasured)} / ${SpeedMonitor.formatBytes(device.txBytesMeasured)}"
            } else {
                stringResource(R.string.label_not_measured)
            }
            Text(
                text = "${stringResource(R.string.device_usage)}: $usage",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}
