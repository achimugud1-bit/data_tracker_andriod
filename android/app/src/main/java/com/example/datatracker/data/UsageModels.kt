package com.example.datatracker.data

enum class NetworkFilter(val label: String) {
    MOBILE("Mobile"),
    WIFI("Wi-Fi"),
    ALL("All")
}

enum class TimeRange(val label: String) {
    TODAY("Today"),
    WEEK("7 Days"),
    CYCLE("Cycle")
}

data class ByteTotals(
    val rxBytes: Long = 0L,
    val txBytes: Long = 0L
) {
    val totalBytes: Long get() = rxBytes + txBytes

    operator fun plus(other: ByteTotals): ByteTotals {
        return ByteTotals(
            rxBytes = rxBytes + other.rxBytes,
            txBytes = txBytes + other.txBytes
        )
    }
}

data class AppUsageItem(
    val uid: Int,
    val appName: String,
    val packageName: String?,
    val rxBytes: Long,
    val txBytes: Long
) {
    val totalBytes: Long get() = rxBytes + txBytes
}

data class DailyUsageItem(
    val dateKey: String,
    val label: String,
    val rxBytes: Long,
    val txBytes: Long
) {
    val totalBytes: Long get() = rxBytes + txBytes
}

data class UsageReport(
    val hasUsageAccess: Boolean,
    val startMillis: Long,
    val endMillis: Long,
    val totals: ByteTotals,
    val appBreakdown: List<AppUsageItem>,
    val dailyBreakdown: List<DailyUsageItem>,
    val refreshedAtMillis: Long,
    val errorMessage: String? = null
)
