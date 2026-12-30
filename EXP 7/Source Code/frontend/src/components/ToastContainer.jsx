import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToast } from '../context/ToastContext.jsx';

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();
  if (toasts.length === 0) return null;

  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? XCircle
              : toast.type === 'warning'
                ? AlertTriangle
                : Info;
        const iconColor =
          toast.type === 'success'
            ? 'var(--success)'
            : toast.type === 'error'
              ? 'var(--danger)'
              : toast.type === 'warning'
                ? 'var(--warning)'
                : 'var(--brand)';

        return (
          <div key={toast.id} className={`toast ${toast.type}`} role="status">
            <Icon size={18} style={{ color: iconColor, flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              {toast.title && <div className="toast-title">{toast.title}</div>}
              <div className="toast-msg">{toast.message}</div>
              {toast.actionLabel && toast.actionTo && (
                <Link
                  to={toast.actionTo}
                  className="toast-action"
                  onClick={() => removeToast(toast.id)}
                >
                  {toast.actionLabel} →
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              className="toast-close"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
