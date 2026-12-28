package com.medusa.personalos.notifications

internal class NotificationBatch {
    private val posted = mutableSetOf<String>()

    fun take(id: String, seen: Boolean) = !seen && posted.add(id)
    fun silent(hour: Int) = posted.size > 1 || hour !in 7..21

    fun canAdvance(next: String, tie: String?, more: Boolean, since: String, afterId: String?) =
        next.isNotBlank() && next != "null" &&
            (!more || (tie != null && (next != since || tie != afterId)))
}
