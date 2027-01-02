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
- **Backend syntax & ESM checks:** Passed (`node --check` on all 12 modified/added files).
- **Local unit & route verification:** **13/13 passed** (`Notice.schema.indexes()`, `validateAdvancedQuery` valid/invalid cases, all 7 new API routes mounted cleanly without `404` shadowing).
- **Frontend production build (`vite build`):** Passed (`1708 modules transformed`, `0` errors).
- **Live MongoDB Atlas test (`verifyAnalytics.js`):** Blocked from this machine's current IP by Atlas Network Access (`MongooseServerSelectionError: IP not whitelisted`). Re-run once your current IP is added in MongoDB Atlas Network Access:
  ```powershell
  npm --prefix Digital-Notice-Board-System/backend run verify:analytics
  ```

## Output Screenshots (`Output/`)
> **Note:** Genuine live UI screenshots of the Advanced MongoDB Analytics dashboard, department-wise aggregation chart, and search/filter/pagination results must be captured against your live MongoDB Atlas cluster once your current IP is whitelisted (no mock or fabricated data is used). After connecting Atlas and logging in as Admin, capture:
> 1. `Output/Analytics_Dashboard_Overview.png` — `/admin?tab=analytics` (KPIs, Priority Donut, Category & Trend charts)
> 2. `Output/Analytics_Department_Aggregation.png` — Department-wise stacked bar chart, sortable table & Pipeline/Indexes inspector
> 3. `Output/Analytics_Search_Filter_Pagination.png` — Date-range filtering, sorting & pagination results from `GET /api/notices/advanced`

## Result
Successfully implemented real MongoDB aggregation pipelines (`$match`, `$group`, `$sort`, `$project`, `$lookup`, `$limit`, `$skip`, `$facet`), compound & text indexing, strict query validation, role-aware server-side pagination, and a responsive **Advanced MongoDB Analytics** workspace inside the existing DNBS Admin Dashboard while preserving 100% of EXP 1–8 features.
