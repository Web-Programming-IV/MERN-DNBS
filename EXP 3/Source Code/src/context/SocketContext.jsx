import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { SOCKET_URL } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const SocketContext = createContext(null);
const MAX_NOTIFICATIONS = 50;

function getStorageKey(userId) {
  return `dnbs_notifications_${userId}`;
}

function loadSavedNotifications(userId) {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function SocketProvider({ children }) {
  const { user, token, isAuthenticated } = useAuth();
  const toast = useToast();

  const [connectionState, setConnectionState] = useState('disconnected'); // disconnected | connecting | connected | reconnecting | error
  const [connectionError, setConnectionError] = useState('');
  const [socketMeta, setSocketMeta] = useState(null);
  const [presence, setPresence] = useState(null);
  const [lastEventAt, setLastEventAt] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [seenIds, setSeenIds] = useState(() => new Set());
  const [eventLog, setEventLog] = useState([]);
  const [noticeEventVersion, setNoticeEventVersion] = useState(0);

  const socketRef = useRef(null);
  const seenRef = useRef(new Set());
  const listenersRef = useRef(new Set());
  const userRef = useRef(user);
  const toastRef = useRef(toast);

  userRef.current = user;
  toastRef.current = toast;

  // Load persisted notifications whenever the signed-in user changes
  useEffect(() => {
    if (!user?._id) {
      setNotifications([]);
      setSeenIds(new Set());
      seenRef.current = new Set();
      setEventLog([]);
      return;
    }
    const saved = loadSavedNotifications(user._id);
    setNotifications(saved);
    const ids = new Set(saved.map((n) => n.eventId));
    setSeenIds(ids);
    seenRef.current = ids;
  }, [user?._id]);

  // Persist notifications per user
  useEffect(() => {
    if (!user?._id) return;
    try {
      localStorage.setItem(getStorageKey(user._id), JSON.stringify(notifications.slice(0, MAX_NOTIFICATIONS)));
    } catch {
      // Ignore storage quota errors
    }
  }, [notifications, user?._id]);

  const subscribe = useCallback((handler) => {
    listenersRef.current.add(handler);
    return () => {
      listenersRef.current.delete(handler);
    };
  }, []);

  const recordLog = useCallback((entry) => {
    setEventLog((prev) => [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, time: new Date().toISOString(), ...entry }, ...prev].slice(0, 30));
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !token || !user?._id) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setConnectionState('disconnected');
      setConnectionError('');
      setSocketMeta(null);
      setPresence(null);
      return undefined;
    }

    setConnectionState('connecting');
    setConnectionError('');

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 12,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
      timeout: 12000,
    });

    socketRef.current = socket;

    const handleNoticeEvent = (eventName, payload) => {
      if (!payload?.eventId) return;

      // Strict deduplication: prevent duplicate notifications on reconnect or overlapping rooms
      if (seenRef.current.has(payload.eventId)) {
        return;
      }
      seenRef.current.add(payload.eventId);
      setSeenIds(new Set(seenRef.current));
      setLastEventAt(new Date().toISOString());

      const currentUser = userRef.current;
      const isSelfAction =
        currentUser?.role === 'admin' && payload.actorId && payload.actorId === currentUser._id;

      // Update live event log
      recordLog({
        type: eventName,
        title: payload.title,
        department: payload.department,
        priority: payload.priority,
        reason: payload.reason || payload.action,
      });

      // Notify subscribed views (dashboards, explorer, detail page) immediately
      setNoticeEventVersion((v) => v + 1);
      for (const listener of listenersRef.current) {
        try {
          listener(eventName, payload);
        } catch {
          // Isolate listener errors
        }
      }

      // Build notification panel item & toast (skip redundant alert for admin's own mutation)
      if (!isSelfAction) {
        let notifTitle = 'New Campus Notice';
        let toastType = 'info';
        if (eventName === 'notice:created') {
          notifTitle = payload.priority === 'Urgent' ? 'Urgent Notice Published' : 'New Notice Published';
          toastType = payload.priority === 'Urgent' ? 'warning' : 'info';
        } else if (eventName === 'notice:updated') {
          notifTitle = 'Notice Updated';
          toastType = 'info';
        } else if (eventName === 'notice:deleted') {
          notifTitle = payload.reason === 'unpublished' ? 'Notice Unpublished' : 'Notice Removed';
          toastType = 'info';
        }

        const item = {
          eventId: payload.eventId,
          eventName,
          noticeId: payload.noticeId,
          title: payload.title,
          notifTitle,
          category: payload.category,
          department: payload.department,
          priority: payload.priority,
          reason: payload.reason || payload.action,
          actorName: payload.actorName,
          timestamp: payload.timestamp || new Date().toISOString(),
          read: false,
        };

        setNotifications((prev) => {
          if (prev.some((n) => n.eventId === item.eventId)) return prev;
          return [item, ...prev].slice(0, MAX_NOTIFICATIONS);
        });

        toastRef.current.showToast(
          `${payload.title} (${payload.department})`,
          toastType,
          {
            title: notifTitle,
            duration: payload.priority === 'Urgent' ? 6500 : 4800,
            actionLabel: eventName !== 'notice:deleted' ? 'View' : undefined,
            actionTo: eventName !== 'notice:deleted' ? `/notices/${payload.noticeId}` : undefined,
          }
        );
      }
    };

    socket.on('connect', () => {
      setConnectionState('connected');
      setConnectionError('');
      recordLog({ type: 'connected', title: 'Real-time WebSocket connected', department: user.department });
    });

    socket.on('socket:ready', (meta) => {
      setSocketMeta(meta);
      if (meta?.presence) setPresence(meta.presence);
    });

    socket.on('presence:update', (data) => {
      setPresence(data);
    });

    socket.on('notice:created', (payload) => handleNoticeEvent('notice:created', payload));
    socket.on('notice:updated', (payload) => handleNoticeEvent('notice:updated', payload));
    socket.on('notice:deleted', (payload) => handleNoticeEvent('notice:deleted', payload));

    socket.on('disconnect', (reason) => {
      if (reason === 'io client disconnect') {
        setConnectionState('disconnected');
      } else {
        setConnectionState('reconnecting');
        recordLog({ type: 'disconnected', title: `Connection interrupted (${reason})` });
      }
    });

    socket.on('connect_error', (err) => {
      setConnectionState('error');
      const code = err?.message || 'CONNECTION_FAILED';
      if (code === 'TOKEN_EXPIRED' || code === 'INVALID_TOKEN' || code === 'UNAUTHORIZED') {
        setConnectionError('Real-time session unauthorized. Please sign in again.');
        socket.io.opts.reconnection = false;
      } else {
        setConnectionError('Unable to reach real-time gateway. Retrying automatically…');
      }
    });

    socket.io.on('reconnect_attempt', (attempt) => {
      setConnectionState('reconnecting');
      if (attempt === 1) {
        recordLog({ type: 'reconnecting', title: 'Reconnecting to live notice stream…' });
      }
    });

    socket.io.on('reconnect', () => {
      setConnectionState('connected');
      setConnectionError('');
      recordLog({ type: 'reconnected', title: 'Reconnected to live notice stream' });
      // Trigger dashboards to resync any events missed while disconnected
      setNoticeEventVersion((v) => v + 1);
    });

    return () => {
      socket.removeAllListeners();
      socket.io.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, token, user?._id, user?.department, recordLog]);

  const unreadCount = useMemo(
    () => notifications.reduce((acc, item) => acc + (item.read ? 0 : 1), 0),
    [notifications]
  );

  const markAsRead = useCallback((eventId) => {
    setNotifications((prev) =>
      prev.map((item) => (item.eventId === eventId ? { ...item, read: true } : item))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const reconnectNow = useCallback(() => {
    if (socketRef.current) {
      setConnectionState('reconnecting');
      socketRef.current.connect();
    }
  }, []);

  const value = useMemo(
    () => ({
      connectionState,
      connectionError,
      isConnected: connectionState === 'connected',
      socketMeta,
      presence,
      lastEventAt,
      notifications,
      unreadCount,
      dedupeCount: seenIds.size,
      eventLog,
      noticeEventVersion,
      markAsRead,
      markAllAsRead,
      clearNotifications,
      reconnectNow,
      subscribe,
    }),
    [
      connectionState,
      connectionError,
      socketMeta,
      presence,
      lastEventAt,
      notifications,
      unreadCount,
      seenIds.size,
      eventLog,
      noticeEventVersion,
      markAsRead,
      markAllAsRead,
      clearNotifications,
      reconnectNow,
      subscribe,
    ]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider.');
  return ctx;
}
