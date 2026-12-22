package com.netbridge.ui.screens

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Visibility
import androidx.compose.material.icons.outlined.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.netbridge.R
import com.netbridge.domain.model.HotspotState
import com.netbridge.domain.model.NetworkError
import com.netbridge.domain.model.UpstreamTransport
import com.netbridge.network.SpeedMonitor
import com.netbridge.ui.MainUiState
import com.netbridge.ui.components.MetricCell
import com.netbridge.ui.components.NetBridgeCard
import com.netbridge.ui.components.ThroughputLineChart
import com.netbridge.ui.components.formatUptime

@Composable
fun DashboardScreen(
    state: MainUiState,
    onStartHotspot: () -> Unit,
    onStopHotspot: () -> Unit,
    onOpenTetherSettings: () -> Unit,
    onRequestPermissions: () -> Unit
) {
    val context = LocalContext.current
    var showPassword by remember { mutableStateOf(false) }

    val statusText = when (state.hotspotState) {
        HotspotState.Idle -> stringResource(R.string.status_idle)
        HotspotState.Starting -> stringResource(R.string.status_starting)
        is HotspotState.Active -> stringResource(R.string.status_active_local)
        HotspotState.Stopping -> stringResource(R.string.status_stopping)
        is HotspotState.Error -> stringResource(R.string.status_error)
    }

    val upstreamLabel = when {
        state.upstream?.isRecovering == true -> stringResource(R.string.upstream_recovering)
        state.upstream?.isInternetValidated == true -> stringResource(R.string.upstream_validated)
        state.upstream?.transport == UpstreamTransport.CELLULAR -> stringResource(R.string.upstream_cellular)
        state.upstream?.transport == UpstreamTransport.WIFI -> stringResource(R.string.upstream_wifi)
        else -> stringResource(R.string.upstream_offline)
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            NetBridgeCard {
                Text(
                    text = statusText,
                    style = MaterialTheme.typography.headlineSmall,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "${stringResource(R.string.label_upstream_status)}: $upstreamLabel",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )

                val errorState = state.hotspotState as? HotspotState.Error
                if (errorState != null) {
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = mapErrorText(errorState.error),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.error
                    )
                }

                Spacer(modifier = Modifier.height(16.dp))

                if (state.missingPermissions.isNotEmpty()) {
                    Button(
                        onClick = onRequestPermissions,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(stringResource(R.string.action_grant_permissions))
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                }

                val isActive = state.hotspotState is HotspotState.Active
                Button(
                    onClick = { if (isActive) onStopHotspot() else onStartHotspot() },
                    modifier = Modifier.fillMaxWidth(),
                    enabled = state.hotspotState !is HotspotState.Starting &&
                        state.hotspotState !is HotspotState.Stopping
                ) {
                    Text(
                        if (isActive) stringResource(R.string.action_stop_hotspot)
                        else stringResource(R.string.action_start_hotspot)
                    )
                }

                Spacer(modifier = Modifier.height(8.dp))
                OutlinedButton(
                    onClick = onOpenTetherSettings,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(stringResource(R.string.action_open_tether_settings))
                }

                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = stringResource(R.string.label_wifi_only_note),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        val activeHotspot = state.hotspotState as? HotspotState.Active
        if (activeHotspot != null) {
            item {
                NetBridgeCard {
                    Text(
                        text = stringResource(R.string.label_ssid),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = activeHotspot.ssid,
                            style = MaterialTheme.typography.titleMedium.copy(
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.SemiBold
                            )
                        )
                        IconButton(onClick = { copyText(context, "SSID", activeHotspot.ssid) }) {
                            Icon(Icons.Outlined.ContentCopy, contentDescription = stringResource(R.string.action_copy))
                        }
                    }

                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = stringResource(R.string.label_password),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    val pass = activeHotspot.passphrase
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = when {
                                pass.isNullOrEmpty() -> stringResource(R.string.label_not_available)
                                showPassword -> pass
                                else -> "•".repeat(pass.length.coerceAtLeast(8))
                            },
                            style = MaterialTheme.typography.titleMedium.copy(fontFamily = FontFamily.Monospace)
                        )
                        Row {
                            if (!pass.isNullOrEmpty()) {
                                IconButton(onClick = { showPassword = !showPassword }) {
                                    Icon(
                                        imageVector = if (showPassword) Icons.Outlined.VisibilityOff else Icons.Outlined.Visibility,
                                        contentDescription = stringResource(
                                            if (showPassword) R.string.action_hide_password else R.string.action_show_password
                                        )
                                    )
                                }
                                IconButton(onClick = { copyText(context, "Password", pass) }) {
                                    Icon(Icons.Outlined.ContentCopy, contentDescription = stringResource(R.string.action_copy))
                                }
                            }
                        }
                    }
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                MetricCell(
                    label = stringResource(R.string.label_download_speed),
                    value = SpeedMonitor.formatRate(state.traffic?.downloadBytesPerSec),
                    modifier = Modifier.weight(1f)
                )
                MetricCell(
                    label = stringResource(R.string.label_upload_speed),
                    value = SpeedMonitor.formatRate(state.traffic?.uploadBytesPerSec),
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
                    label = stringResource(R.string.label_total_downloaded),
                    value = SpeedMonitor.formatBytes(state.traffic?.sessionDownloadedBytes),
                    modifier = Modifier.weight(1f)
                )
                MetricCell(
                    label = stringResource(R.string.label_total_uploaded),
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
                    label = stringResource(R.string.label_connected_devices),
                    value = state.liveDevices.size.toString(),
                    modifier = Modifier.weight(1f)
                )
                MetricCell(
                    label = stringResource(R.string.label_uptime),
                    value = formatUptime(state.uptimeSeconds),
                    modifier = Modifier.weight(1f)
                )
            }
        }

        item {
            ThroughputLineChart(
                samples = state.throughputHistory,
                downloadLabel = stringResource(R.string.label_download_speed),
                uploadLabel = stringResource(R.string.label_upload_speed)
            )
        }

        if (state.recentSessions.isNotEmpty()) {
            item {
                Text(
                    text = stringResource(R.string.devices_history_title),
                    style = MaterialTheme.typography.titleMedium,
                    modifier = Modifier.padding(top = 4.dp)
                )
            }
            items(state.recentSessions.take(5), key = { it.id }) { session ->
                NetBridgeCard {
                    Text(
                        text = session.ssid,
                        style = MaterialTheme.typography.titleMedium.copy(fontFamily = FontFamily.Monospace)
                    )
                    Text(
                        text = "${SpeedMonitor.formatBytes(session.totalDownloadedBytes)} down · ${SpeedMonitor.formatBytes(session.totalUploadedBytes)} up · ${session.peakClientCount} peak clients",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}

private fun copyText(context: Context, label: String, text: String) {
    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    clipboard.setPrimaryClip(ClipData.newPlainText(label, text))
}

@Composable
private fun mapErrorText(error: NetworkError): String {
    return when (error) {
        NetworkError.ApiTooLow -> stringResource(R.string.err_api_too_low)
        NetworkError.PermissionDenied -> stringResource(R.string.err_location_required)
        NetworkError.LocationServicesDisabled -> stringResource(R.string.err_location_required)
        NetworkError.HardwareIncompatible -> "Wi-Fi hardware is not available on this device."
        NetworkError.BusyOrTetheredBySystem -> "Wi-Fi hotspot is currently busy or controlled by Android System Settings."
        NetworkError.PrivilegedPermissionRequired -> stringResource(R.string.err_tether_privileged)
        is NetworkError.PlatformFailure -> "${error.message} (code ${error.code})"
    }
}
