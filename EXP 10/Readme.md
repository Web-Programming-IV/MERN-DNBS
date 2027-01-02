# Experiment 10: Deployment of MERN Application on Cloud

## Title
Production Hardening, Cloud Configuration & Deployment Readiness for DNBS (Render + Vercel + MongoDB Atlas)

## Aim
To prepare and verify the existing **Digital Notice Board System (DNBS)** MERN + JWT + Socket.IO application for secure cloud production deployment using **MongoDB Atlas** (database), **Render** (Node.js/Express/Socket.IO backend), and **Vercel** (React/Vite frontend).

## Software Requirements
- **Database Hosting:** MongoDB Atlas (SRV TLS Cluster)
- **Backend Cloud Hosting:** Render Web Service (`render.yaml` Blueprint)
- **Frontend Cloud Hosting:** Vercel (`vercel.json`) or Netlify/Render Static (`public/_redirects`)
- **Runtime:** Node.js `>=18.0.0`, Vite 6, Express.js v4, Socket.IO v4, Helmet v8

## Algorithm / Procedure
1. **Harden Backend Production Configuration:**
   - Update `backend/src/config/env.js` to fail fast in `NODE_ENV=production` if `MONGODB_URI` is missing, `JWT_SECRET` is missing, shorter than 32 characters, or uses a placeholder value.
   - Normalize `CLIENT_ORIGIN` (comma-separated list, trailing slashes stripped) and bind production server to `0.0.0.0`.
   - Enable `trust proxy` behind cloud reverse proxies (Render/Railway/Nginx).
2. **Centralize & Lock Down CORS (`backend/src/config/cors.js`):**
   - Share a single `createCorsOptions()` helper between Express REST routes and Socket.IO WebSocket handshakes.
   - Allow only exact configured origins (plus optional `*.vercel.app` previews when `ALLOW_VERCEL_PREVIEWS=true`).
3. **Production Database & Health Endpoints:**
   - Configure MongoDB Atlas connection pooling (`maxPoolSize: 10`, `serverSelectionTimeoutMS: 10000`) and sanitized URI previews in `db.js` (mask credentials and strip query strings in production).
   - Provide `GET /api/health` (full status, environment, uptime, runtime memory, masked DB status, Socket.IO status) and `GET /api/health/ready` (returns `200 ready` when connected, `503 unavailable` when disconnected).
4. **Prepare Frontend Production Build & SPA Routing:**
   - Update `frontend/src/services/api.js` so production builds never silently hardcode `localhost:5000`; resolve `VITE_API_URL` and `VITE_SOCKET_URL` dynamically with trailing-slash normalization.
   - Configure code splitting (`react`, `network`, `icons` vendor chunks) and `sourcemap: false` in `frontend/vite.config.js`.
   - Add `frontend/vercel.json` (SPA rewrite to `/index.html`, security headers, immutable asset cache headers) and `frontend/public/_redirects` for Netlify/Render Static Sites.
5. **Create Cloud Infrastructure & Safe Environment Templates:**
   - Add root `render.yaml` Blueprint specifying `rootDir`, `buildCommand`, `startCommand`, `healthCheckPath: /api/health`, and `sync: false` for all secrets.
   - Add `backend/.env.production.example` and `frontend/.env.production.example` with zero real credentials.
   - Write complete 8-section deployment guide in [`Digital-Notice-Board-System/DEPLOYMENT.md`](../Digital-Notice-Board-System/DEPLOYMENT.md).
6. **Verify Production Build & Readiness:**
   - Run `npm --prefix frontend run build` and `node backend/src/scripts/verifyDeployment.js`.
   - Verify no `.env` files are tracked in Git.

## Important Implementation Details
- **Zero Secrets Committed:** All real credentials remain out of Git; `.gitignore` ignores `.env` and `.env.*` while allowing `*.example`.
- **No `localhost` Lock-In:** Production backend never falls back to `127.0.0.1` MongoDB; production frontend reads `VITE_API_URL` / `VITE_SOCKET_URL` and falls back to relative `/api` if omitted.
- **Graceful Shutdown:** `server.js` handles `SIGINT`/`SIGTERM` by closing Socket.IO, HTTP server, and Mongoose cleanly.
- **Production Error Sanitization:** `errorMiddleware.js` returns structured JSON without stack traces or internal DB details.

## Source Code References (`Source Code/`)
- `render.yaml` — Render Web Service Blueprint
- `DEPLOYMENT.md` — Complete 8-section cloud deployment guide
- `backend/src/config/env.js` — Strict production environment validation
- `backend/src/config/cors.js` — Shared Express & Socket.IO CORS allowlist
- `backend/src/config/db.js` — Atlas pooling, listeners & production URI masking
- `backend/src/app.js` & `backend/src/server.js` — `trust proxy`, `morgan('combined')`, `0.0.0.0` binding
- `backend/src/controllers/healthController.js` — `/api/health` & `/api/health/ready`
- `backend/src/socket/socketServer.js` — Shared CORS configuration for WebSockets
- `backend/src/scripts/verifyDeployment.js` — Automated 14-check production verification suite
- `backend/.env.production.example` & `frontend/.env.production.example` — Safe templates
- `frontend/src/services/api.js` — Environment-driven API & Socket.IO base URLs
- `frontend/vite.config.js` — Optimized production build & chunk splitting
- `frontend/vercel.json` & `frontend/public/_redirects` — SPA refresh routing & security headers

## Verification Results
- **Automated Deployment Readiness (`verifyDeployment.js`):** **14/14 passed**
  - Rejects missing `MONGODB_URI`/`JWT_SECRET`, placeholder secrets, and weak secrets (`<32 chars`).
  - Verifies `/api/health` (`200`, masked URI), `/api/health/ready` (`503` when DB disconnected), CORS allowlist + trailing-slash normalization + unauthorized origin blocking, Helmet headers, clean 404 JSON without stack traces, `vercel.json` rewrites, config files, and zero tracked `.env` files.
- **Frontend Production Build (`vite build`):** **Passed** (`1708 modules transformed`, built in `3.26s`, `0` errors).
- **Live Cloud Deployment Status:** Ready to deploy; cloud account actions were not executed automatically because Render/Vercel authorization is required.

## Output Screenshots (`Output/`)
- `Output/Production_Build_Success.png` — Actual `vite build` production chunk output & `verifyDeployment.js` **14/14 passed** result
- `Output/Deployment_Configuration.png` — Actual `render.yaml`, `frontend/vercel.json`, `_redirects`, and safe `.env.production.example` templates
- `Output/Production_Health_API.png` — Live Express responses in `NODE_ENV=production` from `GET /api/health` (`200 OK`, masked URI) and `GET /api/health/ready` (`503 Service Unavailable` when DB disconnected)
- `Output/System_Status_Readiness.png` — Live DNBS v4.0 System Status, REST API Explorer & Cloud Deployment Readiness UI (`/system`)

![Production Build & Cloud Readiness Verification](Output/Production_Build_Success.png)
![Cloud Deployment Configuration](Output/Deployment_Configuration.png)
![Production Health & Readiness API](Output/Production_Health_API.png)
![System Status & Deployment Readiness UI](Output/System_Status_Readiness.png)

> **Post-Deployment Screenshot:** Once you deploy on Render & Vercel following [`DEPLOYMENT.md`](../Digital-Notice-Board-System/DEPLOYMENT.md), capture and add `Output/Deployed_Application_Live.png` showing the live `https://*.vercel.app` DNBS application connected to Render & MongoDB Atlas.

## Result
Successfully hardened the existing DNBS MERN + Socket.IO application for cloud deployment, verified environment validation, CORS, health/readiness endpoints, SPA routing rewrites, and optimized production builds with **14/14 checks passing** and zero exposed secrets.
