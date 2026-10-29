# ExpenseMate — Personal Finance Management System

> A full-stack personal finance app with income/expense tracking, budgets, savings goals, analytics, and an AI Financial Assistant.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| Backend | Node.js + Express + TypeScript |
| Database | SQLite (via [sql.js](https://github.com/sql-js/sql.js)) — no external DB server required |
| Auth | JWT (Bearer tokens) |
| AI | Google Gemini or OpenAI (server-side only) |
| Tests | Vitest |
| Cross-platform | One React app wrapped for Android with [Capacitor](https://capacitorjs.com/); runtime-configurable API URL; offline cache + sync queue. See [`docs/CROSS_PLATFORM.md`](docs/CROSS_PLATFORM.md). |

---

## Prerequisites

- **Node.js** 18 or later
- **npm** 9 or later

No MySQL, PostgreSQL, or other database server is required — the SQLite database is stored as a single file (`server/expensemate.db`).

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy the example and fill in your values:

```bash
# Windows
copy .env.example server\.env

# macOS/Linux
cp .env.example server/.env
```

Edit `server/.env`:

```env
NODE_ENV=development
PORT=4000
DATABASE_URL=expansemate.db
JWT_SECRET=change_this_to_a_long_random_secret
GEMINI_API_KEY=           # server-side only; get from https://aistudio.google.com/apikey
AI_MODEL=gemini-flash-latest  # optional override
AI_TIMEOUT_MS=30000       # optional upstream request timeout
# AI_PROVIDER=openai
# AI_API_KEY=              # legacy fallback if not using GEMINI_API_KEY
# ADMIN_EMAIL=admin@example.com        # optional deployment administrator
# ADMIN_PASSWORD=strong_unique_password # never reset automatically on restart
CLIENT_ORIGIN=http://localhost:5173
CLIENT_APP_URL=http://localhost:5173   # base URL for password reset links
```

> **Note:** The assistant returns `503 AI_NOT_CONFIGURED` when no key is set. For offline demos or tests, set `AI_PROVIDER=mock` to use the built-in canned-response provider.

> **Note:** When `ADMIN_EMAIL` and `ADMIN_PASSWORD` are both set, the server ensures that administrator account exists at startup. On repeated starts the stored password is verified but never overwritten.

> **Note:** Password reset emails use an [Ethereal](https://ethereal.email) test inbox unless SMTP credentials are configured. See [SMTP configuration](#smtp-configuration).

### 3. Seed the database

This creates the schema, default categories, a demo admin account, and sample demo data:

```bash
npm run seed
```

Demo accounts created by the seed:

| Role | Email | Password |
|---|---|---|
| Demo user | `demo@expensemate.com` | `Demo@123` |
| Administrator | `admin@expensemate.com` | `Admin@123` |

### 4. Start the development servers

```bash
npm run dev
```

This concurrently starts:
- **Backend API** at `http://localhost:4000`
- **Frontend** at `http://localhost:5173` (proxies `/api` to port 4000 automatically)

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start both server and client in watch/hot-reload mode |
| `npm run dev:server` | Start backend only |
| `npm run dev:client` | Start frontend only |
| `npm run build` | Build server (tsc) and client (vite) for production |
| `npm run start` | Start the compiled production server |
| `npm run seed` | Run database migrations and seed demo data |
| `npm test` | Run Vitest unit tests (server workspace) |
| `npm run android:add` | One-time: create the Capacitor Android project (needs Android SDK + JDK) |
| `npm run android:sync` | Build web assets, sync into `android/`, and wire the native detection plugin |
| `npm run cap:open` | Open the Android project in Android Studio |

> Android scripts run from the `client/` workspace (e.g. `npm run android:sync -w client`). See [`docs/CROSS_PLATFORM.md`](docs/CROSS_PLATFORM.md) for the full APK walkthrough.

---

## Running Tests

```bash
npm test
```

All 59 tests should pass. Tests cover:

- **AI boundary isolation** — verifies the AI controller never receives financial database records
- **Finance calculations** — budget spending calculation, savings goal progress, transaction ownership enforcement
- **Detected-expense flow** — sanitized ingestion, dedupe, confirmation into transactions
- **Notification parser** — on-device parsing of representative payment notifications
- **Transaction concurrency** — optimistic-concurrency `409` on stale updates/deletes, and migration-runner idempotency
- **Password reset** — hashed-token persistence, expiry, single-use invalidation, account-enumeration resistance, and reset-link origin allowlisting
- **Rate limiting** — fixed-window limits on credential endpoints and the AI chat route
- **Database integrity** — foreign-key enforcement stays enabled across the `sql.js` export/reopen cycle, and `ON DELETE CASCADE` still fires

---

## Project Structure

```
expensemate/
  client/                  # React + TypeScript frontend (Vite)
    src/
      components/          # Reusable UI components (Button, Card, Modal, Charts…, BottomNav, SyncBanner)
      config/appConfig.ts  # Runtime API base URL + platform detection
      context/             # AuthContext, ThemeContext, SyncContext (online/pending/sync)
      pages/               # Route pages (dashboard, transactions, budgets, AI chat…)
      services/            # api.ts, offlineQueue.ts, syncEngine.ts, responseCache.ts, detectionBridge.ts
      types/               # Shared TypeScript interfaces
    scripts/               # setup-android.mjs (wires the native plugin after cap sync)
    native/android/        # Kotlin detection sources + manifest snippet (templates)
    capacitor.config.ts    # Android shell config
    vite.config.ts         # Dev server + /api proxy to backend port 4000
  server/                  # Node.js + Express backend (TypeScript)
    src/
      ai/                  # AI provider abstraction (Gemini, OpenAI, Mock)
      config/              # App config, sql.js database helpers
      controllers/         # Route handlers (auth, transactions, budgets, AI…)
      middleware/          # JWT requireAuth, requireAdmin, rateLimit, errorHandler
      repositories/        # SQL query layer (one file per entity)
      routes/              # Express routers mounted at /api/v1/*
      services/            # Business logic (analytics, auth, dashboard, email)
      utils/               # Logger, sendSuccess/sendError helpers
    tests/                 # Vitest unit tests
  database/
    migrations/            # SQL migration files (run on server start)
  docs/
    CROSS_PLATFORM.md      # PC + Android architecture, deploy, APK, sync/offline
    AUTOMATIC_EXPENSE_DETECTION.md
  .env.example             # Environment variable template — copy to server/.env
  README.md                # This file
```

---

## API Reference

All endpoints are prefixed with `/api/v1`. Authenticated endpoints require `Authorization: Bearer <token>`.

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | ❌ | Register a new user |
| POST | `/auth/login` | ❌ | Login — returns JWT |
| POST | `/auth/logout` | ✅ | Logout |
| POST | `/auth/forgot-password` | ❌ | Request a password reset email (always returns the same message) |
| GET/POST | `/auth/verify-reset-token` | ❌ | Validate a reset token before showing the reset form |
| POST | `/auth/reset-password` | ❌ | Consume a reset token and set a new password |
| GET | `/auth/me` | ✅ | Get current user |
| PATCH | `/auth/profile` | ✅ | Update name/currency |
| PUT | `/auth/password` | ✅ | Change password |
| GET | `/dashboard/summary` | ✅ | Aggregated dashboard totals |
| GET | `/transactions` | ✅ | List transactions (filter, sort, paginate) |
| POST | `/transactions` | ✅ | Create transaction |
| PATCH | `/transactions/:id` | ✅ | Update transaction |
| DELETE | `/transactions/:id` | ✅ | Delete transaction |
| GET | `/categories` | ✅ | List categories |
| GET | `/budgets` | ✅ | List budgets with progress |
| POST | `/budgets` | ✅ | Create budget |
| PATCH | `/budgets/:id` | ✅ | Update budget |
| DELETE | `/budgets/:id` | ✅ | Delete budget |
| GET | `/savings-goals` | ✅ | List savings goals |
| POST | `/savings-goals` | ✅ | Create savings goal |
| PATCH | `/savings-goals/:id` | ✅ | Update savings goal |
| DELETE | `/savings-goals/:id` | ✅ | Delete savings goal |
| GET | `/analytics/summary` | ✅ | Financial summary |
| GET | `/analytics/category-breakdown` | ✅ | Spending by category |
| GET | `/analytics/trends` | ✅ | Monthly income vs expense trends |
| POST | `/ai/chat` | ✅ | Send message to AI assistant |
| GET | `/ai/sessions` | ✅ | List AI chat sessions |
| GET | `/ai/sessions/:id/messages` | ✅ | Get session messages |
| DELETE | `/ai/sessions/:id` | ✅ | Delete session |
| GET | `/admin/users` | 🔐 Admin | List all users |
| DELETE | `/admin/users/:id` | 🔐 Admin | Delete a user |
| GET | `/admin/categories` | 🔐 Admin | All categories |
| POST | `/admin/categories` | 🔐 Admin | Create global category |
| PATCH | `/admin/categories/:id` | 🔐 Admin | Update category |
| DELETE | `/admin/categories/:id` | 🔐 Admin | Delete category |
| GET | `/admin/stats` | 🔐 Admin | System statistics |

---

## AI Financial Assistant — Privacy Architecture

The assistant is strictly isolated from the financial database:

- Only the user's **explicitly typed chat messages** are forwarded to the AI provider — the current message plus a bounded window of earlier turns from the same conversation.
- No transaction history, account balances, budgets, savings goals, or profile data is automatically attached.
- The AI provider API key is kept server-side and is never exposed to the client.
- If no key is configured the assistant returns `503 AI_NOT_CONFIGURED`; set `AI_PROVIDER=mock` for offline demos.

---

## Security Design

- Passwords are hashed with **bcryptjs** (10 salt rounds — never stored in plaintext).
- All financial endpoints enforce **record ownership** — users can only access their own data.
- Admin endpoints require the `admin` role enforced server-side via `requireAdmin` middleware.
- CORS is restricted in production to the configured `CLIENT_ORIGIN` list (plus the Capacitor native origins); development reflects any origin for LAN/emulator testing.
- JWTs expire after **7 days**.
- Optional optimistic concurrency: stale transaction edits/deletes get a `409` instead of silently overwriting newer data.
- Logging out clears the auth token, offline queue, and read cache on the device.
- Never commit a real `.env` file — only `.env.example` is tracked in source control.

### Password Reset

- Reset tokens are random 32-byte hex values; only their **SHA-256 hash** is persisted. The raw token exists solely in the emailed link, so a database leak cannot be replayed.
- Links are **single use** and expire after **60 minutes**. Issuing a new link invalidates the previous one.
- `forgot-password` returns the **same message** whether or not the address exists, so the endpoint cannot be used to enumerate accounts.
- Reset links only point at an **allowlisted origin** (`CLIENT_ORIGIN` / `CLIENT_APP_URL` / the Capacitor native origins). A forged `Origin` header cannot redirect a victim's link to an attacker-controlled domain. Private/LAN origins are additionally accepted in development only.
- Credential endpoints (register, login, forgot/verify/reset) and the AI chat route are **rate limited** per IP with an in-memory fixed window.
- In production the raw token is never returned in the API response. In development it is echoed back to make manual testing possible.

### SMTP configuration

Password reset emails need an SMTP transport. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` in `server/.env`. When they are unset the server falls back to an **Ethereal** test inbox (development) and finally to a JSON transport that logs the message. For Gmail, use an **App Password** rather than the account password.

> `CLIENT_APP_URL` must be a single origin (no comma-separated list) — it is the base URL of the reset link. It defaults to the first entry of `CLIENT_ORIGIN`.

---

## Cross-Platform (PC + Android)

One codebase and one backend serve both platforms. The web app is wrapped in an
Android shell (Capacitor) so the same UI runs on a phone, plus a native plugin
adds notification-based expense detection that is Android-only.

- The phone points at your server at runtime (**Settings → Sync & Backend**);
  no `localhost` is baked into the APK.
- Offline support: reads fall back to a local cache; writes queue durably and
  sync with conflict handling.
- See **[`docs/CROSS_PLATFORM.md`](docs/CROSS_PLATFORM.md)** for the architecture,
  LAN setup, APK build steps, and what still needs on-device testing.

---

## Production Build

```bash
npm run build
npm run start
```

The compiled backend is output to `server/dist/`. Serve `client/dist/` from a CDN
or static host, **or** let the backend serve it from the same origin:

```bash
npm run build
# then, in server/.env:
#   SERVE_CLIENT=true
#   CLIENT_ORIGIN=https://your-domain.example
npm run start
```

---

## License

A personal finance project — take control of your money.
