# Digital Notice Board System (DNBS)

A complete full-stack **Digital Notice Board System** built on the **MERN Stack** (MongoDB Atlas, Express.js, React.js + Vite, Node.js). Designed as a unified campus communication portal with **role-based Admin and Student logins**, **department-wise notices**, scheduled publishing & expiry lifecycle, form validation, centralized error handling, and light/dark responsive UI.

## Features

- **Role-Based JWT Authentication:**
  - Student Registration (`POST /api/auth/register`) with `bcryptjs` password hashing (12 salt rounds). Server always assigns `role: "student"` (no public admin privilege escalation).
  - Admin & Student Login (`POST /api/auth/login`) issuing signed HS256 JWT tokens.
  - Protected Profile Management (`PUT /api/auth/profile`) allowing students to update name, register number, department, and bio.
- **Admin Notice Management Dashboard (`/admin`):**
  - KPI stat cards: Total, Active, Scheduled, Drafts, Expired, Urgent Active.
  - Full **Create, Edit, Pin, Draft/Publish, and Delete** notice workflows with confirmation modal.
  - Filter by Search, Category (`Academic`, `Examination`, `Events`, `Holidays`, `Department`, `General`), Department (`All Departments`, `CSE`, `IT`, `ECE`, `EEE`, `MECH`, `CIVIL`, `AI&DS`, `MBA`), and Lifecycle Status.
  - Switchable Table and Card views.
- **Student Notice Board Dashboard (`/student`):**
  - Personalized feed showing active published notices relevant to the student's **department** plus campus-wide (`All Departments`) announcements.
  - Never exposes Drafts, Expired notices, or other departments' private notices.
  - Tabs for **For Me**, **My Department Only**, **All Campus**, plus quick category chips (`Academic`, `Examination`, `Events`).
- **Notice Detail & Print View (`/notices/:id`):** Clean readable view with author info, publish/expiry timestamps, priority badges, and one-click print support.
- **Public Campus Home Page (`/`):** Live preview of active campus-wide announcements (`GET /api/notices/public`).
- **Responsive Design & Light/Dark Mode:** Crisp white and deep navy/blue design system supporting desktop, tablet, and mobile viewports.

## Technical Foundation (6 Web Programming Concepts Integrated)

| Concept | Implementation in DNBS |
| --- | --- |
| 1. MERN Stack Architecture | Decoupled Vite + React frontend (`5173`), Express + Node API (`5000`), MongoDB Atlas (`mern_programming_lab`) |
| 2. Express REST APIs & MongoDB | `User` & `Notice` Mongoose models, full CRUD on `/api/notices`, lifecycle & department queries, stats aggregation |
| 3. React Frontend | React Router v6, reusable cards/modals/badges, `useState`, `useEffect`, `useCallback`, responsive CSS3 design system |
| 4. JWT Authentication | `bcryptjs` hashing, `requireAuth` & `requireRole('admin')` middleware, Axios Bearer interceptor, role-gated routes |
| 5. Form Validation & Error Handling | Dual-layer client + Express validation (required fields, email, password strength, expiry > publish date), centralized `errorMiddleware.js`, toast alerts |
| 6. Full-Stack Integration | Live MongoDB Atlas persistence, honest `/api/health` status pill, loading states, admin/student role separation |

## API Endpoints

### System
- `GET /api/health` — Backend uptime, runtime metrics, Socket.IO presence, and masked MongoDB Atlas status
- `GET /api/health/ready` — Readiness probe (`200 ready` when DB connected, `503 unavailable` otherwise)
- `POST /api/health/db/retry` — Retry MongoDB connection

### Authentication
- `POST /api/auth/register` — Register a student account
- `POST /api/auth/login` — Sign in as Admin or Student
- `GET /api/auth/me` — Get signed-in user profile (`Bearer JWT`)
- `PUT /api/auth/profile` — Update signed-in user profile (`Bearer JWT`)

### Notices
- `GET /api/notices/meta` — Dropdown metadata (categories, departments, priorities, statuses)
- `GET /api/notices/public` — Active campus-wide announcements for landing page
- `GET /api/notices` — Role-aware notice list (`Bearer JWT`)
- `GET /api/notices/advanced` — Role-aware aggregation search, filtering, date-range, sorting, author `$lookup`, and server-side pagination (`Bearer JWT`)
- `GET /api/notices/stats` — Role-aware KPI counts (`Bearer JWT`)
- `GET /api/notices/:id` — Single notice details (`Bearer JWT`)
- `POST /api/notices` — Create notice (`Admin only`)
- `PUT /api/notices/:id` — Update notice (`Admin only`)
- `DELETE /api/notices/:id` — Delete notice (`Admin only`)

### Advanced MongoDB Analytics (EXP 9 – Admin Only)
- `GET /api/analytics/dashboard` — Full `$facet` dashboard aggregation (summary, department, priority, category, monthly trend, recent activity)
- `GET /api/analytics/departments` — Department-wise `$group` / `$project` / `$sort` statistics
- `GET /api/analytics/priorities` — Priority-wise breakdown (`Urgent`, `Important`, `Normal`)
- `GET /api/analytics/categories` — Category-wise breakdown with urgent counts
- `GET /api/analytics/recent` — Recent notice activity joined with `users` via `$lookup` + `$limit`
- `GET /api/analytics/indexes` — Active MongoDB indexes on the `notices` collection

## Cloud Deployment (EXP 10)

See [`DEPLOYMENT.md`](DEPLOYMENT.md) for the complete step-by-step guide covering MongoDB Atlas, Render (`../render.yaml`), Vercel (`frontend/vercel.json`), environment variables, CORS, Socket.IO, SPA routing, and troubleshooting.

## Running Verification Suites

```powershell
npm.cmd --prefix backend run verify:deploy     # EXP 10 cloud readiness (14 checks)
npm.cmd --prefix backend run verify:analytics  # EXP 9 live MongoDB aggregation suite
npm.cmd run verify:e2e                         # EXP 1–8 live Atlas E2E suite
npm.cmd --prefix backend run verify:ws         # EXP 7–8 Socket.IO & sorting suite
```

## Running the Project

```powershell
# From mern-programming-lab/
npm.cmd run dev
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000`
- **Health Check:** `http://localhost:5000/api/health`

## Seeding an Admin Account & Sample Notices

Add these optional variables to `backend/.env` (never commit `.env`), then run `npm.cmd run seed`:

```env
SEED_ADMIN_NAME=Campus Administrator
SEED_ADMIN_EMAIL=admin@college.edu
SEED_ADMIN_PASSWORD=StrongAdminPassword1
```

```powershell
npm.cmd run seed
```

## Live End-to-End Verification

```powershell
npm.cmd run verify:e2e
```

Tests real MongoDB Atlas connectivity, student registration & privilege-escalation prevention, admin login, JWT validation, role-based access (`403` for students on admin routes/drafts), department-wise filtering, full CRUD, persistence across a backend restart, and automatic cleanup.
