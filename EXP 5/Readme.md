# Experiment 05: Form Validation and Error Handling in React

## Title
Form Validation & Error Handling in React — Dual-Layer Validation & Centralized Express Middleware

## Aim
To implement client-side and server-side form validation, prevent invalid submissions, display inline field errors and password strength feedback, normalize backend errors through centralized Express middleware, and surface clear toast/banner notifications.

## Requirements / Tools Used
- React controlled form state & inline validation utilities (`validators.js`)
- Express validation middleware (`validateMiddleware.js`)
- Centralized error handler (`errorMiddleware.js`) & `asyncHandler.js`
- React `ToastContext.jsx`, `ToastContainer.jsx`, `AlertBanner.jsx`, `ConfirmModal.jsx`

## Algorithm / Procedure
1. Write reusable client validators (`isValidEmail`, `evaluatePassword`, `validateRegistration`) in `frontend/src/utils/validators.js`.
2. Track field errors in `LoginPage.jsx`, `RegisterPage.jsx`, and `NoticeFormModal.jsx`, blocking invalid submissions before calling the API.
3. Implement live password strength evaluation (length, uppercase, lowercase, number, special character).
4. Mirror validation rules on the backend inside `validateMiddleware.js` (`validateStudentRegister`, `validateLoginBody`, `validateNoticeBody`) including verifying `expiresAt > publishAt`.
5. Create `AppError` and a centralized 4-argument `errorHandler` normalizing `ValidationError`, `CastError`, Mongo duplicate key (`11000`), malformed JSON, and JWT errors into uniform JSON payloads.
6. Display actionable feedback using `AlertBanner`, `ConfirmModal`, and `ToastContainer`.

## Source Code Structure (`Source Code/`)
- `backend/middleware/validateMiddleware.js` — Authoritative server validation
- `backend/middleware/errorMiddleware.js` & `asyncHandler.js` — Centralized error pipeline
- `frontend/src/utils/validators.js` — Shared client validation helpers
- `frontend/src/context/ToastContext.jsx` & `components/ToastContainer.jsx`
- `frontend/src/components/AlertBanner.jsx`, `ConfirmModal.jsx`, `NoticeFormModal.jsx`
- `frontend/src/pages/LoginPage.jsx` & `RegisterPage.jsx`

## Output Screenshots
- `Output/Form_Validation_Registration.png` — Inline field validation errors on Student Registration form
- `Output/Form_Validation_Notice_Modal.png` — Date range validation error (`Expiry date must be later than publishing date`)
- `Output/Form_Validation_Login_Error.png` — Server-side authentication error rendered via AlertBanner

![Form Validation Registration](Output/Form_Validation_Registration.png)
![Form Validation Notice Modal](Output/Form_Validation_Notice_Modal.png)
![Form Validation Login Error](Output/Form_Validation_Login_Error.png)

## Result
Successfully implemented dual-layer React and Express form validation, centralized error handling without server crashes, confirmation modals, and clear success/error notifications.
