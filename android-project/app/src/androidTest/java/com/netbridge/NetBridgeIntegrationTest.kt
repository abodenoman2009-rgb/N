package com.netbridge

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.netbridge.network.NetworkSourceManager
import com.netbridge.network.TetheringCapabilityChecker
import com.netbridge.service.PermissionManager
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Instrumentation scaffolding to run on physical Android devices (not emulators).
 * Verifies real SDK inspection, source detection, and permission reporting without crashes.
 */
@RunWith(AndroidJUnit4::class)
class NetBridgeIntegrationTest {

    @Test
    fun capabilityCheckerReportsValidDeviceMetadata() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val checker = TetheringCapabilityChecker(context, PermissionManager(context))
        val report = checker.check()
        assertNotNull(report.manufacturer)
        assertNotNull(report.model)
        assertEquals(true, report.sdkInt >= 24)
    }

    @Test
    fun networkSourceManagerEnumeratesBothSourcesSafely() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val manager = NetworkSourceManager(context)
        manager.refresh()
        assertEquals(2, manager.sources.value.size)
    }
}
