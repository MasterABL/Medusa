package com.medusa.personalos.notifications

import org.junit.Assert.*
import org.junit.Test

class NotificationBatchTest {
    @Test fun replayIsQuietAndDoesNotRepeat() {
        val batch = NotificationBatch()
        assertFalse(batch.take("old", true))
        assertTrue(batch.take("a", false))
        assertFalse(batch.take("a", false))
        assertFalse(batch.silent(7))
        assertTrue(batch.silent(22))
        assertTrue(batch.take("b", false))
        assertTrue(batch.silent(12))
    }

    @Test fun continuationNeedsProgress() {
        val batch = NotificationBatch()
        assertFalse(batch.canAdvance("time", null, true, "time", "a"))
        assertFalse(batch.canAdvance("time", "a", true, "time", "a"))
        assertTrue(batch.canAdvance("time", "b", true, "time", "a"))
        assertTrue(batch.canAdvance("earlier", null, false, "time", "b"))
    }
}
