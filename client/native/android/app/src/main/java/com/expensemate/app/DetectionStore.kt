package com.expensemate.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * Durable, on-device queue of sanitized detections awaiting upload.
 *
 * Only structured fields are persisted — never raw notification text. Records
 * are removed from the queue by [ack] only after the server has accepted them,
 * so a network failure or app restart never loses a detection.
 */
class DetectionStore(context: Context) {

    private val prefs =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    var enabled: Boolean
        get() = prefs.getBoolean(KEY_ENABLED, false)
        set(value) = prefs.edit().putBoolean(KEY_ENABLED, value).apply()

    /** Adds or replaces a queued detection (keyed on dedupeKey). */
    @Synchronized
    fun add(detection: DetectionParser.SanitizedDetection) {
        val queue = readQueue().toMutableList()
        queue.removeAll { it.dedupeKey == detection.dedupeKey }
        queue.add(detection)
        writeQueue(queue)
    }

    @Synchronized
    fun getQueued(): List<DetectionParser.SanitizedDetection> = readQueue()

    @Synchronized
    fun queueSize(): Int = readQueue().size

    @Synchronized
    fun ack(dedupeKey: String) {
        val queue = readQueue().toMutableList()
        queue.removeAll { it.dedupeKey == dedupeKey }
        writeQueue(queue)
    }

    @Synchronized
    fun clear() {
        prefs.edit().remove(KEY_QUEUE).apply()
    }

    // ---- serialization ----------------------------------------------------

    private fun readQueue(): List<DetectionParser.SanitizedDetection> {
        val raw = prefs.getString(KEY_QUEUE, null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            (0 until arr.length()).map { i -> fromJson(arr.getJSONObject(i)) }
        } catch (e: Exception) {
            emptyList()
        }
    }

    private fun writeQueue(queue: List<DetectionParser.SanitizedDetection>) {
        val arr = JSONArray()
        queue.forEach { arr.put(toJson(it)) }
        prefs.edit().putString(KEY_QUEUE, arr.toString()).apply()
    }

    private fun toJson(d: DetectionParser.SanitizedDetection): JSONObject = JSONObject().apply {
        put("amount", d.amount ?: JSONObject.NULL)
        put("currency", d.currency)
        put("merchant", d.merchant ?: JSONObject.NULL)
        put("transactionDate", d.transactionDate ?: JSONObject.NULL)
        put("suggestedCategoryName", d.suggestedCategoryName ?: JSONObject.NULL)
        put("paymentMethod", d.paymentMethod ?: JSONObject.NULL)
        put("sourceApp", d.sourceApp)
        put("sourceAppLabel", d.sourceAppLabel)
        put("confidence", d.confidence)
        put("dedupeKey", d.dedupeKey)
        put("contentHash", d.contentHash ?: JSONObject.NULL)
        put("parserId", d.parserId)
    }

    private fun fromJson(o: JSONObject): DetectionParser.SanitizedDetection =
        DetectionParser.SanitizedDetection(
            amount = if (o.isNull("amount")) null else o.getDouble("amount"),
            currency = o.optString("currency", "₹"),
            merchant = if (o.isNull("merchant")) null else o.getString("merchant"),
            transactionDate = if (o.isNull("transactionDate")) null else o.getString("transactionDate"),
            suggestedCategoryName = if (o.isNull("suggestedCategoryName")) null else o.getString("suggestedCategoryName"),
            paymentMethod = if (o.isNull("paymentMethod")) null else o.getString("paymentMethod"),
            sourceApp = o.optString("sourceApp", ""),
            sourceAppLabel = o.optString("sourceAppLabel", ""),
            confidence = o.optString("confidence", "low"),
            dedupeKey = o.getString("dedupeKey"),
            contentHash = if (o.isNull("contentHash")) null else o.getString("contentHash"),
            parserId = o.optString("parserId", "android-notification-v1")
        )

    companion object {
        private const val PREFS_NAME = "expense_detector"
        private const val KEY_ENABLED = "enabled"
        private const val KEY_QUEUE = "detection_queue"
    }
}
