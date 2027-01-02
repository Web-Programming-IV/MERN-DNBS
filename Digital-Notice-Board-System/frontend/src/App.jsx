import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from './layouts/MainLayout.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import StudentDashboardPage from './pages/StudentDashboardPage.jsx';
import MongoExplorerPage from './pages/MongoExplorerPage.jsx';
import LiveUpdatesPage from './pages/LiveUpdatesPage.jsx';
import NoticeDetailPage from './pages/NoticeDetailPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import SystemStatusPage from './pages/SystemStatusPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { useAuth } from './context/AuthContext.jsx';

function DashboardRedirect() {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={user?.role === 'admin' ? '/admin' : '/student'} replace />;
}

function NoticeDetailWrapper() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (isAuthenticated) {
    return (
      <DashboardLayout>
        <NoticeDetailPage />
      </DashboardLayout>
    );
  }
  return (
    <MainLayout>
      <NoticeDetailPage />
    </MainLayout>
  );
}

function SystemStatusWrapper() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (isAuthenticated) {
    return (
      <DashboardLayout>
        <SystemStatusPage />
      </DashboardLayout>
    );
  }
  return (
    <MainLayout>
      <SystemStatusPage />
    </MainLayout>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route element={<MainLayout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="dashboard" element={<DashboardRedirect />} />
      </Route>

      {/* Notice detail & system status (Sidebar when signed in, Navbar when public) */}
      <Route path="notices/:id" element={<NoticeDetailWrapper />} />
      <Route path="system" element={<SystemStatusWrapper />} />

      {/* Protected portal workspace with modern sidebar layout */}
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route
          path="admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="student"
          element={
            <ProtectedRoute allowedRoles={['student', 'admin']}>
              <StudentDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="explorer" element={<MongoExplorerPage />} />
        <Route path="live" element={<LiveUpdatesPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route element={<MainLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
