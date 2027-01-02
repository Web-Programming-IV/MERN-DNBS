# Cloud Deployment Guide – Digital Notice Board System (DNBS)

This guide walks through deploying the full-stack **Digital Notice Board System (DNBS)** (MERN Stack + JWT + Socket.IO) to production using **MongoDB Atlas** (database), **Render** (Node.js/Express/Socket.IO backend), and **Vercel** (React/Vite frontend).

> **Security Note:** Never commit `.env` files, MongoDB connection strings, database passwords, or JWT secrets to GitHub. Configure all secrets strictly through your hosting platform's Environment Variables dashboard.

---

## Architecture in Production

```text
User Browser
   │
   ▼
Vercel (React 18 + Vite SPA)          https://<your-app>.vercel.app
   ├── HTTPS REST (Axios + Bearer JWT)
   └── Secure WebSocket (WSS Socket.IO)
          │
          ▼
Render Web Service (Express + Socket.IO)  https://<your-api>.onrender.com
   ├── CORS locked to CLIENT_ORIGIN
   ├── Helmet security headers + trust proxy
   ├── /api/health & /api/health/ready
   └── /api/auth · /api/notices · /api/analytics
          │
          ▼
MongoDB Atlas (SRV TLS Cluster)       mern_programming_lab
   ├── users
   └── notices (compound & text indexes)
```

---

## 1. MongoDB Atlas Configuration

1. Log in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and open or create an **M0 Free** (or dedicated) cluster.
2. **Database Access:**
   - Go to **Security → Database Access → Add New Database User**.
   - Choose **Password** authentication, assign a strong unique password (avoid special URL characters or URL-encode them), and grant **Read and write to any database** (or restrict to `mern_programming_lab`).
3. **Network Access:**
   - Go to **Security → Network Access → Add IP Address**.
   - For Render's dynamic outbound IPs, add `0.0.0.0/0` (or your cloud provider's static outbound IP range if using paid egress IPs).
4. **Connection String:**
   - Click **Connect → Drivers (Node.js)** and copy the SRV URI:
     ```text
     mongodb+srv://<db_user>:<db_password>@<cluster-host>/mern_programming_lab?retryWrites=true&w=majority
     ```
   - Confirm the database name `mern_programming_lab` appears before the `?`.

---

## 2. Backend Cloud Hosting Setup (Render)

A ready-to-use Render Blueprint is included at the repository root: [`render.yaml`](../render.yaml).

### Option A: Blueprint Deploy (Recommended)
1. Sign in to [Render](https://render.com) and click **New → Blueprint**.
2. Connect the repository `https://github.com/Web-Programming-IV/MERN-DNBS.git` (branch: `main`).
3. Render automatically reads `render.yaml`, setting:
   - **Root Directory:** `Digital-Notice-Board-System/backend`
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Enter values for the prompted secrets (`MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`) and click **Apply**.

### Option B: Manual Web Service Setup
1. Click **New → Web Service** and connect the GitHub repository.
2. Configure:
   - **Environment:** `Node`
   - **Root Directory:** `Digital-Notice-Board-System/backend`
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Add all environment variables listed in Section 4.
4. Click **Create Web Service** and note the assigned URL: `https://<your-api>.onrender.com`.

> **Socket.IO Note:** Render Web Services support persistent WebSockets (`wss://`) natively. The backend listens on `process.env.PORT` bound to `0.0.0.0` in production and enables `trust proxy`.

---

## 3. Frontend Cloud Hosting Setup (Vercel)

1. Sign in to [Vercel](https://vercel.com) and click **Add New → Project**.
2. Import `https://github.com/Web-Programming-IV/MERN-DNBS.git`.
3. Configure project settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `Digital-Notice-Board-System/frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add the frontend environment variables from Section 4 (`VITE_API_URL` and `VITE_SOCKET_URL`).
5. Click **Deploy** and note your live URL: `https://<your-app>.vercel.app`.
6. **SPA Routing & Refresh Support:** Already pre-configured via [`frontend/vercel.json`](frontend/vercel.json) (and [`frontend/public/_redirects`](frontend/public/_redirects) for Netlify/Render Static Sites), so direct navigation or browser refresh on `/admin`, `/admin?tab=analytics`, `/student`, `/explorer`, `/live`, or `/notices/:id` serves `index.html` cleanly without `404` errors.

---

## 4. Environment Variable Configuration

### Backend (`Digital-Notice-Board-System/backend/.env.production.example`)

| Variable | Required | Example / Notes |
| --- | --- | --- |
| `NODE_ENV` | Yes | `production` |
| `PORT` | Platform | Auto-injected by Render (default fallback: `5000`) |
| `MONGODB_URI` | Yes | `mongodb+srv://<user>:<pass>@<cluster>/mern_programming_lab?retryWrites=true&w=majority` |
| `JWT_SECRET` | Yes | Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` (≥ 32 chars) |
| `JWT_EXPIRES_IN` | Optional | `7d` |
| `CLIENT_ORIGIN` | Yes | Exact Vercel origin, e.g. `https://dnbs-campus.vercel.app` (comma-separated for multiple, no trailing slash) |
| `ALLOW_VERCEL_PREVIEWS` | Optional | `false` (set `true` only if you want `*.vercel.app` preview branches allowed) |
| `TRUST_PROXY` | Optional | `true` (automatically enabled when `NODE_ENV=production`) |
| `MONGOOSE_AUTO_INDEX` | Optional | `true` on initial deploy to create EXP 9 compound & text indexes |

### Frontend (`Digital-Notice-Board-System/frontend/.env.production.example`)

| Variable | Required | Example / Notes |
| --- | --- | --- |
| `VITE_API_URL` | Yes | `https://<your-api>.onrender.com/api` (include `/api`, no trailing slash) |
| `VITE_SOCKET_URL` | Optional | `https://<your-api>.onrender.com` (defaults to `VITE_API_URL` without `/api`) |

---

## 5. Connecting Frontend and Backend

1. Deploy backend first → obtain `https://<your-api>.onrender.com`.
2. Deploy frontend on Vercel with `VITE_API_URL=https://<your-api>.onrender.com/api` and `VITE_SOCKET_URL=https://<your-api>.onrender.com`.
3. Update `CLIENT_ORIGIN` on Render to the exact Vercel URL (e.g., `https://<your-app>.vercel.app`) — **no trailing slash**.
4. Trigger a manual redeploy (or save env vars) on Render so the updated CORS allowlist takes effect for both REST endpoints and Socket.IO handshakes.

---

## 6. Production Build (Local Verification)

Run from `Digital-Notice-Board-System/`:

```powershell
# Backend dependency check & production startup test
npm --prefix backend ci
$env:NODE_ENV="production"
# Ensure MONGODB_URI, JWT_SECRET (>=32 chars), and CLIENT_ORIGIN are set in shell
npm --prefix backend start

# Frontend production build & preview
npm --prefix frontend ci
$env:VITE_API_URL="https://<your-api>.onrender.com/api"
npm --prefix frontend run build
npm --prefix frontend run preview
```

Vite produces optimized, minified bundles in `frontend/dist/` with code splitting for React, Axios/Socket.IO, and Lucide icons. Source maps are disabled in production (`sourcemap: false`).

---

## 7. Deployment Verification Checklist

After deploying both services, verify each item:

1. **Backend Health API:**
   - `GET https://<your-api>.onrender.com/api/health` → HTTP `200`, `"status": "ok"`, `"environment": "production"`, `"database": { "connected": true }`.
2. **Backend Readiness API:**
   - `GET https://<your-api>.onrender.com/api/health/ready` → HTTP `200`, `"status": "ready"`.
3. **CORS Enforcement:**
   - Allowed origin (`CLIENT_ORIGIN`) receives `Access-Control-Allow-Origin`.
   - Unauthorized origins are rejected cleanly without exposing credentials.
4. **Public Notices & SPA Routing:**
   - Open `https://<your-app>.vercel.app` → homepage loads live notices.
   - Refresh directly on `/login`, `/register`, `/explorer`, `/admin?tab=analytics` → no `404` error.
5. **JWT Auth & RBAC:**
   - Admin login works; student cannot access `/api/analytics/dashboard` (`403 Forbidden`).
6. **EXP 9 Analytics & Pagination:**
   - Open **Admin Dashboard → Advanced MongoDB Analytics** → verify department chart, priority donut, category chart, recent activity, search, date-range filter, and pagination match live Atlas data.
7. **Socket.IO Real-Time:**
   - Verify the live status pill reads **Real-Time Active** and creating/updating a notice updates a second browser tab immediately.

---

## 8. Common Deployment Errors and Solutions

| Symptom / Error | Cause | Fix |
| --- | --- | --- |
| `Invalid production environment configuration: JWT_SECRET must be set` | Missing or placeholder `JWT_SECRET` | Generate a 32+ char hex secret and set it in Render env vars. |
| `MongoDB connection failed: querySrv ENOTFOUND` / timeout | Wrong Atlas URI or IP not allowed | Check Atlas Network Access (`0.0.0.0/0`), DB username/password, and URL-encode special chars in password (`@`, `#`, `:`). |
| CORS error in browser console | `CLIENT_ORIGIN` mismatch or trailing slash | Set `CLIENT_ORIGIN=https://your-app.vercel.app` (exact protocol + domain, no trailing `/`) and redeploy backend. |
| Frontend calls `/api/...` on Vercel and gets 404 | `VITE_API_URL` missing at build time | Add `VITE_API_URL` in Vercel env vars and trigger a **fresh rebuild** (Vite bakes `VITE_*` vars at build time). |
| Refresh on `/admin` returns 404 | Missing SPA rewrite rule | Ensure `frontend/vercel.json` is committed and Root Directory in Vercel is `Digital-Notice-Board-System/frontend`. |
| Socket.IO stuck on `Reconnecting` | Render cold start or wrong `VITE_SOCKET_URL` | Hit `/api/health` to wake the free instance and confirm `VITE_SOCKET_URL` points to the backend `https://` origin without `/api`. |
| `401 Unauthorized` after redeploy | Different `JWT_SECRET` generated or expired token | Sign out and sign in again; keep `JWT_SECRET` stable across deploys. |
