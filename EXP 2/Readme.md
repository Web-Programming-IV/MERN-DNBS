# Experiment 02: Building REST APIs with Express.js and MongoDB

## Title
Building REST APIs with Express.js & MongoDB — Notice Management CRUD & Lifecycle Queries

## Aim
To design Mongoose schemas (`User` and `Notice`) and build RESTful CRUD API endpoints in Express.js supporting academic announcements, examination updates, college events, department-wise targeting, scheduled publishing, expiry dates, and aggregate statistics.

## Requirements / Tools Used
- Node.js (v20+), Express.js (v4), Mongoose ODM
- MongoDB Atlas (`mern_programming_lab` database)
- REST API testing (`curl`, Postman, and automated E2E script `scripts/verifyDnbsE2E.js`)

## Algorithm / Procedure
1. Define the `User` Mongoose schema with `role` (`admin` / `student`), `department`, `registerNumber`, unique lowercase `email`, and hidden `passwordHash`.
2. Define the `Notice` Mongoose schema with `title`, `description`, `category`, `department`, `priority`, `pinned`, `status` (`Draft` / `Published`), `publishAt`, `expiresAt`, and `createdBy` reference.
3. Add a `lifecycleState` virtual (`Draft`, `Scheduled`, `Active`, `Expired`) and pre-validate hook ensuring `expiresAt > publishAt`.
4. Implement database query, filtering, search, pagination, and stats logic in `services/noticeService.js`.
5. Build Express controllers (`controllers/noticeController.js`) wrapped in `asyncHandler` and mount routes under `/api/notices`.
6. Create `scripts/seed.js` for explicit environment-driven seeding and verify every CRUD endpoint against MongoDB Atlas using `scripts/verifyDnbsE2E.js`.

## Key REST Endpoints
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/notices/meta` | Public | Categories, departments, priorities, and status options |
| `GET` | `/api/notices/public` | Public | Active campus-wide announcements |
| `GET` | `/api/notices` | Authenticated | Role-aware notice list with search & filters |
| `GET` | `/api/notices/stats` | Authenticated | Role-aware KPI aggregate counts |
| `GET` | `/api/notices/:id` | Authenticated | Single notice detail (role/department checked) |
| `POST` | `/api/notices` | Admin Only | Create notice (`201 Created`) |
| `PUT` | `/api/notices/:id` | Admin Only | Update notice (`200 OK`) |
| `DELETE` | `/api/notices/:id` | Admin Only | Delete notice (`200 OK`) |

## Source Code Structure (`Source Code/`)
- `config/db.js` — Mongoose connection manager
- `models/User.js` & `models/Notice.js` — Validated database schemas
- `services/noticeService.js` — Filtering, department isolation, stats, and CRUD operations
- `controllers/noticeController.js` & `routes/noticeRoutes.js` — REST API layer
- `scripts/seed.js` & `scripts/verifyDnbsE2E.js` — Seeding and live E2E verification

## Output Screenshots
- `Output/REST_API_Public_Notices.png` — Live `GET /api/notices/public` JSON output from MongoDB Atlas
- `Output/REST_API_Metadata.png` — Live `GET /api/notices/meta` JSON response
- `Output/Admin_CRUD_Table.png` — Persisted MongoDB notices rendered in the Admin Dashboard table

![REST API Public Notices](Output/REST_API_Public_Notices.png)
![REST API Metadata](Output/REST_API_Metadata.png)
![Admin CRUD Table](Output/Admin_CRUD_Table.png)

### Design System v4.0 Interactive REST API Explorer
- `Output/DNBS_v4_API_Explorer.png` — Live interactive REST API Explorer & response inspector (`/system`) showing HTTP status, latency (`ms`), and Copy JSON support

![DNBS v4.0 API Explorer](Output/DNBS_v4_API_Explorer.png)

## Result
Successfully implemented and verified Express.js REST APIs backed by MongoDB Atlas with full CRUD operations, schema validation, department filtering, and scheduled expiry logic.
