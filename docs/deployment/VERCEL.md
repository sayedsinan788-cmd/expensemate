# Deploying ExpenseMate on Vercel

This guide explains how to deploy the **ExpenseMate** frontend application to **Vercel** (`vercel.com`).

---

## Architecture Overview

- **Frontend (Client)**: Hosted on **Vercel**'s global edge network (ultra-fast Vite React SPA).
- **Backend (API & Database)**: Hosted on a container platform (such as **Render**, **Railway**, or **Fly.io**) because Express + SQLite requires a persistent Node.js process and disk storage.

---

## 1. Quick Deploy Steps (Vercel)

### Step 1: Sign in & Import Repository
1. Go to [vercel.com](https://vercel.com) and log in with your GitHub account.
2. Click **"Add New..."** → **"Project"**.
3. Select your repository: `sayedsinan788-cmd/expensemate`.

### Step 2: Configure Project Settings
Vercel will detect `vercel.json` automatically, but verify the following settings:
- **Framework Preset**: Vite
- **Root Directory**: `./` (leave default root)
- **Build Command**: `npm run build --workspace=client` (or override is read from `vercel.json`)
- **Output Directory**: `client/dist`

### Step 3: Configure Environment Variables
Expand the **Environment Variables** section and add:
| Key | Value | Notes |
|---|---|---|
| `VITE_API_URL` | `https://<your-backend>.onrender.com` | URL of your deployed backend server (e.g. on Render/Railway) |
| `VITE_ENABLE_DETECTION_SIMULATOR` | `true` | *(Optional)* Enables the SMS/notification detection tester |

### Step 4: Click Deploy
1. Click **"Deploy"**.
2. Within 1–2 minutes, Vercel will build and assign your production URL:
   `https://expensemate-xxxx.vercel.app`

---

## 2. Connect Your Backend to Vercel

If your backend is deployed on Render or another service:
1. Open your backend's environment variables on Render (or Railway).
2. Add or update `CLIENT_ORIGIN`:
   ```env
   CLIENT_ORIGIN=https://your-app-name.vercel.app
   ```
3. This allows your Vercel frontend to make secure cross-origin API requests to your backend without CORS errors.

---

## 3. Alternative: Setting Backend URL at Runtime

Even without rebuilding or changing environment variables, you can connect the Vercel app to your backend anytime directly in the web browser:
1. Open your deployed Vercel site (`https://your-app-name.vercel.app`).
2. Go to **Settings** → **Sync & Backend**.
3. Enter your backend URL (e.g. `https://your-api.onrender.com`).
4. Click **Save URL**. The app immediately switches to using that server!
