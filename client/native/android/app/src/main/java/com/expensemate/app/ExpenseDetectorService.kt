package com.expensemate.app

import android.app.Notification
import android.content.pm.PackageManager
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/**
 * Listens for posted notifications, parses payment notifications into
 * sanitized detections, and queues them for user review.
 *
 * Requirements:
 *  * Declared in AndroidManifest.xml with BIND_NOTIFICATION_LISTENER_SERVICE.
 *  * The user must grant Notification Access in system settings.
 *
 * Privacy: this service extracts only structured fields (via [DetectionParser]);
 * the raw notification content is discarded immediately after parsing and is
 * never written to disk or transmitted.
 */
class ExpenseDetectorService : NotificationListenerService() {

    private lateinit var store: DetectionStore

    override fun onCreate() {
        super.onCreate()
        store = DetectionStore(this)
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        if (sbn == null) return
        val notification = sbn.notification ?: return

        // App-level master switch.
        if (!store.enabled) return

        // Only consider known payment apps (defence-in-depth; the parser also
        // validates the content itself).
        if (!DetectionParser.isKnownPaymentApp(sbn.packageName)) return

        // Ignore our own ongoing/summary notifications.
        val extras = notification.extras ?: return
        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
        val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty()
        if (title.isBlank() && text.isBlank()) return

        val appLabel = resolveAppLabel(sbn.packageName)
        val notificationKey = sbn.key ?: "${sbn.packageName}:${sbn.id}"

        val detection = DetectionParser.parse(
            packageName = sbn.packageName,
            appLabel = appLabel,
            title = title,
            text = text,
            postTimeMillis = sbn.postTime,
            notificationKey = notificationKey
        ) ?: return

        store.add(detection)
        DetectionEvents.dispatch(detection)
    }

    private fun resolveAppLabel(packageName: String): String {
        return try {
            val pm = packageManager
            pm.getApplicationLabel(pm.getApplicationInfo(packageName, 0)).toString()
        } catch (e: PackageManager.NameNotFoundException) {
            packageName
        }
    }
}
