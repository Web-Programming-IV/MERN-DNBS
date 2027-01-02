# Digital Notice Board System (DNBS) – MERN Stack (EXP 1–10)

A complete, full-stack, real-time, cloud-ready **Digital Notice Board System (DNBS)** for **Hindustan Institute of Technology**, built with **MongoDB Atlas, Express.js, React 18 (Vite), Node.js, JWT Authentication, and Socket.IO**.

Designed with **Design System v4.0** (Light & Dark themes, responsive sidebar shell, tabular numerals, accessible focus rings, institutional print letterhead, live REST API Explorer, and cloud readiness view) covering role-based **Admin** and **Student** workspaces, department-wise notice targeting, scheduled publishing & expiry lifecycle, instant WebSocket alerts, live MongoDB-to-React Notice Explorer, **Advanced MongoDB Aggregation Analytics** (EXP 9), and **Cloud Production Deployment Readiness** for Render + Vercel + MongoDB Atlas (EXP 10).

---

## Objectives

- Build a scalable, decoupled **MERN stack** architecture for centralized campus communication.
- Persist users and notices in **MongoDB Atlas** with validated Mongoose schemas (`Draft`, `Scheduled`, `Active`, `Expired`).
- Enforce secure **role-based JWT authentication** (`admin` and `student`) with `bcryptjs` password hashing.
- Deliver a polished, responsive **React 18 + Vite** Design System v3.0 (Sidebar workspace, Light & Dark modes, shimmer skeleton loaders, split-screen auth).
- Provide **real-time WebSocket notifications** (`Socket.IO`) with department-based room isolation, unread badge, drawer, actionable toasts, and deduplication.
- Integrate **live MongoDB-to-React data display** with dynamic search, multi-facet filtering, sorting, and automatic real-time updates.

---

## Main Features

- **Public Campus Home (`/`):** Hero overview, live active notice count, department strip, category highlights, and real public MongoDB Atlas feed (`GET /api/notices/public`).
- **Split-Screen Authentication (`/login`, `/register`):** Clean role-based login and student registration with department selector, live password strength meter, requirement checklist, and server-enforced `role: "student"`.
- **Admin Dashboard (`/admin`):** Sidebar portal with 6 clickable KPI cards, live online WebSocket presence pill, Create/Edit/Pin/Draft/Publish/Delete workflows, confirmation modal, switchable Table & Cards views, and real-time sync.
- **Student Notice Board (`/student`):** Personalized feed (`For Me`, `<Dept> Only`, `All Campus`), category chips, debounced search, strict isolation from Drafts/Expired/other departments, and zero-refresh updates.
- **MongoDB Notice Explorer (`/explorer` – EXP 8):** Live querying from MongoDB Atlas with search, category/department/priority/status filters, server-side sorting (`newest`, `oldest`, `priority`, `expiry`, `title`), active filter chips, collapsible REST Query Preview, Cards/Table views, and auto-sync.
- **Real-Time Activity Console (`/live` – EXP 7):** Socket.IO connection status, Socket ID, subscribed rooms, deduplicated event count, notification inbox, live event stream log, slide-over `NotificationPanel`, unread bell badge, and actionable toast alerts.
- **Notice Detail & Print View (`/notices/:id`):** Category-accented circular layout, metadata grid, live update banner if edited while open, and print support (`window.print()`).
- **Profile & Settings (`/profile`):** Update name, department (syncing WebSocket rooms automatically), register number, and bio.

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router v6, Axios, Socket.IO Client, Lucide React, CSS3 Design System v3.0 (Light & Dark Mode) |
| **Backend** | Node.js, Express.js v4, Socket.IO, Helmet, CORS, Morgan, Centralized Error Handling |
| **Database** | MongoDB Atlas (`mern_programming_lab`), Mongoose ODM |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken` HS256), `bcryptjs` (12 salt rounds), RBAC (`admin` / `student`), JWT-verified WebSocket handshakes |
| **Verification** | Automated Atlas E2E (`verifyDnbsE2E.js`), Automated Socket.IO Suite (`verifyRealtimeWS.js`), Chrome DevTools Protocol live screenshot capture |

---

## MERN & Real-Time Architecture

```text
React 18 + Vite Client (Port 5173)
   ├── Axios REST Client (Bearer JWT)
   └── Socket.IO Client (JWT Handshake Auth + Reconnect + Dedupe)
          │
          ▼
Express.js + HTTP Server + Socket.IO Gateway (Port 5000)
   ├── REST: /api/health, /api/auth, /api/notices
   ├── WS Rooms: role:admin · role:student · dept:All Departments · dept:<DEPT>
   ├── Middleware: requireAuth · requireRole · validateMiddleware · errorMiddleware
   └── Services & Controllers (authService, noticeService, socketServer)
          │
          ▼
MongoDB Atlas Cluster (Database: mern_programming_lab)
   ├── users   (role: admin | student, passwordHash excluded from JSON)
   └── notices (category, department, priority, pinned, publishAt, expiresAt)
```

---

## Project Folder Structure

```text
MERN-DNBS/
├── .gitignore
├── README.md
├── Digital-Notice-Board-System/        # Complete runnable MERN + Socket.IO application
│   ├── backend/
│   └── frontend/
├── EXP 1/                              # Introduction to MERN Stack (Source Code, Output, Readme, DOCX/PDF)
├── EXP 2/                              # Building REST APIs with Express.js & MongoDB
├── EXP 3/                              # Building the Frontend with React
├── EXP 4/                              # User Authentication with JWT
├── EXP 5/                              # Form Validation and Error Handling in React
├── EXP 6/                              # Connecting Frontend with Backend (Full-Stack)
├── EXP 7/                              # Real-Time Web Application using WebSockets (Socket.IO)
├── EXP 8/                              # Integrating MongoDB with React for Data Display
├── EXP 9/                              # Advanced Data Operations with MongoDB (Aggregations, Indexing & Pagination)
├── EXP 10/                             # Deployment of MERN Application on Cloud (Render + Vercel + Atlas)
└── render.yaml                         # Render Web Service Blueprint for DNBS Backend API
```

---

## Installation & Execution

### 1. Clone the Repository
```bash
git clone https://github.com/Web-Programming-IV/MERN-DNBS.git
cd MERN-DNBS/Digital-Notice-Board-System
```

### 2. Configure Environment Variables
Copy the safe templates (never commit real `.env` files):

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Update `backend/.env` with your MongoDB URI and a strong random `JWT_SECRET`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/mern_programming_lab?retryWrites=true&w=majority
JWT_SECRET=<your_random_secret_at_least_32_characters>
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173

# Optional seed variables (used only when running npm run seed)
SEED_ADMIN_NAME=Campus Administrator
SEED_ADMIN_EMAIL=admin@college.edu
SEED_ADMIN_PASSWORD=<strong_admin_password>
```

### 3. Install Dependencies
```powershell
npm.cmd install
npm.cmd --prefix backend install
npm.cmd --prefix frontend install
```

### 4. Seed Sample Notices (Optional) & Run
```powershell
npm.cmd run seed
npm.cmd run dev
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000`
- **Health & Realtime Status:** `http://localhost:5000/api/health`

### 5. Production Build & Automated Verification
```powershell
npm.cmd run build
npm.cmd run verify:e2e
npm.cmd --prefix backend run verify:ws
```

---

## Experiments Overview (EXP 1 – EXP 10)

| Exp | Title | Folder | Highlights |
| --- | --- | --- | --- |
| **EXP 1** | Introduction to MERN Stack | [EXP 1/Readme.md](EXP%201/Readme.md) | Architecture, modern homepage, mobile layout & live health API |
| **EXP 2** | Building REST APIs with Express.js & MongoDB | [EXP 2/Readme.md](EXP%202/Readme.md) | Mongoose schemas, public/protected CRUD & metadata APIs |
| **EXP 3** | Building the Frontend with React | [EXP 3/Readme.md](EXP%203/Readme.md) | Sidebar dashboards, cards view, shimmer loaders & dark mode |
| **EXP 4** | User Authentication with JWT | [EXP 4/Readme.md](EXP%204/Readme.md) | Bcrypt hashing, JWT RBAC, split-screen login & registration |
| **EXP 5** | Form Validation and Error Handling in React | [EXP 5/Readme.md](EXP%205/Readme.md) | Dual-layer validation, password meter & error pipeline |
| **EXP 6** | Connecting Frontend with Backend | [EXP 6/Readme.md](EXP%206/Readme.md) | Full-stack CRUD modal, print detail view & mobile responsive UI |
| **EXP 7** | Real-Time Web Application using WebSockets | [EXP 7/Readme.md](EXP%207/Readme.md) | Socket.IO JWT rooms, live console, drawer, toasts & dedupe |
| **EXP 8** | Integrating MongoDB with React for Data Display | [EXP 8/Readme.md](EXP%208/Readme.md) | Notice Explorer, search, filters, sorting & auto-sync |
| **EXP 9** | Advanced Data Operations with MongoDB | [EXP 9/Readme.md](EXP%209/Readme.md) | `$facet`/`$match`/`$group`/`$lookup`/`$sort`/`$limit` analytics, indexes, date-range & pagination |
| **EXP 10** | Deployment of MERN Application on Cloud | [EXP 10/Readme.md](EXP%2010/Readme.md) | Production env hardening, CORS, `/api/health/ready`, `render.yaml`, `vercel.json` & [DEPLOYMENT.md](Digital-Notice-Board-System/DEPLOYMENT.md) |

---

## Actual Application Screenshots

### Upgraded DNBS v4.0 UI (Hindustan Institute of Technology)
![DNBS v4 Homepage](EXP%201/Output/DNBS_v4_Homepage.png)
![DNBS v4 Mobile](EXP%201/Output/DNBS_v4_Homepage_Mobile.png)
![DNBS v4 API Explorer & System Status](EXP%202/Output/DNBS_v4_API_Explorer.png)
![DNBS v4 Login](EXP%204/Output/DNBS_v4_Login.png)
![DNBS v4 Register](EXP%204/Output/DNBS_v4_Register.png)

### EXP 1 – Homepage & Mobile Responsive UI (Baseline)
![Homepage](EXP%201/Output/MERN_Project_Homepage.png)
![Homepage Mobile](EXP%201/Output/MERN_Homepage_Mobile.png)

### EXP 3 – Student Dashboard, Admin Cards & Dark Mode
![Student Dashboard](EXP%203/Output/React_Student_Dashboard.png)
![Admin Cards View](EXP%203/Output/React_Admin_Cards_View.png)
![Admin Dark Mode](EXP%203/Output/React_Dark_Mode_UI.png)

### EXP 4 & EXP 5 – Split-Screen Auth & Form Validation
![Login Page](EXP%204/Output/JWT_Login_Page.png)
![Registration Page](EXP%204/Output/JWT_Student_Registration.png)
![Login Validation](EXP%205/Output/Form_Validation_Login_Error.png)

### EXP 6 – Full-Stack Create Modal, Notice Detail & Mobile View
![Create Notice Modal](EXP%206/Output/Frontend_Backend_Integration_Create.png)
![Notice Detail](EXP%206/Output/Frontend_Backend_Notice_Detail.png)
![Student Mobile](EXP%206/Output/Frontend_Backend_Mobile_Responsive.png)

### EXP 7 – Real-Time WebSocket Console & Notification Drawer
![Live Updates Console](EXP%207/Output/WS_Live_Updates_Console.png)
![Notification Drawer](EXP%207/Output/WS_Notification_Drawer.png)

### EXP 8 – MongoDB-to-React Notice Explorer
![Explorer Cards View](EXP%208/Output/MongoDB_Explorer_Cards_View.png)
![Explorer Table View](EXP%208/Output/MongoDB_Explorer_Table_View.png)
![Explorer Student Scoped](EXP%208/Output/MongoDB_Explorer_Student_Scoped.png)

### EXP 9 – Advanced MongoDB Analytics (Live Atlas Data)
![Analytics Dashboard Overview](EXP%209/Output/Analytics_Dashboard_Overview.png)
![Analytics Pipeline & Indexes](EXP%209/Output/Analytics_Department_Aggregation.png)
![Analytics Search, Filter & Pagination](EXP%209/Output/Analytics_Search_Filter_Pagination.png)

### EXP 10 – Production Build, Cloud Config & Health API
![Production Build Success](EXP%2010/Output/Production_Build_Success.png)
![Deployment Configuration](EXP%2010/Output/Deployment_Configuration.png)
![Production Health API](EXP%2010/Output/Production_Health_API.png)
![System Status & Readiness UI](EXP%2010/Output/System_Status_Readiness.png)

---

## Testing & Verification Summary

**Total automated live checks passing: 75 passed, 0 failed.**

- **Frontend production build (`vite build`):** Passed (`1709 modules transformed`, `0` errors, chunk splitting active)
- **Live EXP 9 Aggregation Suite (`npm --prefix backend run verify:analytics`):** **21 passed, 0 failed**
  - Covers RBAC (`401`/`403`), `$facet` totals vs `countDocuments()`, department/priority/category exact counts, `$lookup` author join with `$limit`, **9 active MongoDB indexes** including `notice_text_search`, pagination, sorting (`priority`, `category`), date-range filtering, student scoping, and `400 INVALID_QUERY` validation.
- **Live MongoDB Atlas E2E Suite (`npm run verify:e2e`):** **26 passed, 0 failed**
  - Covers Atlas connectivity, student registration & privilege-escalation prevention, admin login, JWT protection (`401`/`403`), date validation, department isolation, draft privacy, full CRUD, persistence across backend restart, stats, and automatic cleanup.
- **Live WebSocket & Sorting Suite (`npm run verify:ws`):** **14 passed, 0 failed**
  - Covers unauthorized/invalid JWT rejection, role & department rooms, live `/api/health` realtime count, CSE/ECE isolation, Draft privacy, `CSE → ECE` retargeting, duplicate-free campus broadcasts, live delete broadcasts, and EXP 8 MongoDB sorting queries.
- **EXP 10 Deployment Readiness Suite (`npm --prefix backend run verify:deployment`):** **14 passed, 0 failed**
  - Covers strict production env validation, masked MongoDB URI, `/api/health` (`200`) & `/api/health/ready` (`503` when DB disconnected), CORS allowlist/normalization/blocking, Helmet headers, clean 404 JSON without stack traces, `vercel.json` rewrites, config files, and zero tracked `.env` files.
