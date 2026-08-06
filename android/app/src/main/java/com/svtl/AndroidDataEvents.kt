package com.svtl

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.modules.core.DeviceEventManagerModule

object AndroidDataEvents {
    const val EVENT_ANDROID_DATA_CHANGED = "AndroidDataChanged"

    @Volatile
    private var reactContext: ReactApplicationContext? = null

    fun attach(context: ReactApplicationContext) {
        reactContext = context
    }

    fun emitDataChanged(
        type: String,
        callLocalId: Int? = null,
        queueId: Int? = null,
        lat: Double? = null,
        lng: Double? = null
    ) {
        val context = reactContext ?: return
        if (!context.hasActiveCatalystInstance()) return

        val payload = Arguments.createMap().apply {
            putString("type", type)
            putDouble("timestamp", System.currentTimeMillis().toDouble())
            if (callLocalId != null) putInt("callLocalId", callLocalId)
            if (queueId != null) putInt("queueId", queueId)
            if (lat != null) putDouble("latitude", lat)
            if (lng != null) putDouble("longitude", lng)
        }

        context
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit(EVENT_ANDROID_DATA_CHANGED, payload)
    }
}
