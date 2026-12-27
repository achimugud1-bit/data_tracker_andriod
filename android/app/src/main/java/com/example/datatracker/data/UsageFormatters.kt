package com.example.datatracker.data

import java.time.Instant
import java.time.LocalDate
import java.time.YearMonth
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.min

private const val BYTES_PER_KB = 1024.0
private const val BYTES_PER_MB = 1024.0 * 1024.0
private const val BYTES_PER_GB = 1024.0 * 1024.0 * 1024.0

val DateKeyFormatter: DateTimeFormatter = DateTimeFormatter.ISO_LOCAL_DATE
val ShortDayFormatter: DateTimeFormatter =
    DateTimeFormatter.ofPattern("EEE, MMM d", Locale.getDefault())
val RefreshedTimeFormatter: DateTimeFormatter =
    DateTimeFormatter.ofPattern("HH:mm", Locale.getDefault())

fun formatBytes(bytes: Long): String {
    val safe = bytes.coerceAtLeast(0L).toDouble()
    return when {
        safe >= BYTES_PER_GB -> String.format(Locale.US, "%.2f GB", safe / BYTES_PER_GB)
        safe >= 100 * BYTES_PER_MB -> String.format(Locale.US, "%.0f MB", safe / BYTES_PER_MB)
        safe >= BYTES_PER_MB -> String.format(Locale.US, "%.1f MB", safe / BYTES_PER_MB)
        safe >= BYTES_PER_KB -> String.format(Locale.US, "%.0f KB", safe / BYTES_PER_KB)
        else -> "${bytes.coerceAtLeast(0L)} B"
    }
}

fun gbToBytes(gb: Double): Long {
    return (gb.coerceAtLeast(0.0) * BYTES_PER_GB).toLong()
}

fun computeCycleStartDate(today: LocalDate, cycleStartDay: Int): LocalDate {
    val clampedDay = cycleStartDay.coerceIn(1, 28)
    val thisMonthStart = LocalDate.of(today.year, today.month, min(clampedDay, today.lengthOfMonth()))
    return if (!today.isBefore(thisMonthStart)) {
        thisMonthStart
    } else {
        val prevMonth = YearMonth.from(today).minusMonths(1)
        LocalDate.of(prevMonth.year, prevMonth.month, min(clampedDay, prevMonth.lengthOfMonth()))
    }
}

fun computeRangeBounds(
    timeRange: TimeRange,
    cycleStartDay: Int,
    nowMillis: Long,
    zoneId: ZoneId = ZoneId.systemDefault()
): Pair<Long, Long> {
    val today = Instant.ofEpochMilli(nowMillis).atZone(zoneId).toLocalDate()
    val startDate = when (timeRange) {
        TimeRange.TODAY -> today
        TimeRange.WEEK -> today.minusDays(6)
        TimeRange.CYCLE -> computeCycleStartDate(today, cycleStartDay)
    }
    val startMillis = startDate.atStartOfDay(zoneId).toInstant().toEpochMilli()
    return startMillis to nowMillis
}
