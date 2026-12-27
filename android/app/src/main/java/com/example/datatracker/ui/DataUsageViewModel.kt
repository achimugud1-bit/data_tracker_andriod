package com.example.datatracker.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.datatracker.data.ByteTotals
import com.example.datatracker.data.DataUsageRepository
import com.example.datatracker.data.NetworkFilter
import com.example.datatracker.data.PlanSettings
import com.example.datatracker.data.TimeRange
import com.example.datatracker.data.UsageReport
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class DataUsageUiState(
    val networkFilter: NetworkFilter = NetworkFilter.MOBILE,
    val timeRange: TimeRange = TimeRange.CYCLE,
    val planSettings: PlanSettings = PlanSettings(),
    val report: UsageReport = UsageReport(
        hasUsageAccess = false,
        startMillis = 0L,
        endMillis = 0L,
        totals = ByteTotals(),
        appBreakdown = emptyList(),
        dailyBreakdown = emptyList(),
        refreshedAtMillis = 0L
    ),
    val isLoading: Boolean = true,
    val showSettingsDialog: Boolean = false
)

class DataUsageViewModel(
    private val repository: DataUsageRepository
) : ViewModel() {

    private val _uiState = MutableStateFlow(DataUsageUiState())
    val uiState: StateFlow<DataUsageUiState> = _uiState.asStateFlow()

    private var refreshJob: Job? = null

    init {
        viewModelScope.launch {
            repository.observePlanSettings().collect { settings ->
                val prevCycleDay = _uiState.value.planSettings.cycleStartDay
                _uiState.update { it.copy(planSettings = settings) }
                if (prevCycleDay != settings.cycleStartDay || _uiState.value.report.refreshedAtMillis == 0L) {
                    refresh()
                }
            }
        }
    }

    fun selectNetworkFilter(filter: NetworkFilter) {
        if (_uiState.value.networkFilter == filter) return
        _uiState.update { it.copy(networkFilter = filter) }
        refresh()
    }

    fun selectTimeRange(range: TimeRange) {
        if (_uiState.value.timeRange == range) return
        _uiState.update { it.copy(timeRange = range) }
        refresh()
    }

    fun refresh() {
        refreshJob?.cancel()
        refreshJob = viewModelScope.launch {
            val current = _uiState.value
            _uiState.update { it.copy(isLoading = true) }
            val report = repository.loadUsageReport(
                networkFilter = current.networkFilter,
                timeRange = current.timeRange,
                cycleStartDay = current.planSettings.cycleStartDay
            )
            _uiState.update { it.copy(report = report, isLoading = false) }
        }
    }

    fun setSettingsDialogVisible(visible: Boolean) {
        _uiState.update { it.copy(showSettingsDialog = visible) }
    }

    fun savePlanSettings(limitGb: Double, cycleStartDay: Int, warningPercent: Int) {
        viewModelScope.launch {
            repository.savePlanSettings(
                PlanSettings(
                    id = 1,
                    monthlyLimitGb = limitGb,
                    cycleStartDay = cycleStartDay,
                    warningPercent = warningPercent
                )
            )
            _uiState.update { it.copy(showSettingsDialog = false) }
        }
    }

    class Factory(private val repository: DataUsageRepository) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            if (modelClass.isAssignableFrom(DataUsageViewModel::class.java)) {
                return DataUsageViewModel(repository) as T
            }
            throw IllegalArgumentException("Unknown ViewModel class: ${modelClass.name}")
        }
    }
}
