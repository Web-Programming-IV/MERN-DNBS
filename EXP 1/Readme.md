# Experiment 01: Introduction to MERN Stack

## Title
Introduction to MERN Stack — Digital Notice Board System (DNBS) Architecture & Setup

## Aim
To understand the MERN stack architecture (MongoDB, Express.js, React.js, Node.js) and establish the foundational decoupled client–server project structure for the **Digital Notice Board System (DNBS)** with live backend health verification and MongoDB Atlas connectivity.

## Requirements / Tools Used
- Node.js (v20+) and npm
- MongoDB Atlas (Database: `mern_programming_lab`) & Mongoose ODM
- Express.js (v4), CORS, Helmet, Morgan, dotenv
- React 18, Vite 6, React Router v6, Axios
- Visual Studio Code & Git / GitHub

## Algorithm / Procedure
1. Create a decoupled project layout with separate `frontend/` and `backend/` directories plus a root `package.json` using `concurrently` to start both services together.
2. Configure `backend/package.json` with ES modules (`"type": "module"`) and install `express`, `mongoose`, `cors`, `helmet`, `morgan`, `dotenv`, `bcryptjs`, and `jsonwebtoken`.
3. Create `backend/src/config/env.js` and `backend/src/config/db.js` to validate environment variables and manage the MongoDB Atlas connection with real-time readiness reporting.
4. Assemble the Express server in `backend/src/app.js` and `backend/src/server.js`, exposing `GET /api/health` and `POST /api/health/db/retry`.
5. Configure the React + Vite frontend with a reusable Axios client (`frontend/src/services/api.js`) driven by `VITE_API_URL`.
6. Start both servers (`npm run dev`), open `http://localhost:5173`, and verify live frontend–backend–database health status.

## Source Code Structure (`Source Code/`)
- `package.json` — Root concurrent dev/build runner scripts
- `backend/src/config/env.js` & `db.js` — Environment validation & Mongoose connection helper
- `backend/src/app.js` & `server.js` — Express application assembly and graceful shutdown server entry point
- `backend/src/controllers/healthController.js` — Live API & MongoDB health reporting endpoint
- `frontend/index.html`, `vite.config.js`, `src/main.jsx`, `src/App.jsx` — React + Vite application shell
- `frontend/src/services/api.js` — Centralized Axios HTTP client

## Output Screenshots
- `Output/MERN_Project_Homepage.png` — Live Digital Notice Board System Campus Home Page
- `Output/Backend_Health_API.png` — Live `GET /api/health` JSON confirming MongoDB Atlas connectivity

![MERN Project Homepage](Output/MERN_Project_Homepage.png)
![Backend Health API](Output/Backend_Health_API.png)

### Design System v4.0 UI Upgrade (Hindustan Institute of Technology)
- `Output/DNBS_v4_Homepage.png` — Upgraded landing page with institutional crest, 3-step workflow, tech stack ribbon & interactive department pills
- `Output/DNBS_v4_Homepage_Mobile.png` — Mobile responsive layout (`500px` viewport check, zero horizontal overflow)

![DNBS v4.0 Homepage](Output/DNBS_v4_Homepage.png)
![DNBS v4.0 Homepage Mobile](Output/DNBS_v4_Homepage_Mobile.png)

## Result
Successfully designed and initialized the MERN stack architecture for the Digital Notice Board System, connecting the React + Vite client (`localhost:5173`), Express.js API (`localhost:5000`), and MongoDB Atlas database (`mern_programming_lab`).
