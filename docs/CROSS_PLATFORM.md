# Cross-Platform Guide — PC web + Android

ExpenseMate is **one codebase and one backend** shared by the PC (browser) and
Android (phone) experiences. The web app is wrapped in a thin Android shell so
the same UI runs on a phone, while a small native plugin adds
notification-based expense detection that only makes sense on Android.

---

## 1. Architecture at a glance

```
                    ┌────────────────────────────────────────┐
                    │  One Express + SQLite backend          │
                    │  /api/v1  (JWT auth, per-user data)    │
                    └───────────────▲────────────────────────┘
                                    │ HTTPS / HTTP
             ┌──────────────────────┴──────────────────────┐
             │                                             │
   ┌─────────┴──────────┐                    ┌─────────────┴─────────────┐
   │  PC browser        │                    │  Android app (Capacitor)  │
   │  React SPA         │                    │  same React SPA in WebView│
   │  - offline cache   │                    │  + ExpenseDetector plugin │
   │  - offline queue   │                    │  - on-device detection    │
   └────────────────────┘                    │  - offline cache/queue    │
                                             └───────────────────────────┘
```

- **One account, one database.** Log in with the same credentials on both
  devices and your transactions, budgets, goals and detections are shared.
- **The server is the source of truth.** The client keeps a read cache and a
  durable write queue for offline use, then reconciles with the server.
- **Detection is Android-only.** The browser never fabricates detections; the
  "Simulate Detection" helper only appears in development when explicitly
  enabled (see §6).

---

## 2. Pointing each platform at the backend

The API base URL is resolved at runtime in this order (see
`client/src/config/appConfig.ts`):

1. **Runtime value stored on the device** (Settings → **Sync & Backend**).
2. **`VITE_API_URL`** build-time variable.
3. **Relative `/api/v1`** — correct for the browser (Vite proxy in dev,
   same-origin in production).

| Platform | How it connects |
|---|---|
| PC dev | `npm run dev` → browser at `:5173`, `/api` proxied to `:4000`. Nothing to configure. |
| PC prod | Backend serves `client/dist` on one origin (`SERVE_CLIENT=true`), or host the SPA at `VITE_API_URL`. |
| Android | Open **Settings → Sync & Backend**, enter `http://<pc-lan-ip>:4000`, Save. No rebuild needed. |

> No `localhost` is hard-coded in the Android app. If the phone has no server
> configured, the app shows a banner linking to the setting instead of failing
> silently. This is deliberate — `localhost` on a phone means the phone itself.

### LAN example (phone → PC on the same Wi‑Fi)

1. On the PC, run the backend so it listens on all interfaces:
   `npm run dev:server` (Express binds `0.0.0.0` by default).
2. Find the PC's LAN IP: `ipconfig` (Windows) → e.g. `192.168.1.10`.
3. Allow inbound TCP `4000` through Windows Firewall (private networks).
4. On the phone: Settings → Sync & Backend → `http://192.168.1.10:4000` → Save.
5. Confirm the sync pill turns green.

---

## 3. Authentication & data ownership

- JWT bearer tokens, 7-day expiry, issued by `/api/v1/auth/login`.
- Every financial endpoint is scoped to the authenticated user. A user can only
  read/write their own rows (enforced in repositories/services, covered by
  tests).
- CORS: in **development** any origin is reflected (LAN/emulator friendly). In
  **production** only `CLIENT_ORIGIN` (comma-separated list) plus the Capacitor
  native origins (`https://localhost`, `capacitor://localhost`) are allowed.

---

## 4. Offline behavior & conflict handling

**Reads.** Successful `GET` responses are cached in `localStorage`
(`client/src/services/responseCache.ts`). If a request fails due to
connectivity, the last cached value is returned so pages still render. The top
bar shows an **Offline** pill.

**Writes.** When a write cannot reach the server, it is appended to a durable
queue (`client/src/services/offlineQueue.ts`) and replayed in order by the sync
engine (`client/src/services/syncEngine.ts`):

- The UI returns an **optimistic** local object so the change appears instantly.
- Related writes are **coalesced** (create+edit → one create; create+delete →
  nothing) so replay stays correct.
- The queue persists across app restarts and is replayed on: app start, network
  `online`, window focus, and a periodic timer.
- A write is removed only after the server accepts it.

**Conflicts (optional optimistic concurrency).** Transactions carry a `version`
column. If a client sends a stale `version` while updating/deleting, the server
responds `409 CONFLICT` with the current record. The sync engine drops that
queued item, refreshes the UI, and surfaces a warning banner ("changed on
another device"). Writes without a version are still accepted (backwards
compatible).

**Logout hygiene.** Logging out clears the token **and** the offline queue and
read cache, so one person's unsynced data never leaks to the next user of the
device.

---

## 5. Automatic Detection (Android only)

Read `docs/AUTOMATIC_EXPENSE_DETECTION.md` for the full detail. Summary:

- A `NotificationListenerService` reads payment notifications **on the device**.
- Only **structured fields** are extracted (amount, merchant, date, source app).
  **Raw notification text is never stored or uploaded.**
- Records are queued locally and uploaded to `/detected-expenses` with a
  `dedupe_key`; they stay queued until the server acknowledges them.
- Nothing is added to your transactions until **you confirm** it.
- The feature requires the user to grant **Notification Access** in system
  settings; the app links straight to that screen.
- No SMS permission, no bank/UPI credentials, no third-party data sharing.

---

## 6. Privacy of the detection simulator

`client/src/pages/detected-expenses/DetectedExpensesPage.tsx` can render a
developer-only **Simulate Detection** button. It is shown **only** when:

- the app is **not** on a native platform (i.e. a plain browser), **and**
- `import.meta.env.DEV` is true, **and**
- `VITE_ENABLE_DETECTION_SIMULATOR=true`.

In production and on Android it never appears, so the PC never pretends to do
real detection.

---

## 7. AI Assistant isolation

The assistant remains strictly isolated: only the user's typed message is sent
to the configured provider (Gemini/OpenAI); no transactions, detections,
budgets, or profile data are attached. See `docs/engineering.md`.

---

## 8. Building and running

### Development (PC)

```bash
npm install
npm run dev          # server :4000 + client :5173
```

### Production web

```bash
npm run build
SERVE_CLIENT=true npm run start   # single origin serves API + client/dist
```

### Android APK

Requires **JDK 17+**, the **Android SDK**, and **Gradle** (Android Studio makes
this easiest). From `client/`:

```bash
npm install
npm run android:add      # one-time: npx cap add android
npm run android:sync     # build web + cap sync + wire native plugin/manifest
npm run cap:open         # open in Android Studio, then Run / Build APK
# or from the command line:
cd android && ./gradlew assembleDebug   # -> app/build/outputs/apk/debug/
```

`npm run android:sync` runs `scripts/setup-android.mjs`, which (idempotently):

1. copies the Kotlin sources from `native/android/...` into the generated app,
2. declares `ExpenseDetectorService` in `AndroidManifest.xml`,
3. registers the plugin in `MainActivity`,
4. enables `android:usesCleartextTraffic` so a LAN `http://` server works.

> On first launch, enable detection: app **Settings → Automatic Expense
> Detection → Enable**, then grant Notification Access in the system screen.

---

## 9. Environment variables

Server (`server/.env`, see `.env.example`):

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 4000) |
| `DATABASE_URL` | SQLite file path (default `expensemate.db`) |
| `JWT_SECRET` | Token signing secret — set a long random value in production |
| `CLIENT_ORIGIN` | Comma-separated allowed CORS origins (production) |
| `SERVE_CLIENT` | `true` to serve `client/dist` from the API origin |
| `GEMINI_API_KEY` (preferred), `AI_API_KEY` (fallback), `AI_MODEL`, `AI_TIMEOUT_MS` | AI backend (returns 503 if no key configured) |

Client (`client/.env.local`, see `client/.env.example`):

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | API origin for deployed web builds (leave unset for native/relative) |
| `VITE_ENABLE_DETECTION_SIMULATOR` | Dev-only detection simulator toggle |

---

## 10. Limitations & what was NOT tested on-device

Be aware of the boundary between what is verified here and what needs a device:

- The Android APK was **not compiled or run** in this environment — no JDK,
  Android SDK, `adb`, or Gradle are available. The native wiring (plugin,
  manifest, setup script) is provided and idempotent but must be built and
  smoke-tested on a machine with the Android toolchain.
- Notification-listener parsing is **OEM- and app-dependent**: notification text
  varies by bank/UPI app and Android version. Treat detection as best-effort and
  always review before confirming.
- Verified in this environment: full server test suite, client TypeScript build
  + Vite production build, and the offline/queue/conflict logic at the unit
  level and via server integration tests.
