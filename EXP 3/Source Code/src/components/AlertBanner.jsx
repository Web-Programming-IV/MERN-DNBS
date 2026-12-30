import { CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';

const ICON_MAP = {
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
  info: Info,
};

export default function AlertBanner({ variant = 'info', title, children, action }) {
  const Icon = ICON_MAP[variant] || Info;
  return (
    <div className={`alert alert-${variant}`} role={variant === 'danger' ? 'alert' : 'status'}>
      <Icon size={18} />
      <div style={{ flex: 1 }}>
        {title && <strong style={{ display: 'block', marginBottom: '0.15rem' }}>{title}</strong>}
        <div>{children}</div>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
