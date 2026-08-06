package com.svtl.call

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "call_logs")
data class CallEntity(

    @PrimaryKey(autoGenerate = true)
    val localId: Int = 0,
    val callLogId: Long,
    val uniqueId: String, 

    val contactName: String?, 

    val number: String,
    val type: Int,

    val startTime: Long,
    val endTime: Long,
    val duration: Long,

    val latitude: Double = 0.0,   // <-- NEW
    val longitude: Double = 0.0,  // <-- NEW

    val synced: Boolean = false
)
