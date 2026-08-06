package com.svtl.call

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query

@Dao
interface CallDao {

    @Insert
    fun insert(call: CallEntity): Long

    @Query("SELECT * FROM call_logs WHERE synced = 0")
    fun unsynced(): List<CallEntity>

    @Query("SELECT COUNT(*) FROM call_logs WHERE callLogId = :callLogId")
    fun countByCallLogId(callLogId: Long): Int

    @Query("SELECT COUNT(*) FROM call_logs WHERE synced = 0")
    fun unsyncedCount(): Int

    @Query("DELETE FROM call_logs WHERE synced = 0")
    fun deleteUnsynced()

    @Query("UPDATE call_logs SET synced = 1 WHERE localId = :id")
    fun markSynced(id: Int)

    @Query("SELECT * FROM call_logs ORDER BY startTime DESC LIMIT :limit")
    fun recentWithLimit(limit: Int): List<CallEntity>
}
