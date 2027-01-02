# Experiment 04: User Authentication with JWT

## Title
User Authentication with JWT — Bcrypt Password Hashing, Role-Based Access Control & Protected Routes

## Aim
To implement secure Admin and Student authentication using `bcryptjs` password hashing, JSON Web Tokens (JWT), role-based authorization middleware, React `AuthContext`, protected routes, and logout functionality in the Digital Notice Board System.

## Requirements / Tools Used
- `bcryptjs` (12 salt rounds)
- `jsonwebtoken` (HS256 signed tokens)
- Express Middleware (`requireAuth`, `requireRole`)
- React Context API (`AuthContext.jsx`) & Axios Interceptors

## Algorithm / Procedure
1. Store passwords strictly as salted `bcryptjs` hashes inside `passwordHash` with `select: false` so hashes are never returned in API responses.
2. On `POST /api/auth/register`, validate student fields and explicitly force `role: 'student'` on the server to prevent privilege escalation.
3. On `POST /api/auth/login`, verify password using `bcrypt.compare()` and sign a JWT containing `{ sub, role }` with expiry from `JWT_EXPIRES_IN`.
4. Create `requireAuth` middleware to verify `Authorization: Bearer <token>` and attach `req.user` from MongoDB, and `requireRole('admin')` to restrict Create/Update/Delete routes (`HTTP 403 Forbidden`).
5. On the frontend, attach the token automatically via an Axios request interceptor (`services/api.js`), restore sessions using `GET /api/auth/me`, guard routes with `ProtectedRoute.jsx`, and clear the token on Logout.

## Source Code Structure (`Source Code/`)
- `backend/models/User.js` — User schema with hidden `passwordHash`
- `backend/services/authService.js` — `registerStudent`, `loginUser`, `updateUserProfile`
- `backend/controllers/authController.js` & `routes/authRoutes.js`
- `backend/middleware/authMiddleware.js` — `requireAuth`, `requireRole`, `requireDatabase`
- `frontend/src/context/AuthContext.jsx` & `components/ProtectedRoute.jsx`
- `frontend/src/services/api.js` & `authService.js`
- `frontend/src/pages/LoginPage.jsx`, `RegisterPage.jsx`, `ProfilePage.jsx`

## Output Screenshots
- `Output/JWT_Login_Page.png` — Unified Admin & Student Login Page
- `Output/JWT_Student_Registration.png` — Student Registration Form with Department Selection
- `Output/JWT_Protected_Admin_Dashboard.png` — Authenticated Admin Dashboard unlocked with JWT

![JWT Login Page](Output/JWT_Login_Page.png)
![JWT Student Registration](Output/JWT_Student_Registration.png)
![JWT Protected Admin Dashboard](Output/JWT_Protected_Admin_Dashboard.png)

### Design System v4.0 Auth Screens (Hindustan Institute of Technology)
- `Output/DNBS_v4_Login.png` — Upgraded split-screen login with institutional crest
- `Output/DNBS_v4_Register.png` — Upgraded student registration with live password strength meter & department selector

![DNBS v4.0 Login](Output/DNBS_v4_Login.png)
![DNBS v4.0 Register](Output/DNBS_v4_Register.png)

## Result
Successfully implemented secure bcrypt + JWT authentication with strict role separation between Administrators and Students, preventing unauthenticated access (`401`), privilege escalation, and unauthorized notice mutations (`403`).
