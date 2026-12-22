package com.netbridge.data.repository

import com.netbridge.data.local.DeviceHistoryDao
import com.netbridge.data.local.DeviceHistoryEntity
import com.netbridge.domain.model.ConnectedDevice
import com.netbridge.domain.model.DiscoverySource
import com.netbridge.domain.repository.DeviceRepository
import com.netbridge.network.DeviceDiscoveryService
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map

class DeviceRepositoryImpl(
    private val discoveryService: DeviceDiscoveryService,
    private val deviceHistoryDao: DeviceHistoryDao
) : DeviceRepository {

    private val _liveDevices = MutableStateFlow<List<ConnectedDevice>>(emptyList())
    override val liveDevices: StateFlow<List<ConnectedDevice>> = _liveDevices.asStateFlow()

    private val _discoveryNote = MutableStateFlow<String?>(null)
    override val discoveryNote: StateFlow<String?> = _discoveryNote.asStateFlow()

    override val deviceHistory: Flow<List<ConnectedDevice>> = deviceHistoryDao.observeHistory().map { rows ->
        rows.map { row ->
            ConnectedDevice(
                id = row.deviceId,
                ipAddress = row.ipAddress,
                macAddress = row.macAddress,
                displayName = row.displayName,
                interfaceName = row.interfaceName,
                isCurrentlyConnected = false,
                firstSeenEpochMs = row.firstSeenEpochMs,
                lastSeenEpochMs = row.lastSeenEpochMs,
                rxBytesMeasured = null,
                txBytesMeasured = null,
                discoverySource = DiscoverySource.ROOM_HISTORY
            )
        }
    }

    override suspend fun refreshDevices() {
        val result = discoveryService.discoverConnectedClients()
        _liveDevices.value = result.devices
        _discoveryNote.value = result.limitationNote
        if (result.devices.isNotEmpty()) {
            recordLiveDevices(result.devices)
        }
    }

    override suspend fun recordLiveDevices(devices: List<ConnectedDevice>) {
        val entities = devices.map { device ->
            DeviceHistoryEntity(
                deviceId = device.id,
                ipAddress = device.ipAddress,
                macAddress = device.macAddress,
                displayName = device.displayName,
                interfaceName = device.interfaceName,
                firstSeenEpochMs = device.firstSeenEpochMs,
                lastSeenEpochMs = device.lastSeenEpochMs,
                discoverySourceName = device.discoverySource.name
            )
        }
        deviceHistoryDao.upsertAll(entities)
    }
}
