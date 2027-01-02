import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  BellRing,
  Database,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Radio,
  Shield,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useApiStatus } from '../hooks/useApiStatus.js';
import NotificationPanel from '../components/NotificationPanel.jsx';
import LiveStatusPill from '../components/LiveStatusPill.jsx';
import ToastContainer from '../components/ToastContainer.jsx';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const { unreadCount, connectionState } = useSocket();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const apiStatus = useApiStatus(30000);

  const isAdmin = user?.role === 'admin';

  const navItems = [
    ...(isAdmin
      ? [
          { to: '/admin', label: 'Admin Dashboard', icon: LayoutDashboard, exact: true, matchTab: 'manage' },
          { to: '/admin?tab=analytics', label: 'MongoDB Analytics', icon: BarChart3, tag: 'EXP 9', matchTab: 'analytics' },
        ]
      : []),
    {
      to: '/student',
      label: isAdmin ? 'Campus Notice Board' : 'Notice Board',
      icon: BellRing,
      exact: true,
    },
    { to: '/explorer', label: 'Notice Explorer', icon: Database, tag: 'MongoDB' },
    {
      to: '/live',
      label: 'Live Updates',
      icon: Radio,
      badge: unreadCount > 0 ? unreadCount : null,
    },
    { to: '/system', label: 'API & Deployment', icon: Activity, tag: 'EXP 10' },
    { to: '/profile', label: 'Profile & Settings', icon: User },
  ];

  const pageTitle = (() => {
    const p = location.pathname;
    if (p.startsWith('/admin')) {
      return location.search.includes('tab=analytics')
        ? 'Advanced MongoDB Analytics'
        : 'Admin Dashboard';
    }
    if (p.startsWith('/student')) return isAdmin ? 'Campus Notice Board' : 'Student Notice Board';
    if (p.startsWith('/explorer')) return 'MongoDB Notice Explorer';
    if (p.startsWith('/live')) return 'Real-Time Updates';
    if (p.startsWith('/system')) return 'API Explorer & System Status';
    if (p.startsWith('/notices/')) return 'Notice Details';
    if (p.startsWith('/profile')) return 'Profile & Settings';
    return 'Campus Portal';
  })();

  const statusClass = !apiStatus?.apiOnline
    ? 'offline'
    : apiStatus?.dbConnected
      ? 'online'
      : 'degraded';

  const statusLabel = !apiStatus?.apiOnline
    ? 'API Offline'
    : apiStatus?.dbConnected
      ? 'DB Connected'
      : 'DB Down';

  function handleLogout() {
    logout();
    toast.info('Signed out successfully.');
    navigate('/');
  }

  return (
    <div className="dashboard-shell">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Portal navigation">
        <div className="sidebar-brand">
          <Link to="/" className="brand" onClick={() => setSidebarOpen(false)}>
            <div className="brand-mark" aria-hidden="true">
              <BellRing size={19} />
            </div>
            <div className="brand-text">
              <strong>Campus DNBS</strong>
              <span>HIT · {isAdmin ? 'Admin Portal' : 'Student Portal'}</span>
            </div>
          </Link>
          <button
            type="button"
            className="icon-btn sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-role-card">
          <div className="sidebar-avatar">
            {getInitials(user?.name)}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <strong className="sidebar-user-name">{user?.name}</strong>
            <div className="row" style={{ gap: '0.35rem', marginTop: 2 }}>
              <span className={`chip-xs ${isAdmin ? 'chip-brand' : 'chip-teal'}`}>
                {isAdmin ? <Shield size={10} /> : null}
                {isAdmin ? 'Admin' : 'Student'}
              </span>
              <span className="chip-xs">{user?.department}</span>
            </div>
          </div>
        </div>

        <div className="sidebar-section-label">Workspace</div>
        <nav className="sidebar-nav">
          {navItems.map(({ to, label, icon: Icon, exact, badge, tag, matchTab }) => (
            <NavLink
              key={to}
              to={to}
              end={exact}
              className={({ isActive }) => {
                let active = isActive;
                if (matchTab === 'analytics') {
                  active = location.pathname === '/admin' && location.search.includes('tab=analytics');
                } else if (matchTab === 'manage') {
                  active = location.pathname === '/admin' && !location.search.includes('tab=analytics');
                }
                return `sidebar-link ${active ? 'active' : ''}`;
              }}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon size={18} />
              <span style={{ flex: 1 }}>{label}</span>
              {badge ? (
                <span className="sidebar-badge">{badge > 99 ? '99+' : badge}</span>
              ) : tag ? (
                <span className="sidebar-tag">{tag}</span>
              ) : null}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-section-label" style={{ marginTop: '0.8rem' }}>Quick Links</div>
        <nav className="sidebar-nav">
          <Link to="/" className="sidebar-link" onClick={() => setSidebarOpen(false)}>
            <Home size={18} />
            <span>Public Campus Home</span>
          </Link>
        </nav>

        <div className="sidebar-footer">
          <div className={`sidebar-ws-card ${connectionState}`}>
            <span className="ws-dot" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <strong>
                {connectionState === 'connected'
                  ? 'Real-Time Active'
                  : connectionState === 'reconnecting' || connectionState === 'connecting'
                    ? 'Connecting WS…'
                    : 'Real-Time Offline'}
              </strong>
              <span>
                {connectionState === 'connected'
                  ? 'Instant notice delivery on'
                  : 'Will auto-sync on reconnect'}
              </span>
            </div>
          </div>

          <button type="button" className="sidebar-logout-btn" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <div className="row" style={{ gap: '0.65rem', minWidth: 0 }}>
            <button
              type="button"
              className="icon-btn sidebar-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div style={{ minWidth: 0 }}>
              <div className="topbar-title">{pageTitle}</div>
              <div className="topbar-sub hide-mobile">
                {user?.department} · {isAdmin ? 'Administrator Access' : user?.registerNumber || 'Student Account'}
              </div>
            </div>
          </div>

          <div className="row" style={{ gap: '0.5rem', flexShrink: 0 }}>
            <button
              type="button"
              className={`api-pill hide-mobile ${statusClass}`}
              onClick={() => apiStatus?.refresh?.()}
              title="Click to re-check backend API and MongoDB health"
            >
              <span className="status-dot" />
              <span>{statusLabel}</span>
            </button>

            <div className="hide-mobile">
              <LiveStatusPill compact />
            </div>

            <button
              type="button"
              className="icon-btn bell-btn"
              onClick={() => setNotifOpen(true)}
              aria-label={`Open notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
              title="Real-time notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="bell-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
              )}
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          </div>
        </header>

        <main className="dashboard-content">
          {children || <Outlet context={{ apiStatus, openNotifications: () => setNotifOpen(true) }} />}
        </main>
      </div>

      <NotificationPanel open={notifOpen} onClose={() => setNotifOpen(false)} />
      <ToastContainer />
    </div>
  );
}
