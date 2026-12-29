package com.medusa.personalos.focus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class FocusDndPolicyTest {
    @Test
    fun blocksEnableDndOnToppanAndReportsBlockedReason() {
        val decision = FocusDndController.decideFocusCommand(
            command = "enable_dnd",
            durationMinutes = 45,
            toppanActive = true,
            hasDndPermission = true,
        )
        assertFalse(decision.shouldApplyDnd)
        assertEquals("acked", decision.reportStatus)
        assertEquals("blocked_by_toppan_rule", decision.reportReason)
    }

    @Test
    fun reportsFailedWhenDndPermissionMissingInsteadOfHanging() {
        val decision = FocusDndController.decideFocusCommand(
            command = "enable_dnd",
            durationMinutes = 30,
            toppanActive = false,
            hasDndPermission = false,
        )
        assertFalse(decision.shouldApplyDnd)
        assertEquals("failed", decision.reportStatus)
    }

    @Test
    fun appliesEnableDndWithClampedServerDuration() {
        val decision = FocusDndController.decideFocusCommand(
            command = "enable_dnd",
            durationMinutes = 90,
            toppanActive = false,
            hasDndPermission = true,
        )
        assertTrue(decision.shouldApplyDnd)
        assertTrue(decision.enableDnd)
        assertEquals(90, decision.durationMinutes)
        assertEquals("acked", decision.reportStatus)
    }

    @Test
    fun appliesDisableDndWhenPermitted() {
        val decision = FocusDndController.decideFocusCommand(
            command = "disable_dnd",
            durationMinutes = 45,
            toppanActive = true,
            hasDndPermission = true,
        )
        assertTrue(decision.shouldApplyDnd)
        assertFalse(decision.enableDnd)
        assertEquals("acked", decision.reportStatus)
    }
}
