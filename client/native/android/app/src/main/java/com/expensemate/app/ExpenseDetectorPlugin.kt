package com.expensemate.app

import android.content.Intent
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * Capacitor bridge exposing on-device notification detection to the web layer.
 *
 * JS contract (see client/src/services/detectionBridge.ts):
 *   getStatus()               -> DetectionRuntimeStatus
 *   requestPermission()       -> { granted: Boolean }
 *   setEnabled({ enabled })   -> DetectionRuntimeStatus
 *   getQueuedDetections()     -> { items: SanitizedDetection[] }
 *   ackDetection({ dedupeKey })
 *   clearLocalData()
 *   addListener('detection', cb)   // Capacitor built-in event mechanism
 */
@CapacitorPlugin(name = "ExpenseDetector")
class ExpenseDetectorPlugin : Plugin() {

    private lateinit var store: DetectionStore

    override fun load() {
        store = DetectionStore(context)

        // Relay live detections to JS while the app is in the foreground.
        DetectionEvents.register { detection ->
            val payload = detectionToJson(detection)
            notifyListeners("detection", payload)
        }
    }

    override fun handleOnDestroy() {
        DetectionEvents.unregister()
        super.handleOnDestroy()
    }

    @PluginMethod
    fun getStatus(call: PluginCall) {
        call.resolve(statusObject())
    }

    @PluginMethod
    fun requestPermission(call: PluginCall) {
        try {
            val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
        } catch (e: Exception) {
            // Some OEMs expose a different settings screen; fall back silently.
        }
        val result = JSObject()
        result.put("granted", hasNotificationAccess())
        call.resolve(result)
    }

    @PluginMethod
    fun setEnabled(call: PluginCall) {
        val enabled = call.getBoolean("enabled", false) ?: false
        if (enabled && !hasNotificationAccess()) {
            // Still toggle, but the status will report permission as missing.
            store.enabled = true
        } else {
            store.enabled = enabled
        }
        call.resolve(statusObject())
    }

    @PluginMethod
    fun getQueuedDetections(call: PluginCall) {
        val items = JSArray()
        store.getQueued().forEach { items.put(detectionToJson(it)) }
        val result = JSObject()
        result.put("items", items)
        call.resolve(result)
    }

    @PluginMethod
    fun ackDetection(call: PluginCall) {
        val dedupeKey = call.getString("dedupeKey")
        if (dedupeKey == null) {
            call.reject("dedupeKey is required")
            return
        }
        store.ack(dedupeKey)
        call.resolve()
    }

    @PluginMethod
    fun clearLocalData(call: PluginCall) {
        store.clear()
        call.resolve()
    }

    // ---- helpers ----------------------------------------------------------

    private fun hasNotificationAccess(): Boolean {
        val enabled = NotificationManagerCompat.getEnabledListenerPackages(context)
        return enabled.contains(context.packageName)
    }

    private fun statusObject(): JSObject {
        val obj = JSObject()
        obj.put("available", true)
        obj.put("enabled", store.enabled)
        obj.put("permissionGranted", hasNotificationAccess())
        obj.put("queuedCount", store.queueSize())
        return obj
    }

    private fun detectionToJson(d: DetectionParser.SanitizedDetection): JSObject = JSObject().apply {
        put("amount", d.amount)
        put("currency", d.currency)
        put("merchant", d.merchant)
        put("transactionDate", d.transactionDate)
        put("suggestedCategoryName", d.suggestedCategoryName)
        put("paymentMethod", d.paymentMethod)
        put("sourceApp", d.sourceApp)
        put("sourceAppLabel", d.sourceAppLabel)
        put("confidence", d.confidence)
        put("dedupeKey", d.dedupeKey)
        put("contentHash", d.contentHash)
        put("parserId", d.parserId)
    }
}
