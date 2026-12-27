package com.example.datatracker.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.datatracker.data.DataEntry
import com.example.datatracker.data.DataEntryDao
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class TrackerUiState(
    val entries: List<DataEntry> = emptyList(),
    val labelInput: String = "",
    val valueInput: String = "",
    val selectedTimestampMillis: Long = System.currentTimeMillis(),
    val labelError: String? = null,
    val valueError: String? = null
)

sealed interface TrackerEvent {
    data object EntrySaved : TrackerEvent
    data class EntryDeleted(val entry: DataEntry) : TrackerEvent
}

class TrackerViewModel(
    private val dao: DataEntryDao
) : ViewModel() {

    private val _uiState = MutableStateFlow(TrackerUiState())
    val uiState: StateFlow<TrackerUiState> = _uiState.asStateFlow()

    private val _events = MutableSharedFlow<TrackerEvent>(extraBufferCapacity = 4)
    val events: SharedFlow<TrackerEvent> = _events.asSharedFlow()

    init {
        viewModelScope.launch {
            dao.observeAll().collect { entries ->
                _uiState.update { it.copy(entries = entries) }
            }
        }
    }

    fun onLabelChange(value: String) {
        _uiState.update { it.copy(labelInput = value, labelError = null) }
    }

    fun onValueChange(value: String) {
        _uiState.update { it.copy(valueInput = value, valueError = null) }
    }

    fun onTimestampChange(timestampMillis: Long) {
        _uiState.update { it.copy(selectedTimestampMillis = timestampMillis) }
    }

    fun saveEntry() {
        val current = _uiState.value
        val trimmedLabel = current.labelInput.trim()
        val parsedValue = current.valueInput.trim().toDoubleOrNull()

        val labelError = if (trimmedLabel.isEmpty()) "Enter a label." else null
        val valueError = if (parsedValue == null || !parsedValue.isFinite()) {
            "Enter a valid number."
        } else {
            null
        }

        if (labelError != null || valueError != null) {
            _uiState.update { it.copy(labelError = labelError, valueError = valueError) }
            return
        }

        val entry = DataEntry(
            label = trimmedLabel,
            value = parsedValue!!,
            timestampMillis = current.selectedTimestampMillis
        )

        viewModelScope.launch {
            dao.insert(entry)
            _uiState.update {
                it.copy(
                    labelInput = "",
                    valueInput = "",
                    selectedTimestampMillis = System.currentTimeMillis(),
                    labelError = null,
                    valueError = null
                )
            }
            _events.emit(TrackerEvent.EntrySaved)
        }
    }

    fun deleteEntry(entry: DataEntry) {
        viewModelScope.launch {
            dao.delete(entry)
            _events.emit(TrackerEvent.EntryDeleted(entry))
        }
    }

    fun restoreEntry(entry: DataEntry) {
        viewModelScope.launch {
            dao.insert(entry.copy(id = 0))
        }
    }

    class Factory(private val dao: DataEntryDao) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            if (modelClass.isAssignableFrom(TrackerViewModel::class.java)) {
                return TrackerViewModel(dao) as T
            }
            throw IllegalArgumentException("Unknown ViewModel class: ${modelClass.name}")
        }
    }
}
