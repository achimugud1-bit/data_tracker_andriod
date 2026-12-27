package com.example.datatracker.data

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "plan_settings")
data class PlanSettings(
    @PrimaryKey
    val id: Int = 1,
    @ColumnInfo(name = "monthly_limit_gb")
    val monthlyLimitGb: Double = 10.0,
    @ColumnInfo(name = "cycle_start_day")
    val cycleStartDay: Int = 1,
    @ColumnInfo(name = "warning_percent")
    val warningPercent: Int = 80
)
