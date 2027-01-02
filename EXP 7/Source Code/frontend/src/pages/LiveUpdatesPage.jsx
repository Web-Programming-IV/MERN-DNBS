import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bell,
  BellOff,
  CheckCheck,
  ExternalLink,
  Megaphone,
  PencilLine,
  Radio,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { formatDisplayDateTime, formatRelativeTime } from '../utils/constants.js';
import LiveStatusPill from '../components/LiveStatusPill.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function LiveUpdatesPage() {
  useDocumentTitle('Real-Time Updates');
  const { user } = useAuth();
  const {
    connectionState,
    connectionError,
    socketMeta,
    presence,
    lastEventAt,
    notifications,
    unreadCount,
    dedupeCount,
    eventLog,
    markAsRead,
    markAllAsRead,
    clearNotifications,
    reconnectNow,
  } = useSocket();

  const [filter, setFilter] = useState('all'); // all | unread

  const filteredNotifications = useMemo(() => {
    if (filter === 'unread') return notifications.filter((n) => !n.read);
    return notifications;
  }, [notifications, filter]);

  const isAdmin = user?.role === 'admin';

  return (
    <div className="page-container stack">
      <div className="portal-hero-banner page-header-row">
        <div>
          <span className="section-eyebrow">Hindustan Institute of Technology · Socket.IO Real-Time Stream</span>
          <h1>Live Campus Updates</h1>
          <p>
            Authenticated WebSocket channel delivering instant notice creation, updates, and deletions for{' '}
            <strong>{isAdmin ? 'all departments (Admin)' : `${user?.department} & All Departments`}</strong>.
          </p>
        </div>
        <div className="row" style={{ gap: '0.55rem' }}>
          <LiveStatusPill />
          {connectionState !== 'connected' && (
            <button type="button" className="btn btn-primary btn-sm" onClick={reconnectNow}>
              <RefreshCw size={14} /> Reconnect Now
            </button>
          )}
        </div>
      </div>

      {connectionError && (
        <AlertBanner variant="warning" title="WebSocket Connection Notice">
          {connectionError}
        </AlertBanner>
      )}

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
        <div className="stat-card">
          <div>
            <span>Connection State</span>
            <strong style={{ fontSize: '1.25rem', textTransform: 'capitalize' }}>{connectionState}</strong>
          </div>
          <div className={`stat-icon ${connectionState === 'connected' ? 'tone-success' : 'tone-warning'}`}>
            {connectionState === 'connected' ? <Wifi size={19} /> : <WifiOff size={19} />}
          </div>
        </div>

        <div className="stat-card">
          <div>
            <span>Unread Notifications</span>
            <strong>{unreadCount}</strong>
          </div>
          <div className="stat-icon tone-brand"><Bell size={19} /></div>
        </div>

        <div className="stat-card">
          <div>
            <span>Deduplicated Events</span>
            <strong>{dedupeCount}</strong>
          </div>
          <div className="stat-icon tone-info"><ShieldCheck size={19} /></div>
        </div>

        <div className="stat-card">
          <div>
            <span>{isAdmin ? 'Users Online' : 'Active Channels'}</span>
            <strong>{isAdmin ? (presence?.onlineUsers ?? '—') : (socketMeta?.rooms?.length ?? 0)}</strong>
          </div>
          <div className="stat-icon tone-success">{isAdmin ? <Users size={19} /> : <Radio size={19} />}</div>
        </div>
      </div>

      <div className="card ws-info-card">
        <div className="ws-meta-grid">
          <div>
            <span className="text-xs text-muted">Socket ID</span>
            <div className="mono text-sm" style={{ fontWeight: 600 }}>
              {socketMeta?.socketId || 'Not connected'}
            </div>
          </div>
          <div>
            <span className="text-xs text-muted">Subscribed Rooms</span>
            <div className="row" style={{ gap: '0.35rem', marginTop: 3, flexWrap: 'wrap' }}>
              {(socketMeta?.rooms || []).length > 0 ? (
                socketMeta.rooms.map((r) => (
                  <span key={r} className="chip-xs mono chip-brand">{r}</span>
                ))
              ) : (
                <span className="text-xs text-muted">None</span>
              )}
            </div>
          </div>
          <div>
            <span className="text-xs text-muted">Authentication</span>
            <div className="text-sm" style={{ fontWeight: 600 }}>JWT Verified ({user?.role})</div>
          </div>
          <div>
            <span className="text-xs text-muted">Last Event Received</span>
            <div className="text-sm" style={{ fontWeight: 600 }}>
              {lastEventAt ? formatDisplayDateTime(lastEventAt) : 'Waiting for events'}
            </div>
          </div>
        </div>
      </div>

      <div className="live-split-grid">
        <div className="card stack">
          <div className="row-between" style={{ gap: '0.75rem', flexWrap: 'wrap' }}>
            <div className="row" style={{ gap: '0.5rem' }}>
              <Bell size={18} style={{ color: 'var(--brand)' }} />
              <h2 style={{ fontSize: '1.12rem' }}>Notification Inbox</h2>
            </div>
            <div className="row" style={{ gap: '0.4rem' }}>
              <div className="segmented-toggle">
                <button
                  type="button"
                  className={`seg-btn ${filter === 'all' ? 'active' : ''}`}
                  onClick={() => setFilter('all')}
                >
                  All ({notifications.length})
                </button>
                <button
                  type="button"
                  className={`seg-btn ${filter === 'unread' ? 'active' : ''}`}
                  onClick={() => setFilter('unread')}
                >
                  Unread ({unreadCount})
                </button>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={markAllAsRead} disabled={unreadCount === 0}>
                <CheckCheck size={14} /> Mark All Read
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
          </div>

          {filteredNotifications.length === 0 ? (
            <div className="empty-state" style={{ padding: '2.2rem 1rem' }}>
              <div className="empty-state-icon"><BellOff size={24} /></div>
              <strong>{filter === 'unread' ? 'No unread notifications' : 'No live notifications received yet'}</strong>
              <span className="text-sm">
                Keep this page open while an administrator publishes, updates, or removes a notice for your department.
              </span>
            </div>
          ) : (
            <div className="stack-sm">
              {filteredNotifications.map((item) => {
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
                    style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-md)' }}
                  >
                    <div className={`notif-item-icon tone-${tone}`}>
                      {isDeleted ? (
                        <Trash2 size={15} />
                      ) : item.eventName === 'notice:updated' ? (
                        <PencilLine size={15} />
                      ) : (
                        <Megaphone size={15} />
                      )}
                    </div>
                    <div className="notif-item-body">
                      <div className="row-between">
                        <span className="notif-item-kind">{item.notifTitle}</span>
                        <span className="text-xs text-muted">{formatRelativeTime(item.timestamp)}</span>
                      </div>
                      <strong className="notif-item-title">{item.title}</strong>
                      <div className="row" style={{ gap: '0.35rem', marginTop: 4 }}>
                        <span className="chip-xs">{item.department}</span>
                        {item.category && <span className="chip-xs">{item.category}</span>}
                        {item.priority && <span className={`chip-xs ${item.priority === 'Urgent' ? 'chip-urgent' : ''}`}>{item.priority}</span>}
                      </div>
                      {!isDeleted && item.noticeId && (
                        <Link
                          to={`/notices/${item.noticeId}`}
                          className="notif-item-link"
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(item.eventId);
                          }}
                        >
                          Open notice <ExternalLink size={12} />
                        </Link>
                      )}
                    </div>
                    {!item.read && <span className="notif-unread-dot" />}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card stack">
          <div className="row-between">
            <div className="row" style={{ gap: '0.5rem' }}>
              <Activity size={18} style={{ color: 'var(--accent)' }} />
              <h2 style={{ fontSize: '1.12rem' }}>Live Event Stream Log</h2>
            </div>
            <span className="chip-xs mono">{eventLog.length} events</span>
          </div>

          {eventLog.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem 1rem' }}>
              <Radio size={22} />
              <span className="text-sm">Waiting for Socket.IO lifecycle or notice events…</span>
            </div>
          ) : (
            <div className="event-log-list">
              {eventLog.map((ev) => (
                <div key={ev.id} className="event-log-item">
                  <div className="row-between" style={{ gap: '0.5rem' }}>
                    <span className={`mono event-tag event-${ev.type.replace(':', '-')}`}>{ev.type}</span>
                    <span className="text-xs text-muted mono">{new Date(ev.time).toLocaleTimeString()}</span>
                  </div>
                  <div className="text-sm" style={{ color: 'var(--text-primary)', fontWeight: 500, marginTop: 3 }}>
                    {ev.title}
                  </div>
                  {ev.department && (
                    <div className="text-xs text-muted" style={{ marginTop: 2 }}>
                      Target: {ev.department}{ev.priority ? ` · ${ev.priority}` : ''}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
