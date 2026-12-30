# Experiment 07: Real-Time Web Application using WebSockets

## Title
Real-Time Campus Notice Delivery with Socket.IO & JWT Authentication

## Aim
To implement bidirectional, real-time WebSocket communication using **Socket.IO** inside the existing **Digital Notice Board System (DNBS)** so that newly created, updated, retargeted, or deleted notices are pushed instantaneously to the appropriate **Admin** and **Student department rooms** without requiring a page refresh.

## Requirements / Tools Used
- Node.js & Express.js (`http.createServer(app)`)
- **Socket.IO** (`socket.io` on backend, `socket.io-client` on frontend)
- JSON Web Tokens (`jsonwebtoken`) & MongoDB Atlas `User` verification
- React 18 Context API (`SocketContext.jsx`), Lucide React icons
- Automated verification suite (`backend/src/scripts/verifyRealtimeWS.js`)

## Key Features Implemented
- **Real-Time Notice Lifecycle Events:** Automatically emits `notice:created`, `notice:updated`, and `notice:deleted` from `noticeController.js`.
- **Department-Based Room Isolation:**
  - `role:admin` — receives all notice events (including Drafts, Scheduled, Expired) plus live online presence counts (`presence:update`).
  - `dept:All Departments` — all authenticated users receive campus-wide active notices.
  - `dept:<DEPT>` — students receive department-specific notices only for their own department (zero cross-department leakage).
  - Handles department retargeting (`CSE` → `ECE`) and unpublishing (`Published` → `Draft`) safely using Socket.IO `.except()` so overlapping rooms never trigger duplicate notifications.
- **JWT-Authenticated WebSocket Handshake:** Verifies `socket.handshake.auth.token` before database lookup; unauthenticated or forged connections are rejected immediately (`UNAUTHORIZED` / `INVALID_TOKEN`).
- **Unread Count, Drawer & Actionable Toasts:** Slide-over `NotificationPanel.jsx`, topbar bell badge counter, sidebar unread pill, rich toast alerts with direct **View →** link, and Mark Read / Mark All Read / Clear actions.
- **Duplicate Prevention & Reconnection Handling:** Deterministic `eventId` deduplication (`seenRef`), per-user `localStorage` persistence, automatic reconnection with resync, and live connection state indicator (`Live Sync` / `Connecting…` / `Sync Offline`).
- **Live Activity Console (`/live`):** Displays connection state, Socket ID, subscribed rooms, deduplicated event count, notification inbox, and real-time event stream log.

## Source Code Structure (`Source Code/`)
- `backend/src/socket/socketServer.js` — Socket.IO gateway, JWT auth middleware, room targeting, `.except()` deduplication, presence tracking & emitters
- `backend/src/server.js` — Attaches Socket.IO to HTTP server with graceful shutdown
- `backend/src/controllers/noticeController.js` — Emits real-time events on create, update, and delete
- `backend/src/controllers/authController.js` — Syncs Socket.IO department rooms when a student updates their department
- `backend/src/scripts/verifyRealtimeWS.js` — Automated WebSocket verification suite
- `frontend/src/context/SocketContext.jsx` — Managed Socket.IO client, deduplication guard, reconnection & subscription API
- `frontend/src/context/ToastContext.jsx` & `components/ToastContainer.jsx` — Actionable notification toasts
- `frontend/src/components/NotificationPanel.jsx` — Slide-over live notification drawer
- `frontend/src/components/LiveStatusPill.jsx` — Live connection status badge
- `frontend/src/pages/LiveUpdatesPage.jsx` — Real-time notification inbox & event stream console (`/live`)

## Output Screenshots
- `Output/WS_Live_Updates_Console.png` — Live `/live` console showing a real-time `notice:created` urgent CSE event, toast alert, unread badge, Socket ID, and subscribed rooms
- `Output/WS_Notification_Drawer.png` — Slide-over Notification Drawer showing live unread notification pushed without page refresh
- `Output/WS_Health_Realtime_Metrics.png` — Live `GET /api/health` JSON reporting MongoDB Atlas connectivity and real-time Socket.IO gateway metrics

![Live Updates Console](Output/WS_Live_Updates_Console.png)
![Notification Drawer](Output/WS_Notification_Drawer.png)
![Health Realtime Metrics](Output/WS_Health_Realtime_Metrics.png)

## Verification Results
- **Automated WebSocket Suite (`npm run verify:ws`):** **14/14 passed** (unauthorized/invalid JWT rejected, room setup, `/api/health` realtime count, CSE/ECE isolation, Draft privacy, `CSE → ECE` retargeting, duplicate-free campus broadcast, live delete broadcast, and EXP 8 sorting).
- **Production frontend build (`vite build`):** Passed (`1706 modules transformed`, `0` errors).

## Result
Successfully implemented and verified real-time WebSocket communication using Socket.IO inside the Digital Notice Board System with JWT security, department-based room isolation, unread badge/drawer/toasts, duplicate prevention, and automatic reconnection handling.
