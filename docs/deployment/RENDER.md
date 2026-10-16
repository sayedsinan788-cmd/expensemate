# Render Deployment (ExpenseMate)

## Free Tier Caveat
Free web services have an ephemeral filesystem. SQLite data (expensemate.db) is lost when the service spins down (15 min idle), on redeploy, or on restart. OK for testing/demo only.

## Render Settings
- Root Directory: /
- Build Command: 
pm install && npm run build
- Start Command: 
pm run start
- Health Check Path: /api/health

## Environment Variables
- NODE_ENV=production
- PORT= (Render sets automatically)
- DATABASE_URL=expensemate.db
- JWT_SECRET=<strong random>
- SESSION_SECRET=<strong random>
- CLIENT_ORIGIN=https://<your-app>.onrender.com
- SERVE_CLIENT=true
- AI_PROVIDER=gemini (optional)
- AI_API_KEY= (optional)
- AI_MODEL=gemini-1.5-flash (optional)

## Steps
1. Push to GitHub (already done).
2. New → Web Service → Connect repo.
3. Set Build/Start + env vars.
4. Deploy.
5. The API serves the built client at root when SERVE_CLIENT=true.

## Persistent Option
Starter (/mo) + Persistent Disk (1GB, .25/mo), mount at /var/data, set DATABASE_URL=/var/data/expensemate.db.
