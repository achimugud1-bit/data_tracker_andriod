package com.example.datatracker

import android.app.Application
import com.example.datatracker.data.DataUsageRepository
import com.example.datatracker.data.TrackerDatabase

class DataTrackerApplication : Application() {
    val database: TrackerDatabase by lazy { TrackerDatabase.getInstance(this) }
    val repository: DataUsageRepository by lazy {
        DataUsageRepository(this, database.trackerDao())
    }
}
