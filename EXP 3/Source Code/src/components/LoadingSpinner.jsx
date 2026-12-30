export default function LoadingSpinner({ label = 'Loading…', size = 'md' }) {
  if (size === 'inline') {
    return (
      <span className="row" style={{ gap: '0.4rem' }}>
        <span className="spinner" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <div className="loading-state" role="status">
      <span className="spinner spinner-lg" style={{ color: 'var(--brand)' }} aria-hidden="true" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
