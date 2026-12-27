package com.example.datatracker.data

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "usage_snapshots")
data class UsageSnapshot(
    @PrimaryKey
    @ColumnInfo(name = "date_key")
    val dateKey: String,
    @ColumnInfo(name = "mobile_rx_bytes")
    val mobileRxBytes: Long,
    @ColumnInfo(name = "mobile_tx_bytes")
    val mobileTxBytes: Long,
    @ColumnInfo(name = "wifi_rx_bytes")
    val wifiRxBytes: Long,
    @ColumnInfo(name = "wifi_tx_bytes")
    val wifiTxBytes: Long,
    @ColumnInfo(name = "captured_at_millis")
    val capturedAtMillis: Long
)
