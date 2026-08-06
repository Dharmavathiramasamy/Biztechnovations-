package com.svtl.location

import android.Manifest
import android.app.*
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.location.LocationManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.*
import android.util.Log
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import com.svtl.AndroidDataEvents
import com.google.android.gms.location.*
import kotlinx.coroutines.*
import okhttp3.*
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException
import java.text.SimpleDateFormat
import java.util.*


class LocationService : Service() {

    companion object {
        const val ACTION_START = "START_LOCATION_SERVICE"
        const val ACTION_STOP = "STOP_LOCATION_SERVICE"
        const val TAG = "LocationService"
        var lastKnownLat: Double? = null
        var lastKnownLng: Double? = null
    }

    private lateinit var fusedClient: FusedLocationProviderClient
    private lateinit var locationCallback: LocationCallback
    private lateinit var networkReceiver: BroadcastReceiver
    private val client = OkHttpClient()

    private var lastLat: Double? = null
    private var lastLng: Double? = null
    private var offlineTickerJob: Job? = null
    private var lastSavedAtMs: Long = 0L
    private var isTrackingStarted = false

    private fun getTrackingEndpoint(): String {
        val prefs = getSharedPreferences("bisco_prefs", Context.MODE_PRIVATE)
        val savedServer = prefs.getString("server_url", null)?.trim()?.trimEnd('/')
        val server = savedServer?.takeIf { it.isNotEmpty() }
            ?: "https://testserver.biztechnovations.com"
        return "$server/mobilelocation"
    }

override fun onCreate() {
    super.onCreate()
    Log.d(TAG, "SERVICE CREATED - Initializing Location Service")

    startForeground(101, createNotification())
    fusedClient = LocationServices.getFusedLocationProviderClient(this)
    initCallback()
    registerNetworkReceiver()
}

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                Log.d(TAG, "🛑 SERVICE STOP REQUESTED - User logged out")
                stopSelf()
                return START_NOT_STICKY
            }
            ACTION_START -> {
                Log.d(TAG, "▶️ SERVICE START REQUESTED - User logged in")
                if (hasPermission()) {
                    Log.d(TAG, "✅ Location permission granted - Starting updates")
                    startLocationUpdates()
                    startOfflineTicker()
                } else {
                    Log.e(TAG, "❌ Location permission denied - Stopping service")
                    stopSelf()
                }
            }
        }
        return START_STICKY
    }

    private fun hasPermission(): Boolean {
        return ActivityCompat.checkSelfPermission(
            this,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
    }

    @Suppress("DEPRECATION")
    private fun startLocationUpdates() {
        if (isTrackingStarted) {
            Log.d(TAG, "Location updates already running")
            return
        }

        val request = LocationRequest.create().apply {
            interval = 60_000
            fastestInterval = 60_000
            priority = LocationRequest.PRIORITY_HIGH_ACCURACY
        }
        Log.d(TAG, "📍 Location updates started (interval: 60s, fastest: 30s)")
        fusedClient.requestLocationUpdates(request, locationCallback, Looper.getMainLooper())
        isTrackingStarted = true
    }

    private fun initCallback() {
        locationCallback = object : LocationCallback() {
            override fun onLocationResult(result: LocationResult) {
                // 🔔 IMMEDIATELY dismiss "Location disabled" notification when fresh location is received
                cancelStatusNotification(302)

                val loc = result.lastLocation ?: return
                lastLat = loc.latitude
                lastLng = loc.longitude

                lastKnownLat = loc.latitude
                lastKnownLng = loc.longitude

                saveLastLocation(loc.latitude, loc.longitude)


                Log.d(TAG, "📍 NEW LOCATION RECEIVED")
                Log.d(TAG, "   Latitude: ${loc.latitude}")
                Log.d(TAG, "   Longitude: ${loc.longitude}")
                Log.d(TAG, "   Accuracy: ${loc.accuracy}m")
                Log.d(TAG, "   Time: ${SimpleDateFormat("HH:mm:ss", Locale.getDefault()).format(Date(loc.time))}")
                sendOrStoreLocation(loc.latitude, loc.longitude)
            }
        }
    }

  private fun sendOrStoreLocation(lat: Double, lng: Double) {
    val now = System.currentTimeMillis()
    synchronized(this) {
        if (now - lastSavedAtMs < 55_000) {
            Log.d(TAG, "Skipping duplicate location save within 1 minute window")
            return
        }
        lastSavedAtMs = now
    }

    val prefs = getSharedPreferences("bisco_prefs", Context.MODE_PRIVATE)
    val userId = prefs.getString("user_id", "0") ?: "0"
    val mobileNumber = prefs.getString("mobile_number", "") ?: ""
    val fcmToken = prefs.getString("fcmToken", "") ?: ""
    val imei = prefs.getString("imei", "") ?: ""
    val sessionId = prefs.getString("session_id", "") ?: ""

    if (userId.isEmpty() || sessionId.isEmpty()) {
        Log.e(TAG, "USER LOGGED OUT - Stopping service")
        stopSelf()
        return
    }

    val dateTime = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.getDefault()).format(Date(now))

    CoroutineScope(Dispatchers.IO).launch {
        try {
            val queueId = AppDatabase.get(this@LocationService)
                .locationDao()
                .insert(
                    LocationEntity(
                        latitude = lat,
                        longitude = lng,
                        datetime = dateTime,
                        mobile = mobileNumber,
                        timestamp = now,
                        fcm = fcmToken,
                        imei = imei
                    )
                ).toInt()

            Log.d(TAG, "Location saved to DB (queueId=$queueId)")
            AndroidDataEvents.emitDataChanged(
                type = "location_inserted",
                queueId = queueId,
                lat = lat,
                lng = lng
            )

            if (isInternetAvailable()) {
                Log.d(TAG, "Internet ON -> sending to API (queueId=$queueId)")
                sendLocationToApi(lat, lng, dateTime, mobileNumber, fcmToken, imei, queueId)
            } else {
                val totalCount = AppDatabase.get(this@LocationService)
    .locationDao()
    .getCount()

Log.d(TAG, "📴 INTERNET OFF")
Log.d(TAG, "   ➜ Location stored locally (queueId=$queueId)")
Log.d(TAG, "   ➜ Total offline stored locations: $totalCount")
            }
        } catch (e: Exception) {
            Log.e(TAG, "DB save failed: ${e.message}")
        }
    }
}

    private fun sendLocationToApi(
        lat: Double,
        lng: Double,
        dateTime: String,
        mobileNumber: String,
        fcmToken: String,
        imei: String,
        queuedLocationId: Int? = null
    ) {
        Log.d(TAG, "API REQUEST INITIATED")
        val endpoint = getTrackingEndpoint()
        Log.d(TAG, "   Endpoint: $endpoint")
        Log.d(TAG, "   Method: POST")
        Log.d(TAG, "REQUEST PAYLOAD:")
        Log.d(TAG, "   Latitude: $lat")
        Log.d(TAG, "   Longitude: $lng")
        Log.d(TAG, "   DateTime: $dateTime")
        Log.d(TAG, "   Mobile: $mobileNumber")
        Log.d(TAG, "   FCM Token: ${if (fcmToken.isNotEmpty()) "${fcmToken.take(20)}..." else "N/A"}")
        Log.d(TAG, "   IMEI: $imei")

        val json = """
            {
              "jsonrpc":"2.0",
              "method":"call",
              "params": {
                "model":"user.location.tracking",
                "method":"create",
                "args":[{
                  "latitude":"$lat",
                  "longitude":"$lng",
                  "track_datetime":"$dateTime",
                  "mobile_fcm_device_token":"$fcmToken",
                  "mobile_number":"$mobileNumber",
                  "mobile_imenumber":"$imei"
                }],
                "kwargs":{},
                "context":{}
              },
              "id": ${System.currentTimeMillis()}
            }
        """.trimIndent()

        val body = json.toRequestBody("application/json".toMediaType())
        val request = Request.Builder()
            .url(endpoint)
            .addHeader("Content-Type", "application/json")
            .addHeader("User-Agent", "Android")
            .post(body)
            .build()

        Log.d(TAG, "Sending API request...")

        client.newCall(request).enqueue(object : Callback {
            override fun onFailure(call: Call, e: IOException) {
                Log.e(TAG, "API REQUEST FAILED")
                Log.e(TAG, "   Error: ${e.message}")
                Log.e(TAG, "   Exception Type: ${e.javaClass.simpleName}")
                Log.e(TAG, "   Location: LAT=$lat, LNG=$lng")
                if (queuedLocationId != null) {
                    Log.d(TAG, "Queue item retained for retry (queueId=$queuedLocationId)")
                }
            }

            override fun onResponse(call: Call, response: Response) {
                val responseBody = response.body?.string() ?: "empty"

                if (response.isSuccessful) {
                    Log.d(TAG, "API REQUEST SUCCESSFUL")
                } else {
                    Log.e(TAG, "API REQUEST COMPLETED WITH ERROR")
                }
                Log.d(TAG, "API RESPONSE:")
                Log.d(TAG, "   Status Code: ${response.code}")
                Log.d(TAG, "   Status Message: ${response.message}")
                Log.d(TAG, "   Protocol: ${response.protocol}")
                Log.d(TAG, "RESPONSE BODY:")
                Log.d(TAG, responseBody)

                response.close()

                if (response.isSuccessful && queuedLocationId != null) {
                    CoroutineScope(Dispatchers.IO).launch {
                        AppDatabase.get(this@LocationService).locationDao().delete(queuedLocationId)
                        Log.d(TAG, "Deleted synced queue item (queueId=$queuedLocationId)")
                    }
                }
            }
        })
    }

    private fun syncOfflineLocations() {
        CoroutineScope(Dispatchers.IO).launch {
            val dao = AppDatabase.get(this@LocationService).locationDao()
            val savedLocations = dao.getAll()
            
            if (savedLocations.isEmpty()) {
                Log.d(TAG, "ℹ️ No offline locations to sync")
                return@launch
            }

            Log.d(TAG, "🔄 SYNCING OFFLINE LOCATIONS")
            Log.d(TAG, "   Total locations to sync: ${savedLocations.size}")
Log.d(TAG, "🌐 INTERNET AVAILABLE - STARTING SYNC")
Log.d(TAG, "   ➜ Total offline locations found: ${savedLocations.size}")

            savedLocations.forEachIndexed { index, loc ->
                Log.d(TAG, "📍 Location ${index + 1}:")
                Log.d(TAG, "   LAT: ${loc.latitude}, LNG: ${loc.longitude}")
                Log.d(TAG, "   Time: ${loc.datetime}")
            }

            val argsArray = savedLocations.joinToString(",") { loc ->
                """
                {
                  "latitude":"${loc.latitude}",
                  "longitude":"${loc.longitude}",
                  "track_datetime":"${loc.datetime}",
                  "mobile_fcm_device_token":"${loc.fcm}",
                  "mobile_number":"${loc.mobile}",
                  "mobile_imenumber":"${loc.imei}"
                }
                """.trimIndent()
            }

            val json = """
                {
                  "jsonrpc":"2.0",
                  "method":"call",
                  "params":{
                    "model":"user.location.tracking",
                    "method":"create",
                    "args":[$argsArray],
                    "kwargs":{},
                    "context":{}
                  },
                  "id": ${System.currentTimeMillis()}
                }
            """.trimIndent()

            val body = json.toRequestBody("application/json".toMediaType())
            val endpoint = getTrackingEndpoint()
            val request = Request.Builder()
                .url(endpoint)
                .addHeader("Content-Type", "application/json")
                .addHeader("User-Agent", "Android")
                .post(body)
                .build()

            Log.d(TAG, "⏳ Sending batch sync request...")

            client.newCall(request).enqueue(object : Callback {
                override fun onFailure(call: Call, e: IOException) {
                    Log.e(TAG, "❌ OFFLINE SYNC FAILED")
                    Log.e(TAG, "   Error: ${e.message}")
                    Log.e(TAG, "   Locations remain in local database")
                    Log.e(TAG, "   Will retry on next network connection")
                }

                override fun onResponse(call: Call, response: Response) {
                    val responseBody = response.body?.string() ?: "empty"
                    
                    if (response.isSuccessful) {
                        Log.d(TAG, "✅ OFFLINE SYNC SUCCESSFUL")
                    } else {
                        Log.e(TAG, "⚠️ OFFLINE SYNC COMPLETED WITH ERROR")
                    }
                    Log.d(TAG, "📥 SYNC RESPONSE:")
                    Log.d(TAG, "   Status Code: ${response.code}")
                    Log.d(TAG, "   Status Message: ${response.message}")
                    Log.d(TAG, "📄 RESPONSE BODY:")
                    Log.d(TAG, responseBody)
                    
                    response.close()
                    
                    if (response.isSuccessful) {
                        CoroutineScope(Dispatchers.IO).launch {
                            savedLocations.forEach { dao.delete(it.id) }
                           val remaining = dao.getCount()

Log.d(TAG, "✅ OFFLINE SYNC COMPLETED")
Log.d(TAG, "   ➜ Sent to backend: ${savedLocations.size}")
Log.d(TAG, "   ➜ Remaining in local DB: $remaining")

                        }
                    }
                }
            })
        }
    }

    private fun registerNetworkReceiver() {
        Log.d(TAG, "📡 Network receiver registered")
        networkReceiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context?, intent: Intent?) {
                if (isInternetAvailable()) {
                    Log.d(TAG, "🌐 INTERNET CONNECTION RESTORED")
                    Log.d(TAG, "   Status: ONLINE")
                    Log.d(TAG, "   Action: Syncing offline locations")
                    
                    syncOfflineLocations()
                } else {
                    Log.w(TAG, "🌐 Network change detected but still offline")
                }
            }
        }
        val filter = IntentFilter(ConnectivityManager.CONNECTIVITY_ACTION)
        registerReceiver(networkReceiver, filter)
    }

    private fun startOfflineTicker() {
        if (offlineTickerJob?.isActive == true) {
            Log.d(TAG, "Offline ticker already running")
            return
        }

        Log.d(TAG, "⏰ Offline ticker started (60 second intervals)")
        offlineTickerJob = CoroutineScope(Dispatchers.Default).launch {
            while (isActive) {
                try {
                    // 🔍 CHECK LOCATION STATUS FIRST
                    if (!isLocationEnabled()) {
                        val currentTime = SimpleDateFormat("HH:mm:ss", Locale.getDefault()).format(Date())
                        
                        Log.w(TAG, "⚠️ LOCATION SERVICES DISABLED [$currentTime]")
                        Log.w(TAG, "   GPS Provider: ${isGPSEnabled()}")
                        Log.w(TAG, "   Network Provider: ${isNetworkLocationEnabled()}")
                        Log.w(TAG, "   Status: Cannot track location")
                        Log.w(TAG, "   ⚠️ PLEASE ENABLE LOCATION SERVICES")
                        
                        showStatusNotification(
                            302,
                            "Svtl - Location Disabled",
                            "Please enable location "
                        )
                        Log.d(TAG, "🔔 Notification updated: 'Location disabled' [$currentTime]")
                        
                        delay(60_000)
                        continue
                    }
                    
                    // Location is enabled, dismiss notification if showing
                    cancelStatusNotification(302)
                    Log.d(TAG, "✅ Location services enabled - notification dismissed")
                    
                    // Now try to get location
                    fusedClient.lastLocation.addOnSuccessListener { location ->
                        if (location != null) {
                            val lat = location.latitude
                            val lng = location.longitude
                            lastLat = lat
                            lastLng = lng
                            sendOrStoreLocation(lat, lng)
                            Log.d(TAG, "⏰ Offline ticker: Fresh location stored (LAT=$lat, LNG=$lng)")
                        } else {
                            // Use last known coordinates as fallback
                            val lat = lastLat
                            val lng = lastLng
                            if (lat != null && lng != null) {
                                sendOrStoreLocation(lat, lng)
                                Log.d(TAG, "⏰ Offline ticker: Using last known location (LAT=$lat, LNG=$lng)")
                                Log.w(TAG, "⚠️ WARNING: Using stale location data - waiting for fresh GPS fix")
                            } else {
                                Log.w(TAG, "⏰ Offline ticker: No location available (waiting for GPS fix)")
                            }
                        }
                    }.addOnFailureListener {
                        Log.e(TAG, "❌ Failed to get last location: ${it.message}")
                    }
                } catch (e: Exception) {
                    Log.e(TAG, "❌ Offline ticker exception: ${e.message}")
                }

                delay(60_000)
            }
        }
    }

    private fun createNotification(): Notification {
        val channelId = "location_channel"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "Location Tracking",
                NotificationManager.IMPORTANCE_LOW
            )
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
            Log.d(TAG, "📢 Notification channel created: location_channel")
        }
        return NotificationCompat.Builder(this, channelId)
            .setContentTitle("Svtl")
            .setContentText(" ")
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .build()
    }

    private fun isInternetAvailable(): Boolean {
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val network = cm.activeNetwork ?: return false
        val capabilities = cm.getNetworkCapabilities(network) ?: return false
        return capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun showStatusNotification(id: Int, title: String, message: String) {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel("status_channel", "Tracking Status", NotificationManager.IMPORTANCE_HIGH)
            manager.createNotificationChannel(channel)
        }
        val notification = NotificationCompat.Builder(this, "status_channel")
            .setSmallIcon(android.R.drawable.stat_notify_error)
            .setContentTitle(title)
            .setContentText(message)
            .setStyle(NotificationCompat.BigTextStyle().bigText(message))
            .setOngoing(true)
            .build()
        manager.notify(id, notification)
        
        Log.d(TAG, "🔔 Status notification shown:")
        Log.d(TAG, "   ID: $id")
        Log.d(TAG, "   Title: $title")
        Log.d(TAG, "   Message: $message")
    }

    private fun cancelStatusNotification(id: Int) {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.cancel(id)
        Log.d(TAG, "🔕 Status notification cancelled (ID: $id)")
    }

    private fun isLocationEnabled(): Boolean {
        val locationManager = getSystemService(Context.LOCATION_SERVICE) as LocationManager
        return locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER) ||
               locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
    }

    private fun isGPSEnabled(): Boolean {
        val locationManager = getSystemService(Context.LOCATION_SERVICE) as LocationManager
        return locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)
    }

    private fun isNetworkLocationEnabled(): Boolean {
        val locationManager = getSystemService(Context.LOCATION_SERVICE) as LocationManager
        return locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
    }

    private fun saveLastLocation(lat: Double, lng: Double) {
    val prefs = getSharedPreferences("call_location_prefs", Context.MODE_PRIVATE)
    prefs.edit()
        .putFloat("last_lat", lat.toFloat())
        .putFloat("last_lng", lng.toFloat())
        .apply()

    Log.d(TAG, "💾 Saved last location for call")
}


    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        Log.d(TAG, "🛑 SERVICE DESTROYED")
        Log.d(TAG, "   Cleaning up resources...")
        
        fusedClient.removeLocationUpdates(locationCallback)
        isTrackingStarted = false
        Log.d(TAG, "✅ Location updates stopped")
        
        offlineTickerJob?.cancel()
        Log.d(TAG, "✅ Offline ticker cancelled")
        
        unregisterReceiver(networkReceiver)
        Log.d(TAG, "✅ Network receiver unregistered")
        
        super.onDestroy()
    }
}
 
