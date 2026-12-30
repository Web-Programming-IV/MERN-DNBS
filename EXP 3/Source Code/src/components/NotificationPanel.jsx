import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BellOff,
  CheckCheck,
  ExternalLink,
  Megaphone,
  PencilLine,
  Radio,
  Trash2,
  X,
} from 'lucide-react';
import { useSocket } from '../context/SocketContext.jsx';
import { formatRelativeTime } from '../utils/constants.js';
import LiveStatusPill from './LiveStatusPill.jsx';

function EventIcon({ eventName, priority }) {
  if (eventName === 'notice:deleted') return <Trash2 size={15} />;
  if (eventName === 'notice:updated') return <PencilLine size={15} />;
  return <Megaphone size={15} className={priority === 'Urgent' ? 'urgent-pulse' : ''} />;
}

export default function NotificationPanel({ open, onClose }) {
  const {
    notifications,
    unreadCount,
    socketMeta,
    markAsRead,
    markAllAsRead,
    clearNotifications,
  } = useSocket();

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Live notifications panel"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <aside className="notif-drawer">
        <div className="notif-drawer-header">
          <div className="row" style={{ gap: '0.55rem' }}>
            <div className="notif-header-icon">
              <Bell size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.05rem' }}>Live Notifications</h2>
              <span className="text-xs text-muted">
                {unreadCount > 0 ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}` : 'All caught up'}
              </span>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close notifications">
            <X size={18} />
          </button>
        </div>

        <div className="notif-status-strip">
          <LiveStatusPill compact />
          {socketMeta?.department && (
            <span className="text-xs text-muted mono">
              Room: {socketMeta.role === 'admin' ? 'All (Admin)' : `${socketMeta.department} + Campus`}
            </span>
          )}
        </div>

        <div className="notif-drawer-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
          >
            <CheckCheck size={14} /> Mark all read
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={clearNotifications}
            disabled={notifications.length === 0}
            style={{ color: notifications.length ? 'var(--danger)' : undefined }}
          >
            <Trash2 size={14} /> Clear
          </button>
        </div>

        <div className="notif-list">
          {notifications.length === 0 ? (
            <div className="notif-empty">
              <div className="notif-empty-icon">
                <BellOff size={24} />
              </div>
              <strong>No notifications yet</strong>
              <p className="text-xs text-muted">
                New, updated, or removed notices targeting your department will appear here instantly without refreshing.
              </p>
            </div>
          ) : (
            notifications.map((item) => {
              const isDeleted = item.eventName === 'notice:deleted';
              const tone =
                item.priority === 'Urgent'
                  ? 'danger'
                  : isDeleted
                    ? 'neutral'
                    : item.eventName === 'notice:updated'
                      ? 'warning'
                      : 'brand';

              return (
                <div
                  key={item.eventId}
                  className={`notif-item ${item.read ? 'read' : 'unread'}`}
                  onClick={() => markAsRead(item.eventId)}
                >
                  <div className={`notif-item-icon tone-${tone}`}>
                    <EventIcon eventName={item.eventName} priority={item.priority} />
                  </div>
                  <div className="notif-item-body">
                    <div className="row-between" style={{ gap: '0.4rem' }}>
                      <span className="notif-item-kind">{item.notifTitle}</span>
                      <span className="text-xs text-muted">{formatRelativeTime(item.timestamp)}</span>
                    </div>
                    <strong className="notif-item-title">{item.title}</strong>
                    <div className="row" style={{ gap: '0.35rem', marginTop: '0.25rem' }}>
                      <span className="chip-xs">{item.department}</span>
                      {item.category && <span className="chip-xs">{item.category}</span>}
                      {item.priority === 'Urgent' && <span className="chip-xs chip-urgent">Urgent</span>}
                    </div>
                    {!isDeleted && item.noticeId && (
                      <Link
                        to={`/notices/${item.noticeId}`}
                        className="notif-item-link"
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsRead(item.eventId);
                          onClose();
                        }}
                      >
                        Open notice <ExternalLink size={12} />
                      </Link>
                    )}
                  </div>
                  {!item.read && <span className="notif-unread-dot" aria-label="Unread" />}
                </div>
              );
            })
          )}
        </div>

        <div className="notif-drawer-footer">
          <Link to="/live" className="btn btn-secondary btn-sm" style={{ width: '100%' }} onClick={onClose}>
            <Radio size={14} /> Open Real-Time Activity Console
          </Link>
        </div>
      </aside>
    </div>
  );
}
