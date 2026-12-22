package com.netbridge.domain.repository

import com.netbridge.domain.model.AppLanguage
import com.netbridge.domain.model.AppThemeMode
import com.netbridge.domain.model.ConnectedDevice
import com.netbridge.domain.model.HotspotMode
import com.netbridge.domain.model.HotspotState
import com.netbridge.domain.model.SessionSummary
import com.netbridge.domain.model.TrafficSnapshot
import com.netbridge.domain.model.UserPreferences
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.StateFlow

interface HotspotRepository {
    val state: StateFlow<HotspotState>
    suspend fun startLocalHotspot()
    fun stopHotspot()
    fun openSystemTetherSettings(): Boolean
}

interface DeviceRepository {
    val liveDevices: StateFlow<List<ConnectedDevice>>
    val discoveryNote: StateFlow<String?>
    val deviceHistory: Flow<List<ConnectedDevice>>
    suspend fun refreshDevices()
    suspend fun recordLiveDevices(devices: List<ConnectedDevice>)
}

interface StatisticsRepository {
    val liveTraffic: StateFlow<TrafficSnapshot>
    val recentSessions: Flow<List<SessionSummary>>
    val throughputHistory: StateFlow<List<TrafficSnapshot>>
    suspend fun startSession(ssid: String, mode: HotspotMode): Long
    suspend fun updateSession(sessionId: Long, downloaded: Long, uploaded: Long, peakClients: Int)
    suspend fun endSession(sessionId: Long, downloaded: Long, uploaded: Long, peakClients: Int)
    fun resetSessionCounters()
}

interface PreferencesRepository {
    val preferences: Flow<UserPreferences>
    suspend fun setThemeMode(mode: AppThemeMode)
    suspend fun setLanguage(language: AppLanguage)
    suspend fun setHotspotMode(mode: HotspotMode)
    suspend fun setPreferredSsid(ssid: String)
    suspend fun setAutoMonitorRecovery(enabled: Boolean)
}
