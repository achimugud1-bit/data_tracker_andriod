package com.example.datatracker.data

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface DataEntryDao {
    @Query("SELECT * FROM data_entries ORDER BY timestamp_millis DESC, id DESC")
    fun observeAll(): Flow<List<DataEntry>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(entry: DataEntry): Long

    @Delete
    suspend fun delete(entry: DataEntry)
}
