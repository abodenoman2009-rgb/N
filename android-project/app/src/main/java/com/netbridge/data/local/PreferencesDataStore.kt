package com.netbridge.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.netbridge.domain.model.AppLanguage
import com.netbridge.domain.model.AppThemeMode
import com.netbridge.domain.model.HotspotMode
import com.netbridge.domain.model.UserPreferences
import com.netbridge.domain.repository.PreferencesRepository
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.netBridgeDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "netbridge_preferences"
)

class PreferencesDataStore(
    private val context: Context
) : PreferencesRepository {

    private object Keys {
        val THEME_MODE = stringPreferencesKey("theme_mode")
        val LANGUAGE = stringPreferencesKey("language")
        val HOTSPOT_MODE = stringPreferencesKey("hotspot_mode")
        val PREFERRED_SSID = stringPreferencesKey("preferred_ssid")
        val AUTO_RECOVERY = booleanPreferencesKey("auto_monitor_recovery")
    }

    override val preferences: Flow<UserPreferences> = context.netBridgeDataStore.data.map { prefs ->
        UserPreferences(
            themeMode = runCatching {
                AppThemeMode.valueOf(prefs[Keys.THEME_MODE] ?: AppThemeMode.SYSTEM.name)
            }.getOrDefault(AppThemeMode.SYSTEM),
            language = runCatching {
                AppLanguage.valueOf(prefs[Keys.LANGUAGE] ?: AppLanguage.EN.name)
            }.getOrDefault(AppLanguage.EN),
            hotspotMode = runCatching {
                HotspotMode.valueOf(prefs[Keys.HOTSPOT_MODE] ?: HotspotMode.LOCAL_ONLY_HOTSPOT.name)
            }.getOrDefault(HotspotMode.LOCAL_ONLY_HOTSPOT),
            preferredSsid = prefs[Keys.PREFERRED_SSID] ?: "NetBridge",
            autoMonitorRecovery = prefs[Keys.AUTO_RECOVERY] ?: true
        )
    }

    override suspend fun setThemeMode(mode: AppThemeMode) {
        context.netBridgeDataStore.edit { it[Keys.THEME_MODE] = mode.name }
    }

    override suspend fun setLanguage(language: AppLanguage) {
        context.netBridgeDataStore.edit { it[Keys.LANGUAGE] = language.name }
    }

    override suspend fun setHotspotMode(mode: HotspotMode) {
        context.netBridgeDataStore.edit { it[Keys.HOTSPOT_MODE] = mode.name }
    }

    override suspend fun setPreferredSsid(ssid: String) {
        context.netBridgeDataStore.edit { it[Keys.PREFERRED_SSID] = ssid.trim() }
    }

    override suspend fun setAutoMonitorRecovery(enabled: Boolean) {
        context.netBridgeDataStore.edit { it[Keys.AUTO_RECOVERY] = enabled }
    }
}
