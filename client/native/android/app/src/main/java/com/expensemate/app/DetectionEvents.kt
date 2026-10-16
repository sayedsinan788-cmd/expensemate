package com.expensemate.app

/**
 * Lightweight in-process event bus connecting the [ExpenseDetectorService]
 * (which receives notifications) to the [ExpenseDetectorPlugin] (which relays
 * them to JavaScript while the app is in the foreground).
 *
 * Detections that arrive while the app is closed are NOT lost — they remain in
 * [DetectionStore] and are delivered on the next `getQueuedDetections`/`sync`.
 */
object DetectionEvents {

    @Volatile
    private var listener: ((DetectionParser.SanitizedDetection) -> Unit)? = null

    fun register(callback: (DetectionParser.SanitizedDetection) -> Unit) {
        listener = callback
    }

    fun unregister() {
        listener = null
    }

    fun dispatch(detection: DetectionParser.SanitizedDetection) {
        listener?.invoke(detection)
    }
}
