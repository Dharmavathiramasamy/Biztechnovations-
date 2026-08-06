package com.svtl

import android.Manifest
import android.app.ActivityManager
import android.content.Context
import android.content.pm.PackageManager
import android.location.LocationManager
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.svtl.location.AppDatabase
import com.svtl.location.LocationService
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class AndroidDataModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private var listenersCount = 0

    init {
        AndroidDataEvents.attach(reactContext)
    }

    override fun getName(): String = "AndroidDataModule"

    @ReactMethod
    fun getCallHistoryWithLocation(limit: Int, promise: Promise) {
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val safeLimit = if (limit <= 0) 100 else limit
                val db = AppDatabase.get(reactContext)
                val calls = db.callDao().recentWithLimit(safeLimit)

                val arr = Arguments.createArray()
                calls.forEach { call ->
                    val map = Arguments.createMap()
                    map.putInt("localId", call.localId)
                    map.putDouble("callLogId", call.callLogId.toDouble())
                    map.putString("uniqueId", call.uniqueId)
                    map.putString("contactName", call.contactName ?: "Unknown")
                    map.putString("number", call.number)
                    map.putInt("type", call.type)
                    map.putDouble("startTime", call.startTime.toDouble())
                    map.putDouble("endTime", call.endTime.toDouble())
                    map.putDouble("duration", call.duration.toDouble())
                    map.putDouble("latitude", call.latitude)
                    map.putDouble("longitude", call.longitude)
                    map.putBoolean("synced", call.synced)
                    arr.pushMap(map)
                }

                promise.resolve(arr)
            } catch (e: Exception) {
                promise.reject("CALL_HISTORY_NATIVE_ERROR", e.message, e)
            }
        }
    }

    @ReactMethod
    fun getLocationServiceDetails(promise: Promise) {
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val locationManager =
                    reactContext.getSystemService(Context.LOCATION_SERVICE) as LocationManager
                val gpsEnabled = locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)
                val networkEnabled =
                    locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)

                val hasFinePermission =
                    ContextCompat.checkSelfPermission(
                        reactContext,
                        Manifest.permission.ACCESS_FINE_LOCATION
                    ) == PackageManager.PERMISSION_GRANTED

                val hasBackgroundPermission =
                    ContextCompat.checkSelfPermission(
                        reactContext,
                        Manifest.permission.ACCESS_BACKGROUND_LOCATION
                    ) == PackageManager.PERMISSION_GRANTED

                val locationPrefs =
                    reactContext.getSharedPreferences("call_location_prefs", Context.MODE_PRIVATE)

                val hasStored = locationPrefs.contains("last_lat") && locationPrefs.contains("last_lng")
                val prefsLat = if (hasStored) locationPrefs.getFloat("last_lat", 0f).toDouble() else null
                val prefsLng = if (hasStored) locationPrefs.getFloat("last_lng", 0f).toDouble() else null

                val db = AppDatabase.get(reactContext)
                val lastDbLocation = db.locationDao().getLastLocation()
                val locationQueueCount = db.locationDao().getCount()
                val pendingCallSyncCount = db.callDao().unsyncedCount()

                val details = Arguments.createMap()
                details.putBoolean("gpsEnabled", gpsEnabled)
                details.putBoolean("networkEnabled", networkEnabled)
                details.putBoolean("locationEnabled", gpsEnabled || networkEnabled)
                details.putBoolean("hasFinePermission", hasFinePermission)
                details.putBoolean("hasBackgroundPermission", hasBackgroundPermission)
                details.putBoolean(
                    "isLocationServiceRunning",
                    isServiceRunning(LocationService::class.java)
                )
                details.putInt("locationQueueCount", locationQueueCount)
                details.putInt("pendingCallSyncCount", pendingCallSyncCount)

                if (prefsLat != null && prefsLng != null) {
                    details.putDouble("lastLatFromPrefs", prefsLat)
                    details.putDouble("lastLngFromPrefs", prefsLng)
                } else {
                    details.putNull("lastLatFromPrefs")
                    details.putNull("lastLngFromPrefs")
                }

                if (lastDbLocation != null) {
                    details.putDouble("lastLatFromDb", lastDbLocation.latitude)
                    details.putDouble("lastLngFromDb", lastDbLocation.longitude)
                    details.putDouble("lastDbTimestamp", lastDbLocation.timestamp.toDouble())
                    details.putString("lastDbDatetime", lastDbLocation.datetime)
                } else {
                    details.putNull("lastLatFromDb")
                    details.putNull("lastLngFromDb")
                    details.putNull("lastDbTimestamp")
                    details.putNull("lastDbDatetime")
                }

                promise.resolve(details)
            } catch (e: Exception) {
                promise.reject("LOCATION_DETAILS_NATIVE_ERROR", e.message, e)
            }
        }
    }

    @ReactMethod
    fun addListener(eventName: String) {
        listenersCount += 1
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        listenersCount = (listenersCount - count).coerceAtLeast(0)
    }

    @Suppress("DEPRECATION")
    private fun isServiceRunning(serviceClass: Class<*>): Boolean {
        val activityManager =
            reactContext.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        return activityManager.getRunningServices(Integer.MAX_VALUE).any {
            it.service.className == serviceClass.name
        }
    }
}
