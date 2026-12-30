export default function StatusBadge({ value }) {
  const normalized = String(value || '').toLowerCase();
  let variant = 'neutral';
  if (['active', 'published', 'connected', 'ok'].includes(normalized)) {
    variant = 'success';
  } else if (['scheduled', 'important', 'connecting', 'degraded'].includes(normalized)) {
    variant = 'warning';
  } else if (['urgent', 'disconnected', 'offline', 'error'].includes(normalized)) {
    variant = 'danger';
  } else if (['academic', 'examination', 'student', 'admin'].includes(normalized)) {
    variant = 'info';
  } else if (['draft', 'expired', 'normal'].includes(normalized)) {
    variant = 'neutral';
  }

  return (
    <span className={`badge badge-${variant}`}>
      <span className="status-dot" aria-hidden="true" />
      {value}
    </span>
  );
}
