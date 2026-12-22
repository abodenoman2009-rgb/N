package com.netbridge.di

import android.content.Context
import com.netbridge.data.local.NetBridgeDatabase
import com.netbridge.data.local.PreferencesDataStore
import com.netbridge.data.repository.DeviceRepositoryImpl
import com.netbridge.data.repository.StatisticsRepositoryImpl
import com.netbridge.domain.repository.DeviceRepository
import com.netbridge.domain.repository.PreferencesRepository
import com.netbridge.domain.repository.StatisticsRepository
import com.netbridge.network.CapabilityInspector
import com.netbridge.network.DeviceDiscoveryService
import com.netbridge.network.HotspotController
import com.netbridge.network.NetworkMonitorService
import com.netbridge.network.NetworkSourceManager
import com.netbridge.network.SpeedMonitor
import com.netbridge.network.TetheringCapabilityChecker
import com.netbridge.service.PermissionManager

/**
 * Clean manual dependency injection container keeping networking, Room, and UI strictly decoupled.
 */
class AppContainer(context: Context) {
    private val appContext = context.applicationContext

    val database: NetBridgeDatabase = NetBridgeDatabase.create(appContext)
    val preferencesRepository: PreferencesRepository = PreferencesDataStore(appContext)
    val permissionManager: PermissionManager = PermissionManager(appContext)
    val capabilityInspector: CapabilityInspector = CapabilityInspector(appContext)
    val tetheringCapabilityChecker: TetheringCapabilityChecker =
        TetheringCapabilityChecker(appContext, permissionManager)

    val speedMonitor: SpeedMonitor = SpeedMonitor()
    val networkMonitorService: NetworkMonitorService = NetworkMonitorService(appContext)
    val networkSourceManager: NetworkSourceManager = NetworkSourceManager(appContext)
    val deviceDiscoveryService: DeviceDiscoveryService = DeviceDiscoveryService(appContext)
    val hotspotController: HotspotController = HotspotController(appContext, permissionManager)

    val statisticsRepository: StatisticsRepository = StatisticsRepositoryImpl(
        speedMonitor = speedMonitor,
        sessionDao = database.hotspotSessionDao(),
        sampleDao = database.trafficSampleDao()
    )

    val deviceRepository: DeviceRepository = DeviceRepositoryImpl(
        discoveryService = deviceDiscoveryService,
        deviceHistoryDao = database.deviceHistoryDao()
    )
}
