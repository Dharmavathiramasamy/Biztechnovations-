package com.svtl.location

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "location_queue")
data class LocationEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Int = 0,
    val latitude: Double,
    val longitude: Double,
    val datetime: String,
    val mobile: String,
    val timestamp: Long,
    val fcm: String,
    val imei: String
)
