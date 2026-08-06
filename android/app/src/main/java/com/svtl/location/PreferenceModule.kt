package com.svtl.location

import android.content.Context
import android.content.Intent
import android.util.Log
import com.facebook.react.bridge.*

class PreferenceModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val prefs =
        reactContext.getSharedPreferences("bisco_prefs", Context.MODE_PRIVATE)

    override fun getName() = "PreferenceModule"

    @ReactMethod
    fun setPrefs(map: ReadableMap, promise: Promise) {
        val editor = prefs.edit()
        val iterator = map.keySetIterator()

        while (iterator.hasNextKey()) {
            val key = iterator.nextKey()
            when (map.getType(key)) {
                ReadableType.String ->
                    editor.putString(key, map.getString(key))
                ReadableType.Number ->
                    editor.putString(key, map.getDouble(key).toString())
                ReadableType.Boolean ->
                    editor.putString(key, map.getBoolean(key).toString())
                else -> {}
            }
        }

        editor.apply()
        Log.d("PreferenceModule", "Prefs saved")
        promise.resolve(true)
    }

    @ReactMethod
    fun clearPrefs(promise: Promise) {
        prefs.edit().clear().apply()
        Log.d("PreferenceModule", "Prefs cleared")
        promise.resolve(true)
    }

    @ReactMethod
    fun startLocationService() {
        val intent = Intent(reactContext, LocationService::class.java)
        intent.action = LocationService.ACTION_START
        reactContext.startForegroundService(intent)
    }

    @ReactMethod
    fun stopLocationService() {
        val intent = Intent(reactContext, LocationService::class.java)
        intent.action = LocationService.ACTION_STOP
        reactContext.startService(intent)
    }
}
