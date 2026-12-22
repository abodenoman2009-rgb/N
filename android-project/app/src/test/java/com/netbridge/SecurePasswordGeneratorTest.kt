package com.netbridge

import com.netbridge.security.SecurePasswordGenerator
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class SecurePasswordGeneratorTest {

    @Test
    fun `generates password matching requested length and complexity`() {
        val pass = SecurePasswordGenerator.generate(length = 16, includeSymbols = true)
        assertEquals(16, pass.length)
        assertTrue(pass.any { it.isUpperCase() })
        assertTrue(pass.any { it.isLowerCase() })
        assertTrue(pass.any { it.isDigit() })
        assertTrue(pass.any { !it.isLetterOrDigit() })
    }

    @Test
    fun `generates unique passphrases across consecutive invocations`() {
        val first = SecurePasswordGenerator.generate(16)
        val second = SecurePasswordGenerator.generate(16)
        assertNotEquals(first, second)
    }

    @Test
    fun `clamps length to safe WPA2 bounds`() {
        assertEquals(12, SecurePasswordGenerator.generate(4).length)
        assertEquals(63, SecurePasswordGenerator.generate(120).length)
    }
}
