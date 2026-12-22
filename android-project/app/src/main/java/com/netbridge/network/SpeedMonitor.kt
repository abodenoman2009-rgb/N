package com.netbridge.network

import android.net.TrafficStats
import com.netbridge.domain.model.TrafficSnapshot
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Computes real-time upload/download speeds and session totals using android.net.TrafficStats.
 * Explicitly reports isSupported = false when the platform returns TrafficStats.UNSUPPORTED (-1).
 */
class SpeedMonitor {

    private var baselineRxBytes: Long? = null
    private var baselineTxBytes: Long? = null
    private var previousRxBytes: Long? = null
    private var previousTxBytes: Long? = null
    private var previousTimestampMs: Long? = null

    private val _snapshot = MutableStateFlow(
        TrafficSnapshot(
            timestampEpochMs = System.currentTimeMillis(),
            downloadBytesPerSec = null,
            uploadBytesPerSec = null,
            sessionDownloadedBytes = null,
            sessionUploadedBytes = null,
            isSupported = isTrafficStatsSupported()
        )
    )
    val snapshot: StateFlow<TrafficSnapshot> = _snapshot.asStateFlow()

    fun resetSession() {
        val now = System.currentTimeMillis()
        val rx = TrafficStats.getTotalRxBytes()
        val tx = TrafficStats.getTotalTxBytes()
        if (isValidCounter(rx) && isValidCounter(tx)) {
            baselineRxBytes = rx
            baselineTxBytes = tx
            previousRxBytes = rx
            previousTxBytes = tx
            previousTimestampMs = now
            _snapshot.value = TrafficSnapshot(
                timestampEpochMs = now,
                downloadBytesPerSec = 0L,
                uploadBytesPerSec = 0L,
                sessionDownloadedBytes = 0L,
                sessionUploadedBytes = 0L,
                isSupported = true
            )
        } else {
            baselineRxBytes = null
            baselineTxBytes = null
            previousRxBytes = null
            previousTxBytes = null
            previousTimestampMs = null
            _snapshot.value = TrafficSnapshot(
                timestampEpochMs = now,
                downloadBytesPerSec = null,
                uploadBytesPerSec = null,
                sessionDownloadedBytes = null,
                sessionUploadedBytes = null,
                isSupported = false
            )
        }
    }

    /**
     * Polls TrafficStats while active. Call from a lifecycle/service coroutine scope.
     */
    suspend fun monitorLoop(intervalMs: Long = 1000L) {
        if (baselineRxBytes == null) resetSession()
        while (true) {
            delay(intervalMs)
            sampleOnce()
        }
    }

    fun sampleOnce(): TrafficSnapshot {
        val now = System.currentTimeMillis()
        val rx = TrafficStats.getTotalRxBytes()
        val tx = TrafficStats.getTotalTxBytes()
        if (!isValidCounter(rx) || !isValidCounter(tx)) {
            val unsupported = TrafficSnapshot(now, null, null, null, null, isSupported = false)
            _snapshot.value = unsupported
            return unsupported
        }

        val prevRx = previousRxBytes ?: rx
        val prevTx = previousTxBytes ?: tx
        val baseRx = baselineRxBytes ?: rx
        val baseTx = baselineTxBytes ?: tx
        val prevTs = previousTimestampMs ?: (now - 1000L)

        val result = computeTrafficSnapshot(
            nowEpochMs = now,
            previousEpochMs = prevTs,
            currentRxBytes = rx,
            previousRxBytes = prevRx,
            baselineRxBytes = baseRx,
            currentTxBytes = tx,
            previousTxBytes = prevTx,
            baselineTxBytes = baseTx
        )

        previousRxBytes = rx
        previousTxBytes = tx
        previousTimestampMs = now
        if (rx < baseRx) baselineRxBytes = rx
        if (tx < baseTx) baselineTxBytes = tx

        _snapshot.value = result
        return result
    }

    companion object {
        fun isTrafficStatsSupported(): Boolean {
            return isValidCounter(TrafficStats.getTotalRxBytes()) &&
                isValidCounter(TrafficStats.getTotalTxBytes())
        }

        internal fun isValidCounter(bytes: Long): Boolean {
            return bytes != TrafficStats.UNSUPPORTED.toLong() && bytes >= 0L
        }

        /**
         * Pure delta calculation safe against counter wraparound, negative intervals, and reboots.
         */
        internal fun computeTrafficSnapshot(
            nowEpochMs: Long,
            previousEpochMs: Long,
            currentRxBytes: Long,
            previousRxBytes: Long,
            baselineRxBytes: Long,
            currentTxBytes: Long,
            previousTxBytes: Long,
            baselineTxBytes: Long
        ): TrafficSnapshot {
            val elapsedMs = (nowEpochMs - previousEpochMs).coerceAtLeast(1L)
            val rxDelta = (currentRxBytes - previousRxBytes).coerceAtLeast(0L)
            val txDelta = (currentTxBytes - previousTxBytes).coerceAtLeast(0L)
            val sessionRx = (currentRxBytes - baselineRxBytes).coerceAtLeast(0L)
            val sessionTx = (currentTxBytes - baselineTxBytes).coerceAtLeast(0L)

            val rxPerSec = (rxDelta * 1000L) / elapsedMs
            val txPerSec = (txDelta * 1000L) / elapsedMs

            return TrafficSnapshot(
                timestampEpochMs = nowEpochMs,
                downloadBytesPerSec = rxPerSec,
                uploadBytesPerSec = txPerSec,
                sessionDownloadedBytes = sessionRx,
                sessionUploadedBytes = sessionTx,
                isSupported = true
            )
        }

        fun formatBytes(bytes: Long?): String {
            if (bytes == null || bytes < 0L) return "—"
            val kb = 1024.0
            val mb = kb * 1024.0
            val gb = mb * 1024.0
            return when {
                bytes >= gb -> String.format("%.2f GB", bytes / gb)
                bytes >= mb -> String.format("%.2f MB", bytes / mb)
                bytes >= kb -> String.format("%.1f KB", bytes / kb)
                else -> "$bytes B"
            }
        }

        fun formatRate(bytesPerSec: Long?): String {
            if (bytesPerSec == null || bytesPerSec < 0L) return "—"
            return "${formatBytes(bytesPerSec)}/s"
        }
    }
}
