package com.example.datatracker.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface TrackerDao {
    @Query("SELECT * FROM plan_settings WHERE id = 1")
    fun observePlanSettings(): Flow<PlanSettings?>

    @Query("SELECT * FROM plan_settings WHERE id = 1")
    suspend fun getPlanSettings(): PlanSettings?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun savePlanSettings(settings: PlanSettings)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveSnapshots(snapshots: List<UsageSnapshot>)

    @Query("SELECT * FROM usage_snapshots ORDER BY date_key DESC LIMIT 60")
    fun observeSnapshots(): Flow<List<UsageSnapshot>>
}
