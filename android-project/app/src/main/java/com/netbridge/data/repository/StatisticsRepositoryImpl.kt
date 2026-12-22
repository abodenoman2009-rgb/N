package com.netbridge.data.repository

import com.netbridge.data.local.HotspotSessionDao
import com.netbridge.data.local.HotspotSessionEntity
import com.netbridge.data.local.TrafficSampleDao
import com.netbridge.data.local.TrafficSampleEntity
import com.netbridge.domain.model.HotspotMode
import com.netbridge.domain.model.SessionSummary
import com.netbridge.domain.model.TrafficSnapshot
import com.netbridge.domain.repository.StatisticsRepository
import com.netbridge.network.SpeedMonitor
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map

class StatisticsRepositoryImpl(
    private val speedMonitor: SpeedMonitor,
    private val sessionDao: HotspotSessionDao,
    private val sampleDao: TrafficSampleDao
) : StatisticsRepository {

    override val liveTraffic: StateFlow<TrafficSnapshot> = speedMonitor.snapshot

    private val _throughputHistory = MutableStateFlow<List<TrafficSnapshot>>(emptyList())
    override val throughputHistory: StateFlow<List<TrafficSnapshot>> = _throughputHistory.asStateFlow()

    override val recentSessions: Flow<List<SessionSummary>> = sessionDao.observeRecentSessions().map { rows ->
        rows.map { row ->
            SessionSummary(
                id = row.id,
                ssid = row.ssid,
                mode = runCatching { HotspotMode.valueOf(row.modeName) }
                    .getOrDefault(HotspotMode.LOCAL_ONLY_HOTSPOT),
                startedAtEpochMs = row.startedAtEpochMs,
                endedAtEpochMs = row.endedAtEpochMs,
                totalDownloadedBytes = row.totalDownloadedBytes,
                totalUploadedBytes = row.totalUploadedBytes,
                peakClientCount = row.peakClientCount
            )
        }
    }

    override suspend fun startSession(ssid: String, mode: HotspotMode): Long {
        speedMonitor.resetSession()
        _throughputHistory.value = emptyList()
        return sessionDao.insert(
            HotspotSessionEntity(
                ssid = ssid,
                modeName = mode.name,
                startedAtEpochMs = System.currentTimeMillis(),
                endedAtEpochMs = null,
                totalDownloadedBytes = 0L,
                totalUploadedBytes = 0L,
                peakClientCount = 0
            )
        )
    }

    override suspend fun updateSession(
        sessionId: Long,
        downloaded: Long,
        uploaded: Long,
        peakClients: Int
    ) {
        val current = liveTraffic.value
        if (current.isSupported) {
            val nextHistory = (_throughputHistory.value + current).takeLast(MAX_GRAPH_POINTS)
            _throughputHistory.value = nextHistory
            sampleDao.insert(
                TrafficSampleEntity(
                    sessionId = sessionId,
                    timestampEpochMs = current.timestampEpochMs,
                    downloadBytesPerSec = current.downloadBytesPerSec ?: 0L,
                    uploadBytesPerSec = current.uploadBytesPerSec ?: 0L
                )
            )
        }
        sessionDao.updateSession(
            sessionId = sessionId,
            downloaded = downloaded,
            uploaded = uploaded,
            peakClients = peakClients,
            endedAt = null
        )
    }

    override suspend fun endSession(
        sessionId: Long,
        downloaded: Long,
        uploaded: Long,
        peakClients: Int
    ) {
        sessionDao.updateSession(
            sessionId = sessionId,
            downloaded = downloaded,
            uploaded = uploaded,
            peakClients = peakClients,
            endedAt = System.currentTimeMillis()
        )
    }

    override fun resetSessionCounters() {
        speedMonitor.resetSession()
        _throughputHistory.value = emptyList()
    }

    private companion object {
        const val MAX_GRAPH_POINTS = 60
    }
}
