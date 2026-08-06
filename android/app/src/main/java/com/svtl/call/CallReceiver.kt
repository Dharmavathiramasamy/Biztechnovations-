package com.svtl.call

import android.Manifest
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Handler
import android.os.Looper
import android.provider.CallLog
import android.telephony.TelephonyManager
import android.util.Log
import androidx.core.app.ActivityCompat
import androidx.work.Constraints
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import com.svtl.location.AppDatabase
import com.svtl.AndroidDataEvents
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import java.io.IOException
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import okhttp3.Call
import okhttp3.Callback
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response

class CallReceiver : BroadcastReceiver() {

    private val client = OkHttpClient()
    private val cleanupPrefs = "call_cleanup_prefs"
    private val cleanupKey = "unsynced_cleared_once"

    private fun getLastProcessedDate(context: Context): Long {
        val prefs = context.getSharedPreferences("call_prefs", Context.MODE_PRIVATE)
        return prefs.getLong("last_date", 5L)
    }

    private fun generateUniqueId(): String {
        return UUID.randomUUID().toString()
    }

    private fun toApiUuid(rawId: String): String {
        return try {
            UUID.fromString(rawId).toString()
        } catch (_: Exception) {
            UUID.nameUUIDFromBytes(rawId.toByteArray(Charsets.UTF_8)).toString()
        }
    }

    private fun extractCountryCode(number: String?): String {
        if (number.isNullOrBlank()) return ""
        val trimmed = number.trim()
        if (!trimmed.startsWith("+")) return ""

        // Prefer common codes explicitly to avoid over-consuming digits.
        if (trimmed.startsWith("+91")) return "+91"
        if (trimmed.startsWith("+1")) return "+1"

        val digits = trimmed.drop(1).takeWhile { it.isDigit() }
        if (digits.isEmpty()) return ""

        val code = when {
            digits.length >= 3 -> digits.substring(0, 3)
            else -> digits
        }
        return "+$code"
    }

    private fun saveLastProcessedDate(context: Context, date: Long) {
        val prefs = context.getSharedPreferences("call_prefs", Context.MODE_PRIVATE)
        prefs.edit().putLong("last_date", date).apply()
    }

    private fun formatDuration(seconds: Long): String {
        val hours = seconds / 3600
        val minutes = (seconds % 3600) / 60
        val secs = seconds % 60
        return String.format("%02dh.%02dm.%02ds", hours, minutes, secs)
    }

    private fun getLastLocationFromPrefs(context: Context): Pair<Double?, Double?> {
        val prefs = context.getSharedPreferences("call_location_prefs", Context.MODE_PRIVATE)
        val lat = if (prefs.contains("last_lat")) prefs.getFloat("last_lat", 0f).toDouble() else null
        val lng = if (prefs.contains("last_lng")) prefs.getFloat("last_lng", 0f).toDouble() else null
        return Pair(lat, lng)
    }

    private fun saveLastLocationToPrefs(context: Context, lat: Double, lng: Double) {
        val prefs = context.getSharedPreferences("call_location_prefs", Context.MODE_PRIVATE)
        prefs.edit()
            .putFloat("last_lat", lat.toFloat())
            .putFloat("last_lng", lng.toFloat())
            .apply()
    }

    private fun refreshLastLocation(context: Context, onDone: () -> Unit) {
        val hasPermission = ActivityCompat.checkSelfPermission(
            context,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED

        if (!hasPermission) {
            Log.w("CALL_APP", "Location permission missing for refresh")
            onDone()
            return
        }

        val fusedClient: FusedLocationProviderClient =
            LocationServices.getFusedLocationProviderClient(context)

        val request = LocationRequest.create().apply {
            priority = LocationRequest.PRIORITY_HIGH_ACCURACY
            interval = 0
            fastestInterval = 0
            numUpdates = 1
        }

        val mainHandler = Handler(Looper.getMainLooper())
        var finished = false
        fun finishOnce() {
            if (finished) return
            finished = true
            onDone()
        }

        val fallbackToLastLocation = {
            fusedClient.lastLocation
                .addOnSuccessListener { lastLoc ->
                    if (lastLoc != null) {
                        val ageMs = System.currentTimeMillis() - lastLoc.time
                        saveLastLocationToPrefs(context, lastLoc.latitude, lastLoc.longitude)
                        Log.d(
                            "CALL_APP",
                            "Refreshed location (last, age=${ageMs}ms): ${lastLoc.latitude}, ${lastLoc.longitude}"
                        )
                    } else {
                        Log.w("CALL_APP", "Last location is null")
                    }
                }
                .addOnFailureListener { e2 ->
                    Log.e("CALL_APP", "Failed to fetch last location: ${e2.message}")
                }
                .addOnCompleteListener { finishOnce() }
        }

        val callback = object : LocationCallback() {
            override fun onLocationResult(result: LocationResult) {
                val loc = result.lastLocation
                if (loc != null) {
                    val ageMs = System.currentTimeMillis() - loc.time
                    saveLastLocationToPrefs(context, loc.latitude, loc.longitude)
                    Log.d(
                        "CALL_APP",
                        "Refreshed location (current, age=${ageMs}ms): ${loc.latitude}, ${loc.longitude}"
                    )
                } else {
                    Log.w("CALL_APP", "Current location is null")
                }
                fusedClient.removeLocationUpdates(this)
                finishOnce()
            }
        }

        fusedClient.requestLocationUpdates(request, callback, Looper.getMainLooper())
            .addOnFailureListener { e ->
                Log.e("CALL_APP", "Failed to request current location: ${e.message}")
                fallbackToLastLocation()
            }

        // Timeout: if no current location within 8s, fallback to lastLocation.
        mainHandler.postDelayed({
            if (!finished) {
                fusedClient.removeLocationUpdates(callback)
                Log.w("CALL_APP", "Current location timeout, using lastLocation")
                fallbackToLastLocation()
            }
        }, 8000)
    }

    private fun isInternetAvailable(context: Context): Boolean {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val network = cm.activeNetwork ?: return false
        val capabilities = cm.getNetworkCapabilities(network) ?: return false
        return capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun enqueueSyncWorker(context: Context) {
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()

        val request = OneTimeWorkRequestBuilder<SyncWorker>()
            .setConstraints(constraints)
            .addTag("call_sync")
            .build()

        WorkManager.getInstance(context)
            .enqueueUniqueWork("call_sync", ExistingWorkPolicy.KEEP, request)
    }

    private fun mapCallType(type: Int, duration: Long): String {
        return when (type) {
            CallLog.Calls.OUTGOING_TYPE -> {
                if (duration > 0) "OUTGOING" else "OUTGOING_NOT_ANSWERED"
            }
            CallLog.Calls.INCOMING_TYPE -> "INCOMING"
            CallLog.Calls.MISSED_TYPE -> "MISSED"
            else -> "REJECTED"
        }
    }

    private fun sendCallsBatchToApi(
        context: Context,
        calls: List<CallEntity>,
        db: AppDatabase
    ) {
        if (calls.isEmpty()) return

        val prefs = context.applicationContext.getSharedPreferences("bisco_prefs", Context.MODE_PRIVATE)
        val empName = prefs.getString("username", "") ?: ""
        val empCode = prefs.getString("user_id", "") ?: ""
        val rawEmpCountryCode = prefs.getString("emp_country_code", "") ?: ""
        val empNumber = prefs.getString("mobile_number", "") ?: ""
        val empTagsRaw = prefs.getString("emp_tags", "") ?: ""
        val empCountryCode =
            if (rawEmpCountryCode.isNotBlank()) rawEmpCountryCode else extractCountryCode(empNumber)

        val sdfDate = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault())
        val sdfTime = SimpleDateFormat("HH:mm:ss", Locale.getDefault())

        val callLogsArray = JSONArray()
        calls.forEach { call ->
            val callDate = sdfDate.format(Date(call.startTime))
            val callTime = sdfTime.format(Date(call.startTime))
            val apiId = toApiUuid(call.uniqueId)
            val callObj = JSONObject()
                .put("id", apiId)
                .put("client_name", call.contactName ?: "Unknown")
                .put("client_country_code", extractCountryCode(call.number))
                .put("client_number", call.number ?: "")
                .put("duration", call.duration.toString())
                .put("call_type", mapCallType(call.type, call.duration))
                .put("call_date", callDate)
                .put("call_time", callTime)
                .put("note", "")
                .put("latitude", call.latitude.toString())
                .put("longitude", call.longitude.toString())
            callLogsArray.put(callObj)
        }

        val empTagsArray = parseEmpTags(empTagsRaw)
        val payload = JSONArray().put(
            JSONObject()
                .put("emp_name", empName)
                .put("emp_code", empCode)
                .put("emp_country_code", empCountryCode)
                .put("emp_number", empNumber)
                .put("emp_tags", empTagsArray)
                .put("call_logs", callLogsArray)
        )
        val json = payload.toString()

Log.d("CALL_API_REQUEST", "Emp Name: $empName")
Log.d("CALL_API_REQUEST", "Emp Code: $empCode")
Log.d("CALL_API_REQUEST", "Emp Country Code: $empCountryCode")
Log.d("CALL_API_REQUEST", "Emp Number: $empNumber")
Log.d("CALL_API_REQUEST", "Emp Tags: ${empTagsArray}")
Log.d("CALL_API_REQUEST", "Request JSON:\n$json")
Log.d("CALL_API_REQUEST", "=========== API REQUEST END ===========")


       val request = Request.Builder()
    .url("https://testsvtl.biztechnovations.com/callyzer")
    .addHeader("Content-Type", "application/json")
    .addHeader("Accept", "application/json")
    .post(json.toRequestBody("application/json".toMediaType()))
    .build()
        Log.d("CALL_APP", "Sending ${calls.size} call(s) to API")

        client.newCall(request).enqueue(object : Callback {
            override fun onFailure(callReq: Call, e: IOException) {
                Log.e("CALL_APP", "Sync failed: ${e.message}")
            }

            override fun onResponse(callReq: Call, response: Response) {
                val responseBody = response.body?.string() ?: "empty"
                if (response.isSuccessful) {
                    Log.d("CALL_APP", "Synced ${calls.size} call(s)")
                    calls.forEach { db.callDao().markSynced(it.localId) }
                } else {
                    Log.e("CALL_APP", "API error ${response.code}")
                }
                Log.d("CALL_APP", "API response code: ${response.code}")
                Log.d("CALL_APP", "API response body: $responseBody")
                response.close()
            }
        })
    }

    private fun parseEmpTags(raw: String): JSONArray {
        if (raw.isBlank()) return JSONArray()
        val trimmed = raw.trim()
        return try {
            if (trimmed.startsWith("[")) {
                JSONArray(trimmed)
            } else {
                JSONArray().apply { put(trimmed) }
            }
        } catch (_: Exception) {
            JSONArray().apply { put(trimmed) }
        }
    }

    private fun syncUnsyncedCallsIfOnline(context: Context) {
        if (!isInternetAvailable(context)) return

        val db = AppDatabase.get(context)
        val calls = runBlocking(Dispatchers.IO) { db.callDao().unsynced() }

        if (calls.isEmpty()) return

        sendCallsBatchToApi(context, calls, db)
    }

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != TelephonyManager.ACTION_PHONE_STATE_CHANGED) return

        val state = intent.getStringExtra(TelephonyManager.EXTRA_STATE)

        when (state) {
            TelephonyManager.EXTRA_STATE_OFFHOOK -> {
                Log.d("CALL_APP", "CALL: OFFHOOK")
            }
            TelephonyManager.EXTRA_STATE_IDLE -> {
                Log.d("CALL_APP", "CALL: IDLE (ended)")

                val pendingResult = goAsync()
                refreshLastLocation(context) {
                    Handler(Looper.getMainLooper()).postDelayed({
                        fetchLastCallDetails(context)
                        pendingResult.finish()
                    }, 2000)
                }
            }
        }
    }

    private fun fetchLastCallDetails(context: Context) {
        Log.d("CALL_APP", "Reading CallLog...")

        val lastProcessedDate = getLastProcessedDate(context)
        var newestDate = lastProcessedDate

        val cleanupDone = context.getSharedPreferences(cleanupPrefs, Context.MODE_PRIVATE)
            .getBoolean(cleanupKey, false)
        if (!cleanupDone) {
            val db = AppDatabase.get(context)
            runBlocking(Dispatchers.IO) { db.callDao().deleteUnsynced() }
            context.getSharedPreferences(cleanupPrefs, Context.MODE_PRIVATE)
                .edit()
                .putBoolean(cleanupKey, true)
                .apply()
            Log.d("CALL_APP", "One-time cleanup: cleared all unsynced call logs")
        }

        val projection = arrayOf(
            CallLog.Calls._ID,
            CallLog.Calls.NUMBER,
            CallLog.Calls.CACHED_NAME,
            CallLog.Calls.TYPE,
            CallLog.Calls.DATE,
            CallLog.Calls.DURATION
        )

        val selection = "${CallLog.Calls.DATE} > ?"
        val selectionArgs = arrayOf(lastProcessedDate.toString())

        val cursor = context.contentResolver.query(
            CallLog.Calls.CONTENT_URI,
            projection,
            selection,
            selectionArgs,
            CallLog.Calls.DATE + " DESC"
        )

        var insertedAny = false

        cursor?.use {
            while (it.moveToNext()) {
                val callLogId = it.getLong(0)
                val number = it.getString(1)
                val contactName = it.getString(2)
                val type = it.getInt(3)
                val date = it.getLong(4)
                val duration = it.getLong(5)

                if (date > newestDate) {
                    newestDate = date
                }

                val endTime = date + duration * 1000

                val dateFormat = SimpleDateFormat("dd-MM-yyyy", Locale.getDefault())
                val timeFormat = SimpleDateFormat("hh:mm:ss a", Locale.getDefault())

                val callDate = dateFormat.format(Date(date))
                val startTime = timeFormat.format(Date(date))
                val endTimeFormatted = timeFormat.format(Date(endTime))

                val callType = when (type) {
                    CallLog.Calls.OUTGOING_TYPE -> {
                        if (duration > 0) "OUTGOING_ANSWERED"
                        else "OUTGOING_NOT_ANSWERED"
                    }
                    CallLog.Calls.INCOMING_TYPE -> "INCOMING"
                    CallLog.Calls.MISSED_TYPE -> "MISSED"
                    else -> "REJECTED"
                }

                val uniqueId = generateUniqueId()
                val db = AppDatabase.get(context)
                val existingCount = runBlocking(Dispatchers.IO) {
                    db.callDao().countByCallLogId(callLogId)
                }
                if (existingCount > 0) {
                    Log.d("CALL_APP", "Skipping duplicate callLogId: $callLogId")
                    continue
                }
                val lastLocation = runBlocking { db.locationDao().getLocationBefore(endTime) }

                val (prefsLat, prefsLng) = getLastLocationFromPrefs(context)
                val latitude = lastLocation?.latitude ?: prefsLat
                val longitude = lastLocation?.longitude ?: prefsLng

                Log.d("CALL_APP", "Latitude: $latitude, Longitude: $longitude")
                Log.d("CALL_APP", "Call Unique ID: $uniqueId")
                Log.d("CALL_APP", "CallLog ID: $callLogId")
                Log.d("CALL_APP", "Number: $number")
                Log.d("CALL_APP", "Type: $callType")
                Log.d("CALL_APP", "Date: $callDate")
                Log.d("CALL_APP", "Contact Name: ${contactName ?: "Unknown"}")
                Log.d("CALL_APP", "Start Time: $startTime")
                Log.d("CALL_APP", "End Time: $endTimeFormatted")
                Log.d("CALL_APP", "Duration: ${formatDuration(duration)}")

                val callEntity = CallEntity(
                    callLogId = callLogId,
                    uniqueId = uniqueId,
                    contactName = contactName,
                    number = number,
                    type = type,
                    startTime = date,
                    endTime = endTime,
                    duration = duration,
                    latitude = latitude ?: 0.0,
                    longitude = longitude ?: 0.0,
                    synced = false
                )

                val localId = runBlocking(Dispatchers.IO) {
                    db.callDao().insert(callEntity)
                }
                AndroidDataEvents.emitDataChanged(
                    type = "call_inserted",
                    callLocalId = localId.toInt()
                )
                insertedAny = true
            }
        }

        if (newestDate > lastProcessedDate) {
            saveLastProcessedDate(context, newestDate)
        }

        if (insertedAny) {
            if (isInternetAvailable(context)) {
                syncUnsyncedCallsIfOnline(context)
            } else {
                val db = AppDatabase.get(context)
                val pendingCount = runBlocking(Dispatchers.IO) { db.callDao().unsyncedCount() }
                Log.d("CALL_APP", "Offline. Pending unsynced calls: $pendingCount")
                enqueueSyncWorker(context)
            }
        }
    }
}
