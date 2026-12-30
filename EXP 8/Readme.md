# Experiment 08: Integrating MongoDB with React for Data Display

## Title
MongoDB-to-React Live Notice Explorer with Dynamic Search, Filtering & Real-Time Sync

## Aim
To integrate the **MongoDB Atlas** `notices` collection directly with a modern **React 18** interface (`/explorer`) featuring dynamic search, multi-facet filtering, server-side sorting, shimmer loading states, empty/error recovery states, role-based access enforcement, and automatic real-time updates without hardcoded notice data.

## Requirements / Tools Used
- MongoDB Atlas (`mern_programming_lab`) & Mongoose ODM (`Notice` model)
- Express.js REST API (`GET /api/notices`, `GET /api/notices/stats`, `GET /api/notices/meta`)
- React 18, Axios (`noticeService.js`), Socket.IO live sync (`useSocket`)
- Lucide React icons & DNBS CSS Design System v3.0 (Light & Dark Mode)

## Key Features Implemented
- **Live MongoDB Fetching (Zero Hardcoded Data):** Fetches actual documents from MongoDB Atlas via `GET /api/notices` populated with author name (`createdBy`).
- **Complete Notice Metadata Display:** Displays title, description, category (color-coded pill), department, priority badge, publish & expiry dates, author, pinned indicator, and lifecycle status (Admin view).
- **Dynamic Search, Multi-Facet Filtering & Sorting:**
  - Debounced search across title, description, department, and category.
  - Filter by Category, Department (Admin) / Audience Scope (Student), Priority, and Lifecycle Status (Admin).
  - Server-side MongoDB sorting: `Newest First`, `Oldest First`, `Priority`, `Expiring Soon`, and `Title (A–Z)`.
  - Interactive active filter chips with one-click removal & `Reset All`, plus collapsible REST Query Preview.
- **Cards & Table Views:** Seamless segmented toggle between responsive elevated notice cards and structured data table (all 7 columns visible cleanly on desktop).
- **Loading, Empty & Error States:** Shimmer skeleton loaders (`CardsSkeleton`, `TableSkeleton`), contextual empty state with reset action, and honest error banners with Retry Query button.
- **Real-Time Auto-Sync:** Subscribes to `SocketContext` (`noticeEventVersion`) so newly created, updated, or deleted notices appear or disappear instantly without manual refresh.
- **Role-Based Security Preserved:** Enforces existing `requireAuth` JWT middleware; Students strictly receive Active notices for `All Departments` + their own department only (never Drafts, Expired, or other departments' notices).

## Source Code Structure (`Source Code/`)
- `backend/src/models/Notice.js` — Mongoose Notice schema with virtual `lifecycleState` & indexes
- `backend/src/services/noticeService.js` — Role-aware MongoDB query builder with regex search, filters & sorting
- `backend/src/controllers/noticeController.js` & `routes/noticeRoutes.js` — Protected REST endpoints
- `frontend/src/pages/MongoExplorerPage.jsx` — Full MongoDB-to-React Notice Explorer (`/explorer`)
- `frontend/src/components/NoticeCard.jsx` — Category-accented elevated notice card
- `frontend/src/components/SkeletonLoader.jsx` — Shimmer skeleton loaders for cards, stats & tables
- `frontend/src/services/noticeService.js` & `api.js` — Axios API client with Bearer JWT injection
- `frontend/src/utils/constants.js` — Date formatters, lifecycle helpers & category metadata

## Output Screenshots
- `Output/MongoDB_Explorer_Cards_View.png` — Live Admin Cards view showing all 7 MongoDB Atlas documents (`mern_programming_lab`)
- `Output/MongoDB_Explorer_Table_View.png` — Live Table view with collapsible REST Query Preview (`GET /api/notices`) and all 7 metadata columns
- `Output/MongoDB_Explorer_Student_Scoped.png` — Live CSE Student scoped view showing only 4 active notices (`All Departments` + `CSE`, excluding Drafts/Scheduled/ECE)

![MongoDB Explorer Cards View](Output/MongoDB_Explorer_Cards_View.png)
![MongoDB Explorer Table View](Output/MongoDB_Explorer_Table_View.png)
![MongoDB Explorer Student Scoped](Output/MongoDB_Explorer_Student_Scoped.png)

## Verification Results
- **Live MongoDB Atlas E2E Suite (`npm run verify:e2e`):** **26/26 passed** (CRUD, persistence across restart, department scoping, draft privacy, stats).
- **Sort Query Checks (`npm run verify:ws`):** `?sort=priority` and `?sort=title` passed against live Atlas data.
- **Production frontend build (`vite build`):** Passed (`1706 modules transformed`, `0` errors).

## Result
Successfully integrated MongoDB Atlas with React via `/explorer` using real database queries, dynamic search/filtering/sorting, shimmer loading states, empty/error handling, role-based access enforcement, and real-time Socket.IO auto-sync.
