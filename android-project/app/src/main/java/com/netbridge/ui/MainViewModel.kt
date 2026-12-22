package com.netbridge.ui

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.netbridge.di.AppContainer
import com.netbridge.domain.model.AppLanguage
import com.netbridge.domain.model.AppThemeMode
import com.netbridge.domain.model.CapabilityReport
import com.netbridge.domain.model.ConnectedDevice
import com.netbridge.domain.model.HotspotMode
import com.netbridge.domain.model.HotspotState
import com.netbridge.domain.model.SessionSummary
import com.netbridge.domain.model.TrafficSnapshot
import com.netbridge.domain.model.UpstreamConnectionState
import com.netbridge.domain.model.UserPreferences
import com.netbridge.domain.validation.NetworkConfigValidator
import com.netbridge.network.DeviceCompatibilitySummary
import com.netbridge.network.InternetSourceType
import com.netbridge.network.SourceStatus
import com.netbridge.service.HotspotForegroundService
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class MainUiState(
    val hotspotState: HotspotState = HotspotState.Idle,
    val traffic: TrafficSnapshot? = null,
    val throughputHistory: List<TrafficSnapshot> = emptyList(),
    val upstream: UpstreamConnectionState? = null,
    val liveDevices: List<ConnectedDevice> = emptyList(),
    val deviceHistory: List<ConnectedDevice> = emptyList(),
    val recentSessions: List<SessionSummary> = emptyList(),
    val discoveryNote: String? = null,
    val capabilities: CapabilityReport? = null,
    val preferences: UserPreferences = UserPreferences(),
    val missingPermissions: List<String> = emptyList(),
    val uptimeSeconds: Long = 0L,
    val ssidValidationError: NetworkConfigValidator.ValidationReason? = null,
    val sources: List<SourceStatus> = emptyList(),
    val selectedSource: InternetSourceType = InternetSourceType.MOBILE_DATA,
    val compatibilitySummary: DeviceCompatibilitySummary? = null
)

class MainViewModel(
    private val appContext: Context,
    private val container: AppContainer
) : ViewModel() {

    private val _missingPermissions = MutableStateFlow(container.permissionManager.missingPermissions())
    private val _capabilities = MutableStateFlow(container.capabilityInspector.inspect())
    private val _compatibilitySummary = MutableStateFlow(container.tetheringCapabilityChecker.check())
    private val _uptimeSeconds = MutableStateFlow(0L)
    private val _ssidError = MutableStateFlow<NetworkConfigValidator.ValidationReason?>(null)

    private val baseState = combine(
        container.hotspotController.state,
        container.statisticsRepository.liveTraffic,
        container.statisticsRepository.throughputHistory,
        container.networkMonitorService.upstreamState,
        container.deviceRepository.liveDevices
    ) { hotspot, traffic, history, upstream, devices ->
        BaseTuple(hotspot, traffic, history, upstream, devices)
    }

    private val auxState = combine(
        container.deviceRepository.deviceHistory,
        container.statisticsRepository.recentSessions,
        container.deviceRepository.discoveryNote,
        container.preferencesRepository.preferences,
        _missingPermissions
    ) { history, sessions, note, prefs, missing ->
        AuxTuple(history, sessions, note, prefs, missing)
    }

    private val sourceState = combine(
        container.networkSourceManager.sources,
        container.networkSourceManager.selectedSource,
        _compatibilitySummary
    ) { sources, selected, compat ->
        SourceTuple(sources, selected, compat)
    }

    val uiState: StateFlow<MainUiState> = combine(
        baseState,
        auxState,
        sourceState,
        _capabilities,
        _uptimeSeconds
    ) { base, aux, source, caps, uptime ->
        MainUiState(
            hotspotState = base.hotspot,
            traffic = base.traffic,
            throughputHistory = base.history,
            upstream = base.upstream,
            liveDevices = base.devices,
            deviceHistory = aux.history,
            recentSessions = aux.sessions,
            discoveryNote = aux.note,
            capabilities = caps,
            preferences = aux.prefs,
            missingPermissions = aux.missing,
            uptimeSeconds = uptime,
            ssidValidationError = _ssidError.value,
            sources = source.sources,
            selectedSource = source.selected,
            compatibilitySummary = source.compat
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = MainUiState(
            capabilities = _capabilities.value,
            missingPermissions = _missingPermissions.value,
            sources = container.networkSourceManager.sources.value,
            selectedSource = container.networkSourceManager.selectedSource.value,
            compatibilitySummary = _compatibilitySummary.value
        )
    )

    init {
        container.networkMonitorService.startMonitoring()
        viewModelScope.launch {
            while (true) {
                val active = container.hotspotController.state.value as? HotspotState.Active
                _uptimeSeconds.value = if (active != null) {
                    ((System.currentTimeMillis() - active.startedAtEpochMs) / 1000L).coerceAtLeast(0L)
                } else {
                    0L
                }
                delay(1000L)
            }
        }
        refreshEnvironment()
    }

    fun startHotspot() {
        viewModelScope.launch {
            refreshPermissions()
            HotspotForegroundService.start(appContext)
            container.hotspotController.startLocalHotspot()
        }
    }

    fun stopHotspot() {
        HotspotForegroundService.stop(appContext)
        container.hotspotController.stopHotspot()
    }

    fun openSystemTetherSettings(): Boolean = container.hotspotController.openSystemTetherSettings()

    fun refreshDevices() {
        viewModelScope.launch {
            container.deviceRepository.refreshDevices()
            container.networkMonitorService.refreshNow()
        }
    }

    fun refreshPermissions() {
        _missingPermissions.value = container.permissionManager.missingPermissions()
        _capabilities.value = container.capabilityInspector.inspect()
        _compatibilitySummary.value = container.tetheringCapabilityChecker.check()
    }

    fun selectSource(source: InternetSourceType) {
        container.networkSourceManager.selectSource(source)
    }

    fun refreshSources() {
        container.networkSourceManager.refresh()
        _compatibilitySummary.value = container.tetheringCapabilityChecker.check()
    }

    fun refreshEnvironment() {
        refreshPermissions()
        refreshSources()
        refreshDevices()
    }

    fun setThemeMode(mode: AppThemeMode) {
        viewModelScope.launch { container.preferencesRepository.setThemeMode(mode) }
    }

    fun setLanguage(language: AppLanguage) {
        viewModelScope.launch { container.preferencesRepository.setLanguage(language) }
    }

    fun setHotspotMode(mode: HotspotMode) {
        viewModelScope.launch { container.preferencesRepository.setHotspotMode(mode) }
    }

    fun setAutoRecovery(enabled: Boolean) {
        viewModelScope.launch { container.preferencesRepository.setAutoMonitorRecovery(enabled) }
    }

    fun updatePreferredSsid(ssid: String) {
        when (val result = NetworkConfigValidator.validateSsid(ssid)) {
            is NetworkConfigValidator.ValidationResult.Valid -> {
                _ssidError.value = null
                viewModelScope.launch { container.preferencesRepository.setPreferredSsid(ssid) }
            }
            is NetworkConfigValidator.ValidationResult.Invalid -> {
                _ssidError.value = result.reason
            }
        }
    }

    fun requiredPermissions(): Array<String> = container.permissionManager.requiredHotspotPermissions()

    override fun onCleared() {
        container.networkMonitorService.stopMonitoring()
        super.onCleared()
    }

    private data class BaseTuple(
        val hotspot: HotspotState,
        val traffic: TrafficSnapshot,
        val history: List<TrafficSnapshot>,
        val upstream: UpstreamConnectionState,
        val devices: List<ConnectedDevice>
    )

    private data class AuxTuple(
        val history: List<ConnectedDevice>,
        val sessions: List<SessionSummary>,
        val note: String?,
        val prefs: UserPreferences,
        val missing: List<String>
    )

    private data class SourceTuple(
        val sources: List<SourceStatus>,
        val selected: InternetSourceType,
        val compat: DeviceCompatibilitySummary
    )

    class Factory(
        private val context: Context,
        private val container: AppContainer
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return MainViewModel(context.applicationContext, container) as T
        }
    }
}
