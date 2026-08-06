package com.svtl.call

import android.content.Context
import android.provider.CallLog
import android.util.Log
import androidx.work.Worker
import androidx.work.WorkerParameters
import com.svtl.location.AppDatabase
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID
import org.json.JSONArray
import org.json.JSONObject
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody

class SyncWorker(
    context: Context,
    params: WorkerParameters
) : Worker(context, params) {

    private val client = OkHttpClient()

    private fun extractCountryCode(number: String?): String {
        if (number.isNullOrBlank()) return ""
        val trimmed = number.trim()
        if (!trimmed.startsWith("+")) {
            val digitsOnly = trimmed.filter { it.isDigit() }
            return if (digitsOnly.length == 10) "+91" else ""
        }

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

    private fun toApiUuid(rawId: String): String {
        return try {
            UUID.fromString(rawId).toString()
        } catch (_: Exception) {
            UUID.nameUUIDFromBytes(rawId.toByteArray(Charsets.UTF_8)).toString()
        }
    }

    override fun doWork(): Result {
        val db = AppDatabase.get(applicationContext)
        val calls = db.callDao().unsynced()

        if (calls.isEmpty()) {
            Log.d("CALL_APP", "No offline calls to sync")
            return Result.success()
        }

        val prefs = applicationContext.getSharedPreferences("bisco_prefs", Context.MODE_PRIVATE)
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

      val request = Request.Builder()
    .url("https://testsvtl.biztechnovations.com/callyzer")
    .addHeader("Content-Type", "application/json")
    .addHeader("Accept", "application/json")
    .post(json.toRequestBody("application/json".toMediaType()))
    .build()

        return try {
            val response = client.newCall(request).execute()
            if (response.isSuccessful) {
                calls.forEach { db.callDao().markSynced(it.localId) }
                Log.d("CALL_APP", "Synced ${calls.size} call(s) from worker")
                response.close()
                Result.success()
            } else {
                Log.e("CALL_APP", "API error ${response.code} in worker")
                response.close()
                Result.retry()
            }
        } catch (e: Exception) {
            Log.e("CALL_APP", "Worker sync failed: ${e.message}")
            Result.retry()
        }
    }

    private fun mapCallType(type: Int, duration: Long): String {
        return when (type) {
            CallLog.Calls.OUTGOING_TYPE -> "OUTGOING"
            CallLog.Calls.INCOMING_TYPE -> "INCOMING"
            CallLog.Calls.MISSED_TYPE -> "MISSED"
            else -> "REJECTED"
        }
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
}
