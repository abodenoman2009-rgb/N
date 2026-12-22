package com.netbridge.security

import java.security.SecureRandom

/**
 * Generates cryptographically strong WPA2/WPA3 passphrases using SecureRandom.
 * Never logs generated credentials.
 */
object SecurePasswordGenerator {
    private const val UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ"
    private const val LOWER = "abcdefghijkmnopqrstuvwxyz"
    private const val DIGITS = "23456789"
    private const val SYMBOLS = "!@#$%^&*-_=+"
    private const val ALL_CHARS = UPPER + LOWER + DIGITS + SYMBOLS
    private val secureRandom = SecureRandom()

    fun generate(length: Int = 16, includeSymbols: Boolean = true): String {
        val clamped = length.coerceIn(12, 63)
        val pool = if (includeSymbols) ALL_CHARS else UPPER + LOWER + DIGITS
        val chars = CharArray(clamped)

        // Ensure at least one character from each active class
        chars[0] = UPPER[secureRandom.nextInt(UPPER.length)]
        chars[1] = LOWER[secureRandom.nextInt(LOWER.length)]
        chars[2] = DIGITS[secureRandom.nextInt(DIGITS.length)]
        var startIdx = 3
        if (includeSymbols) {
            chars[3] = SYMBOLS[secureRandom.nextInt(SYMBOLS.length)]
            startIdx = 4
        }

        for (i in startIdx until clamped) {
            chars[i] = pool[secureRandom.nextInt(pool.length)]
        }

        // Fisher-Yates shuffle with SecureRandom
        for (i in chars.lastIndex downTo 1) {
            val j = secureRandom.nextInt(i + 1)
            val tmp = chars[i]
            chars[i] = chars[j]
            chars[j] = tmp
        }
        return String(chars)
    }
}
