package com.svtl.location

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.Query

@Dao
interface LocationDao {

    @Insert
    suspend fun insert(location: LocationEntity): Long

    @Query("SELECT * FROM location_queue ORDER BY timestamp ASC")
    suspend fun getAll(): List<LocationEntity>

    @Query("DELETE FROM location_queue WHERE id = :id")
    suspend fun delete(id: Int)

    @Query("SELECT * FROM location_queue ORDER BY timestamp DESC LIMIT 1")
    suspend fun getLastLocation(): LocationEntity?
  @Query("SELECT COUNT(*) FROM location_queue")
suspend fun getCount(): Int

    @Query("""
   SELECT * FROM location_queue
WHERE timestamp <= :callTime
ORDER BY timestamp DESC
LIMIT 1
""")
suspend fun getLocationBefore(callTime: Long): LocationEntity?

}
