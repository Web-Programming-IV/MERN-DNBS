import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', options = {}) => {
      const duration = typeof options === 'number' ? options : (options.duration ?? 4000);
      const title = typeof options === 'object' ? options.title : undefined;
      const actionLabel = typeof options === 'object' ? options.actionLabel : undefined;
      const actionTo = typeof options === 'object' ? options.actionTo : undefined;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      setToasts((prev) => [...prev.slice(-3), { id, title, message, type, duration, actionLabel, actionTo }]);
      if (duration > 0) {
        window.setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  const value = useMemo(
    () => ({
      toasts,
      showToast,
      removeToast,
      success: (msg, opts) => showToast(msg, 'success', opts),
      error: (msg, opts) => showToast(msg, 'error', typeof opts === 'object' ? { duration: 5200, ...opts } : 5200),
      warning: (msg, opts) => showToast(msg, 'warning', typeof opts === 'object' ? { duration: 4800, ...opts } : 4800),
      info: (msg, opts) => showToast(msg, 'info', opts),
    }),
    [toasts, showToast, removeToast]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider.');
  return ctx;
}
