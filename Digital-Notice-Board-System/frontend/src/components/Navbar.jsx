import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, BellRing, LayoutDashboard, LogOut, Menu, Moon, Shield, Sun, User, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import NotificationPanel from './NotificationPanel.jsx';

export default function Navbar({ apiStatus }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const { unreadCount } = useSocket();
  const toast = useToast();
  const navigate = useNavigate();

  const statusClass = !apiStatus?.apiOnline
    ? 'offline'
    : apiStatus?.dbConnected
      ? 'online'
      : 'degraded';

  const statusLabel = !apiStatus?.apiOnline
    ? 'Offline'
    : apiStatus?.dbConnected
      ? 'Live'
      : 'DB Down';

  function handleLogout() {
    logout();
    toast.info('Signed out successfully.');
    setMenuOpen(false);
    navigate('/');
  }

  return (
    <>
      <header className="navbar">
        <div className="container nav-inner">
          <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
            <div className="brand-mark" aria-hidden="true">
              <BellRing size={19} />
            </div>
            <div className="brand-text">
              <strong>Campus DNBS</strong>
              <span>Hindustan Institute of Technology</span>
            </div>
          </Link>

          <nav className="nav-links" aria-label="Main navigation">
            <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Home
            </NavLink>
            <NavLink to="/system" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              API &amp; Status
            </NavLink>
            {isAuthenticated && user?.role === 'admin' && (
              <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Admin Panel
              </NavLink>
            )}
            {isAuthenticated && (
              <>
                <NavLink to="/student" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  Notice Board
                </NavLink>
                <NavLink to="/explorer" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  Explorer
                </NavLink>
                <NavLink to="/live" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  Live Updates
                </NavLink>
              </>
            )}
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className={`api-pill hide-mobile ${statusClass}`}
              onClick={() => apiStatus?.refresh?.()}
              title="Live server and MongoDB status (click to refresh)"
            >
              <span className="status-dot" />
              <span>{statusLabel}</span>
            </button>

            {isAuthenticated && (
              <button
                type="button"
                className="icon-btn bell-btn"
                onClick={() => setNotifOpen(true)}
                aria-label="Open notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="bell-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
                )}
              </button>
            )}

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>

            {isAuthenticated ? (
              <div className="row hide-mobile" style={{ gap: '0.45rem' }}>
                <Link to={user?.role === 'admin' ? '/admin' : '/student'} className="user-pill">
                  {user?.role === 'admin' ? <Shield size={13} /> : <User size={13} />}
                  <span>{user?.name?.split(' ')[0]}</span>
                </Link>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                  <LogOut size={14} /> Logout
                </button>
              </div>
            ) : (
              <div className="row hide-mobile" style={{ gap: '0.45rem' }}>
                <Link to="/login" className="btn btn-secondary btn-sm">Sign In</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Student Register</Link>
              </div>
            )}

            <button
              type="button"
              className="icon-btn mobile-toggle"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <div className={`mobile-drawer ${menuOpen ? 'open' : ''}`}>
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setMenuOpen(false)}>
            Home
          </NavLink>
          <NavLink to="/system" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setMenuOpen(false)}>
            API &amp; Status
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink
                to={user?.role === 'admin' ? '/admin' : '/student'}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                <span className="row" style={{ gap: '0.45rem' }}><LayoutDashboard size={15} /> Dashboard</span>
              </NavLink>
              <NavLink to="/explorer" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setMenuOpen(false)}>
                Notice Explorer
              </NavLink>
              <NavLink to="/live" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={() => setMenuOpen(false)}>
                Live Updates
              </NavLink>
            </>
          )}
          <div className="row-between mt-1" style={{ paddingTop: '0.65rem', borderTop: '1px solid var(--border)' }}>
            <button type="button" className={`api-pill ${statusClass}`} onClick={() => apiStatus?.refresh?.()}>
              <span className="status-dot" />
              <span>{statusLabel}</span>
            </button>
            {isAuthenticated ? (
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                <LogOut size={14} /> Logout
              </button>
            ) : (
              <div className="row" style={{ gap: '0.4rem' }}>
                <Link to="/login" className="btn btn-secondary btn-sm" onClick={() => setMenuOpen(false)}>Sign In</Link>
                <Link to="/register" className="btn btn-primary btn-sm" onClick={() => setMenuOpen(false)}>Register</Link>
              </div>
            )}
          </div>
        </div>
      </header>
      {isAuthenticated && <NotificationPanel open={notifOpen} onClose={() => setNotifOpen(false)} />}
    </>
  );
}
