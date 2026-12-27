package com.example.datatracker.data

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "data_entries")
data class DataEntry(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0,
    val label: String,
    val value: Double,
    @ColumnInfo(name = "timestamp_millis")
    val timestampMillis: Long
)
