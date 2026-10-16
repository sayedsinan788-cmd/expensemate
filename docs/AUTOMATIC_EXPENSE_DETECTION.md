# Automatic Expense Detection

ExpenseMate can detect expenses from payment notifications on Android and stage
them for a one-tap review — **without** any bank/UPI integration and **without**
sending notification content to any AI service.

The feature is built so that the core logic is fully portable and testable on
any platform, while the notification-reading part lives in a thin native
Android layer (a Capacitor plugin backed by a `NotificationListenerService`).

---

## 1. Design principles

- **On-device parsing.** Notification text is parsed on the phone. Only the
  structured result (amount, merchant, date, source app, confidence, dedupe key)
  ever leaves the device. Raw notification text is never stored or transmitted.
- **Never auto-post.** A detection is only a *candidate*. Nothing is added to
  the user's transactions until they explicitly confirm it.
- **Idempotent.** Every detection carries a stable `dedupe_key`. Repeated or
  updated notifications (e.g. "processing…" → "success") map to the same record
  and can never create a duplicate expense.
- **Fail-safe sync.** A queued detection is deleted from the device only after
  the server accepts it. Offline, revoked permission, or app restarts never
  lose a detection.
- **No AI / no network for parsing.** The optional AI Assistant is completely
  separate and never sees detection data.

---

## 2. Architecture

```
 Android device                                   Server (Node/Express)
 ┌───────────────────────────┐                    ┌───────────────────────────┐
 │ NotificationListenerService│  sanitized JSON    │ POST /api/v1/            │
 │  → DetectionParser         │ ────────────────►  │   detected-expenses       │
 │  → DetectionStore (queue)  │                    │  → detectionService.ingest│
 │  → ExpenseDetectorPlugin   │  ◄──────────────── │  → detected_expenses (DB) │
 └───────────────────────────┘   queued/counts    └───────────────────────────┘
             │                                                 ▲
             ▼                                                 │
     Web UI (React)  ── GET /detected-expenses ─────────────────┘
       • Settings → Automatic Expense Detection
       • Detected Expenses page (review queue)
```

Components:

| Layer | File | Responsibility |
| --- | --- | --- |
| Server parser (reference) | `server/src/services/notificationParser.ts` | Canonical, unit-tested classification/amount/merchant/category rules |
| Server service | `server/src/services/detectionService.ts` | Ingest / confirm / dismiss / edit with ownership + idempotency |
| Server storage | `server/src/repositories/detectedExpenseRepository.ts` | Persistence + `(user_id, dedupe_key)` upsert |
| Server API | `server/src/routes/detectedExpenses.ts` | `/api/v1/detected-expenses` endpoints |
| Web bridge | `client/src/services/detectionBridge.ts` | Talks to the native plugin via `window.Capacitor` |
| Web UI | `client/src/pages/detected-expenses/*`, `client/src/pages/settings/AutoDetectionSettings.tsx` | Review queue + settings |
| Native plugin | `client/native/android/.../ExpenseDetectorPlugin.kt` | Capacitor bridge |
| Native service | `client/native/android/.../ExpenseDetectorService.kt` | `NotificationListenerService` |
| Native parser | `client/native/android/.../DetectionParser.kt` | Port of the server parser |
| Native queue | `client/native/android/.../DetectionStore.kt` | Durable sanitized queue |

> The server parser and the Kotlin parser implement the same rules and must be
> kept in sync. The server copy is the tested source of truth.

---

## 3. What counts as a detectable expense?

A notification becomes a **candidate** only when it looks like an *outgoing*
payment and an amount can be extracted. The classifier returns one of:

`payment_sent` · `payment_received` · `refund` · `failed` · `request` · `promo` · `balance` · `unknown`

Only `payment_sent` is staged. Examples:

| Notification | Result |
| --- | --- |
| "You have paid ₹249 to Cafe Coffee Day via UPI" | ✅ candidate (Food & Dining, UPI, high confidence) |
| "You received ₹500 from Rohit" | ❌ incoming |
| "A refund of ₹249 has been credited" | ❌ refund |
| "Your payment of ₹1200 to Flipkart failed" | ❌ failed |
| "Amit requested ₹300 via UPI" | ❌ payment request |
| "Flat 50% off on your next payment" | ❌ promo |
| "Your available balance is ₹4,300" | ❌ balance-only |

Only notifications from a known payment app package are considered
(`DetectionParser.KNOWN_PAYMENT_PACKAGES`), which is a defence-in-depth filter
on top of the content rules.

---

## 4. Backend API

All routes require authentication and are scoped to the current user.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/detected-expenses?status=pending_review` | List detections + per-status counts |
| `GET` | `/api/v1/detected-expenses/:id` | Fetch one |
| `POST` | `/api/v1/detected-expenses` | Ingest a sanitized detection |
| `PATCH` | `/api/v1/detected-expenses/:id` | Edit a pending detection |
| `POST` | `/api/v1/detected-expenses/:id/confirm` | Promote to a real transaction |
| `POST` | `/api/v1/detected-expenses/:id/dismiss` | Dismiss |
| `DELETE` | `/api/v1/detected-expenses/:id` | Delete a record |
| `DELETE` | `/api/v1/detected-expenses/clear` | Clear pending + dismissed |

**Ingest payload** (only these fields are accepted; `user_id` and raw `text` are
rejected with `400`):

```json
{
  "amount": 249,
  "currency": "₹",
  "merchant": "Cafe Coffee Day",
  "transaction_date": "2026-10-16",
  "suggested_category_name": "Food & Dining",
  "payment_method": "UPI",
  "source_app": "com.phonepe.app",
  "source_app_label": "PhonePe",
  "confidence": "high",
  "dedupe_key": "…",
  "content_hash": "…",
  "parser_id": "android-notification-v1"
}
```

On confirm, the detection becomes a normal `transactions` row with
`source = 'auto_detected'`, the detection's `payment_method`, and
`external_dedupe_key = dedupe_key`. Because confirm looks up an existing
transaction by dedupe key first, confirming twice is a no-op that returns the
same transaction id.

---

## 5. Database

Migration `database/migrations/002_detected_expenses.sql` (tracked in
`schema_migrations`) adds:

- `transactions.source` — `'manual'` (default) or `'auto_detected'`
- `transactions.payment_method`
- `transactions.external_dedupe_key` (+ index)
- `detected_expenses` table with a unique index on `(user_id, dedupe_key)`

---

## 6. Web experience

- **Settings → Automatic Expense Detection**: enable/disable, grant notification
  access, see queued count, sync now, clear local data. On the web the feature
  reports as unavailable and explains it runs in the Android app.
- **Detected Expenses page** (sidebar → Detected Expenses): tabs for Pending /
  Confirmed / Dismissed. Pending items offer **Confirm**, **Review** (edit amount,
  merchant, category, date, method), and **Dismiss**. A **Simulate Detection**
  button lets you exercise the full review flow in a browser without a device.
- Confirmed auto-detected transactions show an **Auto** badge in Transactions.

---

## 7. Building the native Android layer

These steps require an Android development machine (JDK 17+, Android SDK,
Gradle). They **cannot** run in a plain server/CI environment without the SDK.
The Kotlin sources are already provided under
`client/native/android/app/src/main/java/com/expensemate/app/`.

```bash
# from client/
npm install                 # installs @capacitor/core, @capacitor/android, @capacitor/cli
npm run build               # produce web assets in dist/
npx cap add android         # generates the android/ project (needs SDK)
npm run cap:sync            # copies dist/ and plugin config into android/
```

Then:

1. Copy the four Kotlin files from
   `client/native/android/app/src/main/java/com/expensemate/app/`
   into the generated
   `client/android/app/src/main/java/com/expensemate/app/`.
2. Merge `client/native/android/AndroidManifest.snippet.xml` into
   `client/android/app/src/main/AndroidManifest.xml` (inside `<application>`).
3. Ensure `androidx.core:core` is available (Capacitor includes it by default).
4. Point the app at your API host and build:

```bash
# set VITE_API_URL or configure the Capacitor server.url as needed
cd android && ./gradlew assembleDebug
```

5. Install on a device, open **Settings → Automatic Expense Detection**, tap
   **Grant Notification Access**, and enable detection.

---

## 8. Testing

Server-side logic is fully covered by Vitest:

```bash
npm test            # from the repo root (runs the server workspace suite)
```

- `server/tests/notificationParser.test.ts` — outgoing/incoming/refund/failed/
  request/promo/missing-amount/unknown, plus dedupe-key stability.
- `server/tests/detectedExpenses.test.ts` — ingest & dedupe, idempotent confirm,
  edit, dismiss, ownership isolation, sync-failure safety, counts, clear.

Tests run against a throwaway temp database (`tests/setup.ts`), so they never
touch your real `expensemate.db`.

---

## 9. Known limitations

- Notification reading requires the **Android app** and user-granted
  Notification Access; it does not work in a browser or on iOS.
- Detection quality depends on notification formats. Unknown formats are
  deliberately ignored rather than guessed.
- The native plugin cannot be compiled or device-tested in an environment
  without the Android SDK; only the backend and web layers are verified here.
