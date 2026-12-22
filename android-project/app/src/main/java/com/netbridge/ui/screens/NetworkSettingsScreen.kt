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
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import com.netbridge.R
import com.netbridge.domain.model.AppLanguage
import com.netbridge.domain.model.AppThemeMode
import com.netbridge.domain.validation.NetworkConfigValidator
import com.netbridge.ui.MainUiState
import com.netbridge.ui.components.NetBridgeCard

@Composable
fun NetworkSettingsScreen(
    state: MainUiState,
    onSelectTheme: (AppThemeMode) -> Unit,
    onSelectLanguage: (AppLanguage) -> Unit,
    onSaveSsid: (String) -> Unit,
    onToggleAutoRecovery: (Boolean) -> Unit
) {
    var ssidDraft by remember(state.preferences.preferredSsid) {
        mutableStateOf(state.preferences.preferredSsid)
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text(
                text = stringResource(R.string.settings_title),
                style = MaterialTheme.typography.headlineSmall
            )
        }

        item {
            NetBridgeCard {
                Text(stringResource(R.string.label_ssid), style = MaterialTheme.typography.titleMedium)
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = ssidDraft,
                    onValueChange = { ssidDraft = it },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                    isError = state.ssidValidationError != null,
                    supportingText = {
                        when (state.ssidValidationError) {
                            NetworkConfigValidator.ValidationReason.SSID_EMPTY ->
                                Text(stringResource(R.string.err_ssid_empty))
                            NetworkConfigValidator.ValidationReason.SSID_TOO_LONG ->
                                Text(stringResource(R.string.err_ssid_too_long))
                            else -> Text("Max 32 UTF-8 bytes (IEEE 802.11)")
                        }
                    }
                )
                Spacer(modifier = Modifier.height(8.dp))
                Button(onClick = { onSaveSsid(ssidDraft) }) {
                    Text(stringResource(R.string.action_save))
                }
            }
        }

        item {
            NetBridgeCard {
                Text(stringResource(R.string.settings_appearance), style = MaterialTheme.typography.titleMedium)
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = state.preferences.themeMode == AppThemeMode.SYSTEM,
                        onClick = { onSelectTheme(AppThemeMode.SYSTEM) },
                        label = { Text(stringResource(R.string.settings_theme_system)) }
                    )
                    FilterChip(
                        selected = state.preferences.themeMode == AppThemeMode.LIGHT,
                        onClick = { onSelectTheme(AppThemeMode.LIGHT) },
                        label = { Text(stringResource(R.string.settings_theme_light)) }
                    )
                    FilterChip(
                        selected = state.preferences.themeMode == AppThemeMode.DARK,
                        onClick = { onSelectTheme(AppThemeMode.DARK) },
                        label = { Text(stringResource(R.string.settings_theme_dark)) }
                    )
                }

                Spacer(modifier = Modifier.height(14.dp))
                Text(stringResource(R.string.settings_language), style = MaterialTheme.typography.titleMedium)
                Spacer(modifier = Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = state.preferences.language == AppLanguage.EN,
                        onClick = { onSelectLanguage(AppLanguage.EN) },
                        label = { Text(stringResource(R.string.settings_lang_en)) }
                    )
                    FilterChip(
                        selected = state.preferences.language == AppLanguage.AR,
                        onClick = { onSelectLanguage(AppLanguage.AR) },
                        label = { Text(stringResource(R.string.settings_lang_ar)) }
                    )
                }

                Spacer(modifier = Modifier.height(14.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = stringResource(R.string.settings_auto_recovery),
                        style = MaterialTheme.typography.bodyMedium,
                        modifier = Modifier.weight(1f)
                    )
                    Switch(
                        checked = state.preferences.autoMonitorRecovery,
                        onCheckedChange = onToggleAutoRecovery
                    )
                }
            }
        }

        val caps = state.capabilities
        if (caps != null) {
            item {
                Text(
                    text = "${stringResource(R.string.settings_permissions_title)} · Android ${caps.androidRelease} (API ${caps.sdkInt})",
                    style = MaterialTheme.typography.titleMedium
                )
            }
            items(caps.items, key = { it.id }) { item ->
                NetBridgeCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = item.title,
                            style = MaterialTheme.typography.titleMedium,
                            modifier = Modifier.weight(1f)
                        )
                        Text(
                            text = if (item.supported) "Supported" else item.tier.name,
                            style = MaterialTheme.typography.bodySmall.copy(fontFamily = FontFamily.Monospace),
                            color = if (item.supported) MaterialTheme.colorScheme.primary
                            else MaterialTheme.colorScheme.error
                        )
                    }
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = item.detail,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    if (item.fallbackNote != null) {
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = item.fallbackNote,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }
    }
}
