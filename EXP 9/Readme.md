# Experiment 09: Advanced Data Operations with MongoDB

## Title
Advanced MongoDB Aggregation Pipelines, Indexing, Analytics & Server-Side Pagination in DNBS

## Aim
To implement and demonstrate advanced **MongoDB** data operations inside the existing **Digital Notice Board System (DNBS)** Admin Dashboard using aggregation pipelines (`$match`, `$group`, `$sort`, `$project`, `$lookup`, `$limit`, `$skip`, `$facet`), compound and text indexes, date-range filtering, multi-facet searching, sorting, server-side pagination, and input validation backed by real MongoDB Atlas data.

## Software Requirements
- **Database:** MongoDB Atlas (`mern_programming_lab`) & Mongoose ODM v8
- **Backend:** Node.js, Express.js v4, JWT RBAC (`requireAuth`, `requireRole('admin')`), Socket.IO
- **Frontend:** React 18, Vite 6, Axios, Lucide React, DNBS CSS Design System v3.0 (Light & Dark Mode)
- **Verification:** `backend/src/scripts/verifyAnalytics.js` (automated live Atlas aggregation suite)

## Algorithm / Procedure
1. **Optimize MongoDB Indexes (`Notice.js`):**
   - Preserve existing single-field and compound indexes (`status + publishAt + expiresAt`, `department + category + pinned + publishAt`).
   - Add analytics & query indexes: `{ priority: 1, status: 1, expiresAt: 1 }`, `{ createdBy: 1, createdAt: -1 }`, `{ createdAt: -1 }`, and a weighted text search index (`notice_text_search`) covering `title`, `category`, `department`, and `description`.
2. **Build Aggregation Service (`analyticsService.js`):**
   - Compute dynamic `lifecycleState` (`Active`, `Scheduled`, `Expired`, `Draft`) and `priorityRank` inside MongoDB via `$addFields` + `$cond` / `$switch`.
   - Implement `getDashboardAnalytics()` using a single `$facet` pipeline returning:
     - Summary counts (`total`, `active`, `scheduled`, `expired`, `draft`, `pinned`, `urgent`, `urgentActive`, `departmentsCount`, `categoriesCount`).
     - Department-wise breakdown (`$group` by `$department`, `$project`, `$sort`).
     - Priority-wise breakdown (`Urgent`, `Important`, `Normal`).
     - Category-wise breakdown with urgent counts.
     - Monthly publishing trend (`$year` / `$month`).
     - Recent notice activity joined with the `users` collection via `$lookup` + `$unwind` + `$project` + `$limit` (never leaking `passwordHash`).
   - Implement `listAdvancedNoticesForUser()` supporting role-aware filtering (`admin` sees all lifecycles/departments; `student` strictly receives `Active` notices for `All Departments` + their own department), regex search, date-range filtering (`startDate`, `endDate`), sorting (`newest`, `oldest`, `priority`, `category`, `department`, `expiry`, `title`), author `$lookup`, and server-side pagination (`$skip`, `$limit`, `$count`).
3. **Validate Inputs (`validateMiddleware.js`):**
   - Add `validateAdvancedQuery` rejecting invalid `page`, `limit` (`1..50`), `recentLimit` (`1..25`), `sort`, `category`, `department`, `priority`, `lifecycle`, malformed dates, and reversed date ranges (`endDate < startDate`) with HTTP `400 INVALID_QUERY`.
4. **Expose REST APIs (`analyticsRoutes.js`, `noticeRoutes.js`):**
   - `GET /api/analytics/dashboard` *(Admin)* — Full `$facet` dashboard aggregation.
   - `GET /api/analytics/departments` *(Admin)* — Department-wise `$group` / `$project` / `$sort`.
   - `GET /api/analytics/priorities` *(Admin)* — Priority-wise `$group` / `$project` / `$sort`.
   - `GET /api/analytics/categories` *(Admin)* — Category-wise `$group` / `$project` / `$sort`.
   - `GET /api/analytics/recent` *(Admin)* — Recent notices via `$sort` + `$limit` + `$lookup`.
   - `GET /api/analytics/indexes` *(Admin)* — Active MongoDB collection indexes.
   - `GET /api/notices/advanced` *(Protected, role-aware)* — Search, filter, date-range, sort, `$lookup`, and pagination.
5. **Integrate React Frontend (`AdvancedAnalyticsSection.jsx`):**
   - Add segmented workspace tabs inside `AdminDashboardPage.jsx`: **Notice Management** (EXP 1–8 preserved) and **Advanced MongoDB Analytics** (`/admin?tab=analytics`).
   - Add admin sidebar shortcut (`MongoDB Analytics`) in `DashboardLayout.jsx`.
   - Render responsive KPI summary cards, stacked Department-wise bar chart, SVG Priority-wise donut chart, Category-wise bars, Monthly Publishing Trend column chart, sortable Department Statistics table, Recent Activity feed (`$lookup`), collapsible Pipeline & Indexes inspector, and the paginated Advanced Explorer table.
   - Auto-refresh analytics in real time whenever `SocketContext` fires `noticeEventVersion`.

## Important Implementation Details
- **Zero Hardcoded Analytics:** Every count, percentage, chart segment, trend bar, and activity row comes directly from MongoDB aggregation responses.
- **Role-Based Security:** `/api/analytics/*` strictly enforces `requireAuth` + `requireRole('admin')`; `/api/notices/advanced` strictly scopes student queries to active campus-wide + own-department notices.
- **Route Ordering:** `GET /api/notices/advanced` is registered before `GET /api/notices/:id` so `"advanced"` is never parsed as a MongoDB `ObjectId`.
- **Clean Error Handling:** `INVALID_QUERY` validation errors return structured field-level messages rendered inline via `AlertBanner`.

## Source Code References (`Source Code/`)
- `backend/src/models/Notice.js` — Schema with compound & weighted text search indexes
- `backend/src/services/analyticsService.js` — MongoDB aggregation pipelines (`$match`, `$group`, `$sort`, `$project`, `$lookup`, `$limit`, `$skip`, `$facet`)
- `backend/src/controllers/analyticsController.js` & `routes/analyticsRoutes.js` — Admin-only analytics APIs
- `backend/src/controllers/noticeController.js` & `routes/noticeRoutes.js` — `GET /api/notices/advanced` route
- `backend/src/middleware/validateMiddleware.js` — `validateAdvancedQuery` parameter validation
- `backend/src/scripts/verifyAnalytics.js` — Live MongoDB Atlas aggregation test suite
- `frontend/src/components/AdvancedAnalyticsSection.jsx` — Charts, tables, activity feed & paginated explorer
- `frontend/src/pages/AdminDashboardPage.jsx` — Tabbed Admin workspace (`Manage Notices` / `Advanced MongoDB Analytics`)
- `frontend/src/layouts/DashboardLayout.jsx` — Admin sidebar navigation link
- `frontend/src/services/analyticsService.js` & `noticeService.js` — Axios API clients

## Verification Status
- **Live MongoDB Atlas Aggregation Suite (`verify:analytics`):** **21/21 passed, 0 failed** on live database `mern_programming_lab`
  - Rejects unauthenticated (`401`) and student (`403`) access on `/api/analytics/*` and unauthenticated (`401`) on `/api/notices/advanced`.
  - Dashboard `$facet` totals and draft counts match direct `Notice.countDocuments()`.
  - Pipeline includes `$match`, `$addFields`, `$facet`, `$group`, `$sort`, `$limit`, `$lookup`, `$unwind`, `$project`.
  - Department-wise exact counts verified (`CSE`: 2 active / 1 urgent, `ECE`: 1 expired).
  - Priority-wise (`Urgent=2, Important=2, Normal=2`) and Category-wise (6 unique categories) exact counts verified.
  - Recent activity enforces `$limit` and `$lookup` author join with zero `passwordHash` leakage.
  - **9 active MongoDB indexes** verified on Atlas including weighted text index `notice_text_search`.
  - Pagination (`page=1/2`, `limit=2`, `total=6`, `totalPages=3`), sorting (`priority`, `category`), date-range filtering (`2026-12-30..2027-01-02`), student scoping (`3` visible to CSE), and `400 INVALID_QUERY` validation all passed.
- **Live Atlas E2E Regression (`verify:e2e`):** **26/26 passed, 0 failed**
- **Live Socket.IO & Sorting Regression (`verify:ws`):** **14/14 passed, 0 failed**
- **Frontend production build (`vite build`):** Passed (`1709 modules transformed`, `0` errors).

## Output Screenshots (`Output/`)
All three screenshots were captured live from the running DNBS v4.0 Admin Dashboard connected to **MongoDB Atlas (`mern_programming_lab`)**:
- `Output/Analytics_Dashboard_Overview.png` — Live KPI cards (`7` total, `5` active, `0` expired, `1` scheduled, `1` draft, `2` pinned / `1` urgent), Department-wise stacked bar chart, and Priority-wise SVG Donut chart
- `Output/Analytics_Department_Aggregation.png` — Expanded Pipeline Stages & **9 Active MongoDB Indexes** inspector, Department distribution, Priority breakdown, Category bars & Monthly Publishing Trend (`Dec 2026`, `Jan 2027`)
- `Output/Analytics_Search_Filter_Pagination.png` — Live `GET /api/notices/advanced` table with Search, multi-facet filters, From/To Date pickers, Sort dropdown, `5 rows` selector, `$lookup` author join, and `Showing 1–5 of 7 notices · Page 1 of 2`

![Advanced MongoDB Analytics Dashboard Overview](Output/Analytics_Dashboard_Overview.png)
![Department Aggregation, Pipeline & Indexes Inspector](Output/Analytics_Department_Aggregation.png)
![Advanced Search, Filtering & Pagination Results](Output/Analytics_Search_Filter_Pagination.png)

## Result
Successfully implemented real MongoDB aggregation pipelines (`$match`, `$group`, `$sort`, `$project`, `$lookup`, `$limit`, `$skip`, `$facet`), compound & text indexing, strict query validation, role-aware server-side pagination, and a responsive **Advanced MongoDB Analytics** workspace inside the existing DNBS Admin Dashboard while preserving 100% of EXP 1–8 features.
