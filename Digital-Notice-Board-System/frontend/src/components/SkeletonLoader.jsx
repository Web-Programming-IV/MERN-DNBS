export function StatsSkeleton({ count = 4 }) {
  return (
    <div className="stats-grid" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(175px, 1fr))` }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="stat-card">
          <div style={{ flex: 1 }}>
            <div className="skeleton skeleton-line" style={{ width: '55%', height: 12, marginBottom: 10 }} />
            <div className="skeleton skeleton-line" style={{ width: '38%', height: 26 }} />
          </div>
          <div className="skeleton" style={{ width: 42, height: 42, borderRadius: 12 }} />
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ count = 6 }) {
  return (
    <div className="grid-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card notice-card" aria-hidden="true">
          <div className="row-between" style={{ marginBottom: 14 }}>
            <div className="skeleton" style={{ width: 108, height: 24, borderRadius: 999 }} />
            <div className="skeleton" style={{ width: 64, height: 22, borderRadius: 999 }} />
          </div>
          <div className="skeleton skeleton-line" style={{ width: '88%', height: 18, marginBottom: 10 }} />
          <div className="skeleton skeleton-line" style={{ width: '62%', height: 18, marginBottom: 16 }} />
          <div className="skeleton skeleton-line" style={{ width: '100%', height: 12, marginBottom: 8 }} />
          <div className="skeleton skeleton-line" style={{ width: '92%', height: 12, marginBottom: 8 }} />
          <div className="skeleton skeleton-line" style={{ width: '70%', height: 12, marginBottom: 22 }} />
          <div className="row-between" style={{ paddingTop: 12, borderTop: '1px solid var(--border)' }}>
            <div className="skeleton" style={{ width: 92, height: 28, borderRadius: 8 }} />
            <div className="skeleton" style={{ width: 78, height: 24, borderRadius: 6 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="table-wrap" aria-hidden="true">
      <table className="data-table">
        <thead>
          <tr>
            <th>Notice</th>
            <th>Category</th>
            <th>Department</th>
            <th>Schedule</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i}>
              <td style={{ minWidth: 240 }}>
                <div className="skeleton skeleton-line" style={{ width: '78%', height: 15, marginBottom: 8 }} />
                <div className="skeleton skeleton-line" style={{ width: '92%', height: 11 }} />
              </td>
              <td><div className="skeleton" style={{ width: 82, height: 24, borderRadius: 6 }} /></td>
              <td><div className="skeleton" style={{ width: 94, height: 24, borderRadius: 6 }} /></td>
              <td><div className="skeleton" style={{ width: 110, height: 16, borderRadius: 6 }} /></td>
              <td><div className="skeleton" style={{ width: 68, height: 24, borderRadius: 999 }} /></td>
              <td><div className="skeleton" style={{ width: 68, height: 30, borderRadius: 8 }} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
