# Experiment 06: Connecting Frontend with Backend (Full-Stack Application)

## Title
Connecting Frontend with Backend — Integrated Digital Notice Board System (Full-Stack MERN App)

## Aim
To integrate the React frontend, Express.js REST API, MongoDB Atlas database, JWT role-based authentication, form validation, loading states, and error handling into one complete, working Digital Notice Board System.

## Requirements / Tools Used
- Complete MERN Stack (`Digital-Notice-Board-System/`)
- Axios API service layer (`api.js`, `authService.js`, `noticeService.js`)
- MongoDB Atlas (`mern_programming_lab`)
- Automated E2E verification script (`verifyDnbsE2E.js`)

## Algorithm / Procedure
1. Centralize HTTP communication in `services/api.js` with Bearer JWT request injection and `extractApiError()` response normalization.
2. Wrap all notice and auth API calls inside dedicated service modules (`noticeService.js`, `authService.js`).
3. Connect `AdminDashboardPage.jsx` and `NoticeFormModal.jsx` to `POST`, `PUT`, and `DELETE /api/notices`, refreshing both list and KPI stats concurrently via `Promise.all()`.
4. Connect `StudentDashboardPage.jsx` to department-scoped `GET /api/notices` and `GET /api/notices/stats`, keeping students isolated to active notices for their department plus campus-wide circulars.
5. Connect `NoticeDetailPage.jsx` to `GET /api/notices/:id` with print support (`window.print()`).
6. Verify full end-to-end persistence across a real backend restart using `npm run verify:e2e`.

## Source Code Structure (`Source Code/`)
- `frontend/src/services/api.js`, `authService.js`, `noticeService.js`
- `frontend/src/pages/AdminDashboardPage.jsx`, `StudentDashboardPage.jsx`, `NoticeDetailPage.jsx`
- `frontend/src/components/NoticeFormModal.jsx`
- `backend/src/app.js`, `routes/noticeRoutes.js`, `controllers/noticeController.js`, `services/noticeService.js`

## Output Screenshots
- `Output/Frontend_Backend_Integration_Create.png` — Live notice creation persisted to MongoDB Atlas with toast feedback
- `Output/Frontend_Backend_Notice_Detail.png` — Full Notice Detail & Print View fetched from MongoDB Atlas
- `Output/Frontend_Backend_Mobile_Responsive.png` — Responsive mobile layout (`390×844`) of Student Notice Board

![Frontend Backend Integration Create](Output/Frontend_Backend_Integration_Create.png)
![Frontend Backend Notice Detail](Output/Frontend_Backend_Notice_Detail.png)
![Frontend Backend Mobile Responsive](Output/Frontend_Backend_Mobile_Responsive.png)

## Result
Successfully integrated all layers into a complete, verified full-stack Digital Notice Board System with live MongoDB Atlas persistence, role-based access control, validation, responsive design, and passing end-to-end tests (`26/26`).
