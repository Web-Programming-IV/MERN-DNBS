# Experiment 03: Building the Frontend with React

## Title
Building the Frontend with React — Responsive DNBS Dashboards, Reusable Components & Themes

## Aim
To design and build a modern, responsive React 18 user interface for the Digital Notice Board System using Vite, React Router v6, reusable components, custom hooks, search/filter controls, Table/Card view toggles, and persistent Light/Dark mode.

## Requirements / Tools Used
- React 18 & Vite 6
- React Router v6 (`react-router-dom`)
- Lucide React icons (`lucide-react`)
- CSS3 Custom Properties Design System (responsive grid, Light/Dark themes)

## Algorithm / Procedure
1. Define design tokens in `src/styles/global.css` for crisp white and deep navy/blue light mode plus slate-navy dark mode via `[data-theme="dark"]`.
2. Build `ThemeContext.jsx` to persist theme choice in `localStorage` and respect system color-scheme preferences.
3. Create reusable components: `Navbar.jsx`, `Footer.jsx`, `NoticeCard.jsx`, `StatusBadge.jsx`, `LoadingSpinner.jsx`, and `MainLayout.jsx`.
4. Implement custom hooks: `useApiStatus.js` (live health polling indicator) and `useDocumentTitle.js` (dynamic page titles).
5. Build core pages: `HomePage.jsx`, `StudentDashboardPage.jsx`, `AdminDashboardPage.jsx`, and `NoticeDetailPage.jsx`.
6. Use `useState`, `useEffect`, and `useCallback` for debounced search, category/department filtering, KPI cards, and Table/Card view switching.

## Source Code Structure (`Source Code/`)
- `src/App.jsx`, `src/main.jsx`, `src/layouts/MainLayout.jsx` — Routing & shell
- `src/styles/global.css` — Responsive design tokens & dark mode
- `src/context/ThemeContext.jsx`, `src/hooks/useApiStatus.js`, `src/hooks/useDocumentTitle.js`
- `src/components/Navbar.jsx`, `Footer.jsx`, `NoticeCard.jsx`, `StatusBadge.jsx`, `LoadingSpinner.jsx`
- `src/pages/HomePage.jsx`, `StudentDashboardPage.jsx`, `AdminDashboardPage.jsx`, `NoticeDetailPage.jsx`
- `src/utils/constants.js` — Shared categories, departments, and date formatters

## Output Screenshots
- `Output/React_Student_Dashboard.png` — Personalized Student Notice Board Dashboard
- `Output/React_Admin_Cards_View.png` — Admin Dashboard switched to responsive Cards View
- `Output/React_Dark_Mode_UI.png` — Dark Mode UI theme active across the dashboard

![React Student Dashboard](Output/React_Student_Dashboard.png)
![React Admin Cards View](Output/React_Admin_Cards_View.png)
![React Dark Mode UI](Output/React_Dark_Mode_UI.png)

## Result
Successfully developed a responsive, accessible React frontend featuring reusable UI components, React Router navigation, debounced filtering, KPI dashboards, print-friendly notice views, and persistent Light/Dark mode.
