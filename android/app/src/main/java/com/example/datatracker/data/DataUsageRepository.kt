package com.example.datatracker.data

import android.app.AppOpsManager
import android.app.usage.NetworkStats
import android.app.usage.NetworkStatsManager
import android.content.Context
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.TrafficStats
import android.os.Build
import android.os.Process
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.withContext
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

class DataUsageRepository(
    private val context: Context,
    private val dao: TrackerDao
) {
    private val networkStatsManager: NetworkStatsManager? =
        context.getSystemService(Context.NETWORK_STATS_SERVICE) as? NetworkStatsManager
    private val packageManager: PackageManager = context.packageManager

    fun observePlanSettings(): Flow<PlanSettings> {
        return dao.observePlanSettings().map { it ?: PlanSettings() }
    }

    suspend fun savePlanSettings(settings: PlanSettings) {
        withContext(Dispatchers.IO) {
            dao.savePlanSettings(
                settings.copy(
                    id = 1,
                    monthlyLimitGb = settings.monthlyLimitGb.coerceIn(0.1, 10_000.0),
                    cycleStartDay = settings.cycleStartDay.coerceIn(1, 28),
                    warningPercent = settings.warningPercent.coerceIn(10, 100)
                )
            )
        }
    }

    fun hasUsageStatsPermission(): Boolean {
        val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as? AppOpsManager
            ?: return false
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName
            )
        } else {
            @Suppress("DEPRECATION")
            appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName
            )
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    suspend fun loadUsageReport(
        networkFilter: NetworkFilter,
        timeRange: TimeRange,
        cycleStartDay: Int
    ): UsageReport = withContext(Dispatchers.IO) {
        val now = System.currentTimeMillis()
        val zoneId = ZoneId.systemDefault()
        val (startMillis, endMillis) = computeRangeBounds(timeRange, cycleStartDay, now, zoneId)
        val hasAccess = hasUsageStatsPermission()

        if (!hasAccess || networkStatsManager == null) {
            return@withContext UsageReport(
                hasUsageAccess = false,
                startMillis = startMillis,
                endMillis = endMillis,
                totals = readTrafficStatsFallback(networkFilter),
                appBreakdown = emptyList(),
                dailyBreakdown = emptyList(),
                refreshedAtMillis = now
            )
        }

        return@withContext try {
            val totals = queryCombinedTotals(networkFilter, startMillis, endMillis)
            val appBreakdown = queryPerAppUsage(networkFilter, startMillis, endMillis)
            val dailyBreakdown = queryDailyUsage(networkFilter, startMillis, endMillis, zoneId)

            saveTodayAndRecentSnapshots(endMillis, zoneId)

            UsageReport(
                hasUsageAccess = true,
                startMillis = startMillis,
                endMillis = endMillis,
                totals = totals,
                appBreakdown = appBreakdown,
                dailyBreakdown = dailyBreakdown,
                refreshedAtMillis = now
            )
        } catch (se: SecurityException) {
            UsageReport(
                hasUsageAccess = false,
                startMillis = startMillis,
                endMillis = endMillis,
                totals = readTrafficStatsFallback(networkFilter),
                appBreakdown = emptyList(),
                dailyBreakdown = emptyList(),
                refreshedAtMillis = now,
                errorMessage = "Usage access is required to read historical network usage."
            )
        } catch (e: Exception) {
            UsageReport(
                hasUsageAccess = true,
                startMillis = startMillis,
                endMillis = endMillis,
                totals = readTrafficStatsFallback(networkFilter),
                appBreakdown = emptyList(),
                dailyBreakdown = emptyList(),
                refreshedAtMillis = now,
                errorMessage = "Could not query network statistics on this device."
            )
        }
    }

    private fun readTrafficStatsFallback(filter: NetworkFilter): ByteTotals {
        val mobileRx = TrafficStats.getMobileRxBytes().coerceAtLeast(0L)
        val mobileTx = TrafficStats.getMobileTxBytes().coerceAtLeast(0L)
        val totalRx = TrafficStats.getTotalRxBytes().coerceAtLeast(0L)
        val totalTx = TrafficStats.getTotalTxBytes().coerceAtLeast(0L)
        val wifiRx = (totalRx - mobileRx).coerceAtLeast(0L)
        val wifiTx = (totalTx - mobileTx).coerceAtLeast(0L)

        return when (filter) {
            NetworkFilter.MOBILE -> ByteTotals(rxBytes = mobileRx, txBytes = mobileTx)
            NetworkFilter.WIFI -> ByteTotals(rxBytes = wifiRx, txBytes = wifiTx)
            NetworkFilter.ALL -> ByteTotals(rxBytes = totalRx, txBytes = totalTx)
        }
    }

    @Suppress("DEPRECATION")
    private fun networkTypesFor(filter: NetworkFilter): List<Int> {
        return when (filter) {
            NetworkFilter.MOBILE -> listOf(ConnectivityManager.TYPE_MOBILE)
            NetworkFilter.WIFI -> listOf(ConnectivityManager.TYPE_WIFI)
            NetworkFilter.ALL -> listOf(
                ConnectivityManager.TYPE_MOBILE,
                ConnectivityManager.TYPE_WIFI
            )
        }
    }

    private fun queryDeviceTotals(networkType: Int, startMillis: Long, endMillis: Long): ByteTotals {
        val manager = networkStatsManager ?: return ByteTotals()
        return runCatching {
            val bucket = manager.querySummaryForDevice(networkType, null, startMillis, endMillis)
            ByteTotals(
                rxBytes = bucket.rxBytes.coerceAtLeast(0L),
                txBytes = bucket.txBytes.coerceAtLeast(0L)
            )
        }.getOrDefault(ByteTotals())
    }

    private fun queryCombinedTotals(
        filter: NetworkFilter,
        startMillis: Long,
        endMillis: Long
    ): ByteTotals {
        var total = ByteTotals()
        for (type in networkTypesFor(filter)) {
            total += queryDeviceTotals(type, startMillis, endMillis)
        }
        return total
    }

    private fun queryPerAppUsage(
        filter: NetworkFilter,
        startMillis: Long,
        endMillis: Long
    ): List<AppUsageItem> {
        val manager = networkStatsManager ?: return emptyList()
        val totalsByUid = mutableMapOf<Int, Pair<Long, Long>>()

        for (type in networkTypesFor(filter)) {
            val stats = runCatching {
                manager.querySummary(type, null, startMillis, endMillis)
            }.getOrNull() ?: continue

            val bucket = NetworkStats.Bucket()
            try {
                while (stats.hasNextBucket()) {
                    stats.getNextBucket(bucket)
                    val uid = bucket.uid
                    val rx = bucket.rxBytes.coerceAtLeast(0L)
                    val tx = bucket.txBytes.coerceAtLeast(0L)
                    if (rx == 0L && tx == 0L) continue
                    val prev = totalsByUid[uid] ?: (0L to 0L)
                    totalsByUid[uid] = (prev.first + rx) to (prev.second + tx)
                }
            } finally {
                stats.close()
            }
        }

        return totalsByUid.entries
            .map { (uid, pair) ->
                val (appName, pkgName) = resolveUidLabel(uid)
                AppUsageItem(
                    uid = uid,
                    appName = appName,
                    packageName = pkgName,
                    rxBytes = pair.first,
                    txBytes = pair.second
                )
            }
            .filter { it.totalBytes > 0L }
            .sortedByDescending { it.totalBytes }
            .take(30)
    }

    private fun resolveUidLabel(uid: Int): Pair<String, String?> {
        if (uid == NetworkStats.Bucket.UID_REMOVED) return "Removed apps" to null
        if (uid == NetworkStats.Bucket.UID_TETHERING) return "Hotspot & tethering" to null
        if (uid == Process.SYSTEM_UID) return "Android System" to "android"

        val packages = runCatching { packageManager.getPackagesForUid(uid) }.getOrNull()
        val firstPackage = packages?.firstOrNull() ?: return "System service ($uid)" to null

        val label = runCatching {
            val info = packageManager.getApplicationInfo(firstPackage, 0)
            packageManager.getApplicationLabel(info).toString()
        }.getOrNull()?.takeIf { it.isNotBlank() } ?: firstPackage

        return label to firstPackage
    }

    private fun queryDailyUsage(
        filter: NetworkFilter,
        startMillis: Long,
        endMillis: Long,
        zoneId: ZoneId
    ): List<DailyUsageItem> {
        val startDate = Instant.ofEpochMilli(startMillis).atZone(zoneId).toLocalDate()
        val endDate = Instant.ofEpochMilli(endMillis).atZone(zoneId).toLocalDate()
        val items = mutableListOf<DailyUsageItem>()

        var day = endDate
        var safetyCount = 0
        while (!day.isBefore(startDate) && safetyCount < 31) {
            val dayStart = day.atStartOfDay(zoneId).toInstant().toEpochMilli().coerceAtLeast(startMillis)
            val dayEnd = day.plusDays(1).atStartOfDay(zoneId).toInstant().toEpochMilli().coerceAtMost(endMillis)
            if (dayEnd > dayStart) {
                val totals = queryCombinedTotals(filter, dayStart, dayEnd)
                items.add(
                    DailyUsageItem(
                        dateKey = day.format(DateKeyFormatter),
                        label = if (day == endDate) "Today" else day.format(ShortDayFormatter),
                        rxBytes = totals.rxBytes,
                        txBytes = totals.txBytes
                    )
                )
            }
            day = day.minusDays(1)
            safetyCount++
        }

        return items
    }

    @Suppress("DEPRECATION")
    private suspend fun saveTodayAndRecentSnapshots(endMillis: Long, zoneId: ZoneId) {
        val today = Instant.ofEpochMilli(endMillis).atZone(zoneId).toLocalDate()
        val snapshots = (0L..6L).mapNotNull { offset ->
            val day = today.minusDays(offset)
            val dayStart = day.atStartOfDay(zoneId).toInstant().toEpochMilli()
            val dayEnd = day.plusDays(1).atStartOfDay(zoneId).toInstant().toEpochMilli().coerceAtMost(endMillis)
            if (dayEnd <= dayStart) return@mapNotNull null

            val mobile = queryDeviceTotals(ConnectivityManager.TYPE_MOBILE, dayStart, dayEnd)
            val wifi = queryDeviceTotals(ConnectivityManager.TYPE_WIFI, dayStart, dayEnd)
            UsageSnapshot(
                dateKey = day.format(DateKeyFormatter),
                mobileRxBytes = mobile.rxBytes,
                mobileTxBytes = mobile.txBytes,
                wifiRxBytes = wifi.rxBytes,
                wifiTxBytes = wifi.txBytes,
                capturedAtMillis = endMillis
            )
        }
        if (snapshots.isNotEmpty()) {
            dao.saveSnapshots(snapshots)
        }
    }
}
