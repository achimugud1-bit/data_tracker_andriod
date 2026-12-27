package com.example.datatracker.ui

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.datatracker.R
import com.example.datatracker.data.AppUsageItem
import com.example.datatracker.data.DailyUsageItem
import com.example.datatracker.data.NetworkFilter
import com.example.datatracker.data.PlanSettings
import com.example.datatracker.data.RefreshedTimeFormatter
import com.example.datatracker.data.TimeRange
import com.example.datatracker.data.UsageReport
import com.example.datatracker.data.formatBytes
import com.example.datatracker.data.gbToBytes
import java.time.Instant
import java.time.ZoneId
import kotlin.math.roundToInt

private val WarningAmber = Color(0xFFB45309)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DataUsageScreen(viewModel: DataUsageViewModel) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                viewModel.refresh()
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        text = "Data Tracker",
                        style = MaterialTheme.typography.titleLarge
                    )
                },
                actions = {
                    IconButton(
                        onClick = { viewModel.refresh() },
                        modifier = Modifier.size(48.dp)
                    ) {
                        Icon(
                            painter = painterResource(R.drawable.ic_refresh),
                            contentDescription = "Refresh data usage",
                            modifier = Modifier.size(20.dp)
                        )
                    }
                    IconButton(
                        onClick = { viewModel.setSettingsDialogVisible(true) },
                        modifier = Modifier.size(48.dp)
                    ) {
                        Icon(
                            painter = painterResource(R.drawable.ic_settings),
                            contentDescription = "Plan settings",
                            modifier = Modifier.size(20.dp)
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.surface,
                    titleContentColor = MaterialTheme.colorScheme.onSurface
                )
            )
        }
    ) { innerPadding ->
        val maxAppBytes = remember(state.report.appBreakdown) {
            state.report.appBreakdown.maxOfOrNull { it.totalBytes }?.coerceAtLeast(1L) ?: 1L
        }
        val maxDayBytes = remember(state.report.dailyBreakdown) {
            state.report.dailyBreakdown.maxOfOrNull { it.totalBytes }?.coerceAtLeast(1L) ?: 1L
        }

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            if (!state.report.hasUsageAccess) {
                item(key = "permission-banner") {
                    UsageAccessBanner(onGrantClick = { openUsageAccessSettings(context) })
                }
            }

            item(key = "filters") {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                        val filters = NetworkFilter.entries
                        filters.forEachIndexed { index, filter ->
                            SegmentedButton(
                                selected = state.networkFilter == filter,
                                onClick = { viewModel.selectNetworkFilter(filter) },
                                shape = SegmentedButtonDefaults.itemShape(
                                    index = index,
                                    count = filters.size
                                )
                            ) {
                                Text(filter.label, maxLines = 1)
                            }
                        }
                    }

                    SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                        val ranges = TimeRange.entries
                        ranges.forEachIndexed { index, range ->
                            SegmentedButton(
                                selected = state.timeRange == range,
                                onClick = { viewModel.selectTimeRange(range) },
                                shape = SegmentedButtonDefaults.itemShape(
                                    index = index,
                                    count = ranges.size
                                )
                            ) {
                                Text(range.label, maxLines = 1)
                            }
                        }
                    }
                }
            }

            item(key = "summary-card") {
                UsageSummaryCard(
                    report = state.report,
                    networkFilter = state.networkFilter,
                    timeRange = state.timeRange,
                    planSettings = state.planSettings,
                    isLoading = state.isLoading
                )
            }

            state.report.errorMessage?.let { error ->
                item(key = "error-banner") {
                    Text(
                        text = error,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.error,
                        modifier = Modifier.padding(horizontal = 4.dp)
                    )
                }
            }

            if (state.report.hasUsageAccess) {
                item(key = "apps-header") {
                    SectionHeading(
                        title = "Per-app usage",
                        meta = "${state.report.appBreakdown.size} apps"
                    )
                }

                if (state.report.appBreakdown.isEmpty()) {
                    item(key = "apps-empty") {
                        EmptyRowCard("No app traffic recorded in this period.")
                    }
                } else {
                    itemsIndexed(
                        items = state.report.appBreakdown,
                        key = { _, item -> "app-${item.uid}" }
                    ) { index, item ->
                        Column {
                            if (index == 0) HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                            AppUsageRow(item = item, maxBytes = maxAppBytes)
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                        }
                    }
                }

                item(key = "daily-header") {
                    Spacer(Modifier.height(4.dp))
                    SectionHeading(
                        title = "Daily breakdown",
                        meta = "${state.report.dailyBreakdown.size} days"
                    )
                }

                if (state.report.dailyBreakdown.isEmpty()) {
                    item(key = "daily-empty") {
                        EmptyRowCard("No daily totals available yet.")
                    }
                } else {
                    itemsIndexed(
                        items = state.report.dailyBreakdown,
                        key = { _, item -> "day-${item.dateKey}" }
                    ) { index, item ->
                        Column {
                            if (index == 0) HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                            DailyUsageRow(item = item, maxBytes = maxDayBytes)
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                        }
                    }
                }
            }
        }
    }

    if (state.showSettingsDialog) {
        PlanSettingsDialog(
            initial = state.planSettings,
            onDismiss = { viewModel.setSettingsDialogVisible(false) },
            onSave = { limitGb, cycleStartDay, warningPercent ->
                viewModel.savePlanSettings(limitGb, cycleStartDay, warningPercent)
            }
        )
    }
}

@Composable
private fun UsageAccessBanner(onGrantClick: () -> Unit) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.primaryContainer,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Text(
                text = "Grant Usage Access",
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onPrimaryContainer
            )
            Text(
                text = "Allow Data Tracker to read network statistics for daily totals and per-app mobile/Wi-Fi usage. Until granted, totals below show traffic since last reboot.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onPrimaryContainer
            )
            Button(
                onClick = onGrantClick,
                modifier = Modifier.height(44.dp),
                shape = RoundedCornerShape(10.dp)
            ) {
                Text("Open Usage Access Settings")
            }
        }
    }
}

@Composable
private fun UsageSummaryCard(
    report: UsageReport,
    networkFilter: NetworkFilter,
    timeRange: TimeRange,
    planSettings: PlanSettings,
    isLoading: Boolean
) {
    val updatedLabel = remember(report.refreshedAtMillis, report.hasUsageAccess) {
        if (report.refreshedAtMillis == 0L) {
            "Loading"
        } else {
            val time = Instant.ofEpochMilli(report.refreshedAtMillis)
                .atZone(ZoneId.systemDefault())
                .toLocalTime()
                .format(RefreshedTimeFormatter)
            if (report.hasUsageAccess) "Updated $time" else "Since reboot · $time"
        }
    }

    val showLimitBar = report.hasUsageAccess &&
        timeRange == TimeRange.CYCLE &&
        networkFilter != NetworkFilter.WIFI
    val limitBytes = gbToBytes(planSettings.monthlyLimitGb).coerceAtLeast(1L)
    val usageRatio = (report.totals.totalBytes.toDouble() / limitBytes.toDouble()).toFloat()
    val usagePercent = (usageRatio * 100f).roundToInt()
    val isOver = report.totals.totalBytes > limitBytes
    val isWarning = !isOver && usagePercent >= planSettings.warningPercent

    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "${networkFilter.label} · ${timeRange.label}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Text(
                    text = if (isLoading) "Refreshing…" else updatedLabel,
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            Text(
                text = formatBytes(report.totals.totalBytes),
                style = MaterialTheme.typography.titleLarge.copy(
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.Bold,
                    fontSize = 32.sp,
                    lineHeight = 36.sp,
                    fontFeatureSettings = "tnum"
                ),
                color = MaterialTheme.colorScheme.onSurface
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(20.dp)
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(
                        text = "Downloaded",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        text = formatBytes(report.totals.rxBytes),
                        style = MaterialTheme.typography.titleMedium.copy(
                            fontFamily = FontFamily.Monospace,
                            fontFeatureSettings = "tnum"
                        ),
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }

                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(
                        text = "Uploaded",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        text = formatBytes(report.totals.txBytes),
                        style = MaterialTheme.typography.titleMedium.copy(
                            fontFamily = FontFamily.Monospace,
                            fontFeatureSettings = "tnum"
                        ),
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
            }

            if (showLimitBar) {
                val barColor = when {
                    isOver -> MaterialTheme.colorScheme.error
                    isWarning -> WarningAmber
                    else -> MaterialTheme.colorScheme.primary
                }
                val statusText = when {
                    isOver -> "Over limit by ${formatBytes(report.totals.totalBytes - limitBytes)}"
                    isWarning -> "Warning · $usagePercent% of ${formatGb(planSettings.monthlyLimitGb)} limit"
                    else -> "$usagePercent% of ${formatGb(planSettings.monthlyLimitGb)} limit · Day ${planSettings.cycleStartDay} cycle"
                }

                HorizontalDivider(color = MaterialTheme.colorScheme.outline)

                LinearProgressIndicator(
                    progress = { usageRatio.coerceIn(0f, 1f) },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(8.dp),
                    color = barColor,
                    trackColor = MaterialTheme.colorScheme.surfaceVariant,
                    strokeCap = StrokeCap.Round
                )

                Text(
                    text = statusText,
                    style = MaterialTheme.typography.labelMedium,
                    color = if (isOver) MaterialTheme.colorScheme.error else if (isWarning) WarningAmber else MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@Composable
private fun SectionHeading(title: String, meta: String) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 2.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.onBackground
        )
        Text(
            text = meta,
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}

@Composable
private fun EmptyRowCard(message: String) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
    ) {
        Text(
            text = message,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
            modifier = Modifier
                .fillMaxWidth()
                .padding(24.dp)
        )
    }
}

@Composable
private fun AppUsageRow(item: AppUsageItem, maxBytes: Long) {
    val ratio = (item.totalBytes.toFloat() / maxBytes.toFloat()).coerceIn(0f, 1f)
    Surface(color = MaterialTheme.colorScheme.surface) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = item.appName,
                        style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium),
                        color = MaterialTheme.colorScheme.onSurface,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = "↓ ${formatBytes(item.rxBytes)} · ↑ ${formatBytes(item.txBytes)}",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Spacer(Modifier.width(12.dp))
                Text(
                    text = formatBytes(item.totalBytes),
                    style = MaterialTheme.typography.titleMedium.copy(
                        fontFamily = FontFamily.Monospace,
                        fontFeatureSettings = "tnum"
                    ),
                    color = MaterialTheme.colorScheme.onSurface,
                    textAlign = TextAlign.End
                )
            }

            LinearProgressIndicator(
                progress = { ratio },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(4.dp),
                color = MaterialTheme.colorScheme.primary,
                trackColor = MaterialTheme.colorScheme.surfaceVariant,
                strokeCap = StrokeCap.Round
            )
        }
    }
}

@Composable
private fun DailyUsageRow(item: DailyUsageItem, maxBytes: Long) {
    val ratio = (item.totalBytes.toFloat() / maxBytes.toFloat()).coerceIn(0f, 1f)
    Surface(color = MaterialTheme.colorScheme.surface) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = item.label,
                    style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.Medium),
                    color = MaterialTheme.colorScheme.onSurface,
                    modifier = Modifier.weight(1f)
                )
                Text(
                    text = formatBytes(item.totalBytes),
                    style = MaterialTheme.typography.titleMedium.copy(
                        fontFamily = FontFamily.Monospace,
                        fontFeatureSettings = "tnum"
                    ),
                    color = MaterialTheme.colorScheme.onSurface
                )
            }

            LinearProgressIndicator(
                progress = { ratio },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(4.dp),
                color = MaterialTheme.colorScheme.primary,
                trackColor = MaterialTheme.colorScheme.surfaceVariant,
                strokeCap = StrokeCap.Round
            )
        }
    }
}

@Composable
private fun PlanSettingsDialog(
    initial: PlanSettings,
    onDismiss: () -> Unit,
    onSave: (Double, Int, Int) -> Unit
) {
    var limitInput by remember(initial) { mutableStateOf(formatGbPlain(initial.monthlyLimitGb)) }
    var cycleDayInput by remember(initial) { mutableStateOf(initial.cycleStartDay.toString()) }
    var warningInput by remember(initial) { mutableStateOf(initial.warningPercent.toString()) }
    var errorText by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Plan settings") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedTextField(
                    value = limitInput,
                    onValueChange = { limitInput = it; errorText = null },
                    label = { Text("Monthly data limit (GB)") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = cycleDayInput,
                    onValueChange = { cycleDayInput = it; errorText = null },
                    label = { Text("Billing cycle start day (1–28)") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = warningInput,
                    onValueChange = { warningInput = it; errorText = null },
                    label = { Text("Warning threshold (%)") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth()
                )
                errorText?.let { msg ->
                    Text(
                        text = msg,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.error
                    )
                }
            }
        },
        confirmButton = {
            TextButton(
                onClick = {
                    val limit = limitInput.trim().toDoubleOrNull()
                    val cycleDay = cycleDayInput.trim().toIntOrNull()
                    val warning = warningInput.trim().toIntOrNull()
                    when {
                        limit == null || !limit.isFinite() || limit <= 0.0 -> {
                            errorText = "Enter a valid data limit in GB."
                        }
                        cycleDay == null || cycleDay !in 1..28 -> {
                            errorText = "Cycle start day must be between 1 and 28."
                        }
                        warning == null || warning !in 10..100 -> {
                            errorText = "Warning threshold must be between 10 and 100%."
                        }
                        else -> onSave(limit, cycleDay, warning)
                    }
                }
            ) {
                Text("Save")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel")
            }
        }
    )
}

private fun formatGb(gb: Double): String {
    return if (gb % 1.0 == 0.0) "${gb.toInt()} GB" else "${"%.1f".format(gb)} GB"
}

private fun formatGbPlain(gb: Double): String {
    return if (gb % 1.0 == 0.0) gb.toInt().toString() else gb.toString()
}

private fun openUsageAccessSettings(context: Context) {
    val specificIntent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
        data = Uri.parse("package:${context.packageName}")
    }
    val generalIntent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
    runCatching { context.startActivity(specificIntent) }
        .onFailure { context.startActivity(generalIntent) }
}
