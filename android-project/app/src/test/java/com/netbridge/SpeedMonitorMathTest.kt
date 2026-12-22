package com.netbridge

import com.netbridge.network.SpeedMonitor
import org.junit.Assert.assertEquals
import org.junit.Test

class SpeedMonitorMathTest {

    @Test
    fun `computes accurate download and upload rates over 1 second`() {
        val snap = SpeedMonitor.computeTrafficSnapshot(
            nowEpochMs = 2_000L,
            previousEpochMs = 1_000L,
            currentRxBytes = 10_240L,
            previousRxBytes = 5_120L,
            baselineRxBytes = 2_048L,
            currentTxBytes = 4_096L,
            previousTxBytes = 2_048L,
            baselineTxBytes = 1_024L
        )
        assertEquals(5_120L, snap.downloadBytesPerSec)
        assertEquals(2_048L, snap.uploadBytesPerSec)
        assertEquals(8_192L, snap.sessionDownloadedBytes)
        assertEquals(3_072L, snap.sessionUploadedBytes)
    }

    @Test
    fun `protects against negative deltas after counter reset`() {
        val snap = SpeedMonitor.computeTrafficSnapshot(
            nowEpochMs = 3_000L,
            previousEpochMs = 2_000L,
            currentRxBytes = 100L,
            previousRxBytes = 5_000L,
            baselineRxBytes = 2_000L,
            currentTxBytes = 50L,
            previousTxBytes = 2_000L,
            baselineTxBytes = 1_000L
        )
        assertEquals(0L, snap.downloadBytesPerSec)
        assertEquals(0L, snap.uploadBytesPerSec)
        assertEquals(0L, snap.sessionDownloadedBytes)
        assertEquals(0L, snap.sessionUploadedBytes)
    }

    @Test
    fun `formats bytes and null values honestly`() {
        assertEquals("—", SpeedMonitor.formatBytes(null))
        assertEquals("—", SpeedMonitor.formatRate(null))
        assertEquals("1.0 KB", SpeedMonitor.formatBytes(1024L))
        assertEquals("2.00 MB/s", SpeedMonitor.formatRate(2L * 1024L * 1024L))
    }
}
