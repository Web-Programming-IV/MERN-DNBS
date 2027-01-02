import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Building2,
  CalendarClock,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Database,
  FileEdit,
  FileText,
  Layers,
  Pin,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { analyticsService } from '../services/analyticsService.js';
import { noticeService } from '../services/noticeService.js';
import { extractApiError } from '../services/api.js';
import { useSocket } from '../context/SocketContext.jsx';
import {
  DEPARTMENTS,
  NOTICE_CATEGORIES,
  NOTICE_PRIORITIES,
  formatDisplayDate,
  formatRelativeTime,
} from '../utils/constants.js';
import StatusBadge from './StatusBadge.jsx';
import AlertBanner from './AlertBanner.jsx';
import { CardsSkeleton, StatsSkeleton, TableSkeleton } from './SkeletonLoader.jsx';

const PRIORITY_COLORS = {
  Urgent: '#dc2626',
  Important: '#d97706',
  Normal: '#2563eb',
};

const CATEGORY_COLORS = {
  Academic: '#2563eb',
  Examination: '#dc2626',
  Events: '#7c3aed',
  Holidays: '#059669',
  Department: '#0d9488',
  General: '#64748b',
};

function PriorityDonutChart({ data = [], total = 0 }) {
  const size = 190;
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    let offset = 0;
    return data.map((item) => {
      const ratio = total > 0 ? item.total / total : 0;
      const dash = ratio * circumference;
      const seg = { ...item, dash, offset, color: PRIORITY_COLORS[item.priority] || '#64748b' };
      offset += dash;
      return seg;
    });
  }, [data, total, circumference]);

  return (
    <div className="analytics-donut-wrap">
      <div className="analytics-donut-svg-box">
        <svg viewBox={`0 0 ${size} ${size}`} className="analytics-donut-svg" role="img" aria-label="Priority distribution donut chart">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--bg-surface-alt)"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            segments.map((seg) =>
              seg.total > 0 ? (
                <circle
                  key={seg.priority}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
                  strokeDashoffset={-seg.offset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  className="donut-segment"
                >
                  <title>{`${seg.priority}: ${seg.total} (${seg.percentage}%)`}</title>
                </circle>
              ) : null
            )}
        </svg>
        <div className="analytics-donut-center">
          <strong>{total}</strong>
          <span>Total</span>
        </div>
      </div>

      <div className="analytics-donut-legend">
        {segments.map((seg) => (
          <div key={seg.priority} className="legend-row">
            <div className="row" style={{ gap: '0.5rem', flexWrap: 'nowrap' }}>
              <span className="legend-dot" style={{ background: seg.color }} />
              <span className="legend-label">{seg.priority}</span>
            </div>
            <div className="legend-values">
              <strong>{seg.total}</strong>
              <span className="text-xs text-muted">{seg.percentage}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdvancedAnalyticsSection() {
  const { noticeEventVersion } = useSocket();

  const [analytics, setAnalytics] = useState(null);
  const [indexes, setIndexes] = useState([]);
  const [showInspector, setShowInspector] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState('');

  // Department table sorting
  const [deptSort, setDeptSort] = useState({ key: 'total', dir: 'desc' });

  // Advanced paginated query state (backed by GET /api/notices/advanced)
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const [lifecycle, setLifecycle] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);

  const [queryResult, setQueryResult] = useState({
    data: [],
    pagination: { page: 1, limit: 5, total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    pipelineStages: [],
  });
  const [queryLoading, setQueryLoading] = useState(true);
  const [queryError, setQueryError] = useState('');

  const loadAnalytics = useCallback(async (opts = {}) => {
    if (!opts.silent) setAnalyticsLoading(true);
    setAnalyticsError('');
    try {
      const [dashRes, idxRes] = await Promise.all([
        analyticsService.getDashboard({ recentLimit: 6 }),
        analyticsService.getIndexes().catch(() => ({ data: [] })),
      ]);
      setAnalytics(dashRes.data || null);
      setIndexes(Array.isArray(idxRes.data) ? idxRes.data : []);
    } catch (err) {
      setAnalyticsError(extractApiError(err).message);
    } finally {
      if (!opts.silent) setAnalyticsLoading(false);
    }
  }, []);

  const loadAdvancedNotices = useCallback(async (opts = {}) => {
    if (!opts.silent) setQueryLoading(true);
    setQueryError('');
    try {
      const params = { page, limit, sort };
      if (search.trim()) params.search = search.trim();
      if (department) params.department = department;
      if (category) params.category = category;
      if (priority) params.priority = priority;
      if (lifecycle) params.lifecycle = lifecycle;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await noticeService.listAdvanced(params);
      setQueryResult({
        data: Array.isArray(res.data) ? res.data : [],
        pagination: res.pagination || { page: 1, limit, total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        pipelineStages: res.pipelineStages || [],
      });
    } catch (err) {
      setQueryError(extractApiError(err).message);
    } finally {
      if (!opts.silent) setQueryLoading(false);
    }
  }, [page, limit, sort, search, department, category, priority, lifecycle, startDate, endDate]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadAdvancedNotices(), 200);
    return () => window.clearTimeout(timer);
  }, [loadAdvancedNotices]);

  // Real-time auto-sync whenever Socket.IO emits a notice change
  useEffect(() => {
    if (noticeEventVersion === 0) return;
    loadAnalytics({ silent: true });
    loadAdvancedNotices({ silent: true });
  }, [noticeEventVersion, loadAnalytics, loadAdvancedNotices]);

  // Reset to page 1 when filters change
  const updateFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const hasFilters = Boolean(search.trim() || department || category || priority || lifecycle || startDate || endDate);
  const resetFilters = () => {
    setSearch('');
    setDepartment('');
    setCategory('');
    setPriority('');
    setLifecycle('');
    setStartDate('');
    setEndDate('');
    setSort('newest');
    setPage(1);
  };

  const summary = analytics?.summary || {
    total: 0,
    active: 0,
    scheduled: 0,
    expired: 0,
    draft: 0,
    pinned: 0,
    urgent: 0,
    urgentActive: 0,
    departmentsCount: 0,
    categoriesCount: 0,
  };

  const sortedDepartments = useMemo(() => {
    const rows = [...(analytics?.byDepartment || [])];
    rows.sort((a, b) => {
      const av = a[deptSort.key];
      const bv = b[deptSort.key];
      if (typeof av === 'string') {
        return deptSort.dir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return deptSort.dir === 'asc' ? (av || 0) - (bv || 0) : (bv || 0) - (av || 0);
    });
    return rows;
  }, [analytics?.byDepartment, deptSort]);

  const maxDeptTotal = useMemo(
    () => Math.max(1, ...(analytics?.byDepartment || []).map((d) => d.total)),
    [analytics?.byDepartment]
  );

  const maxCategoryTotal = useMemo(
    () => Math.max(1, ...(analytics?.byCategory || []).map((c) => c.total)),
    [analytics?.byCategory]
  );

  const maxTrendCount = useMemo(
    () => Math.max(1, ...(analytics?.monthlyTrend || []).map((m) => m.count)),
    [analytics?.monthlyTrend]
  );

  const toggleDeptSort = (key) => {
    setDeptSort((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: 'desc' }
    );
  };

  const { pagination } = queryResult;
  const startRow = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endRow = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="stack analytics-section">
      {/* Header banner */}
      <div className="card analytics-header-card">
        <div className="row-between" style={{ gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <div className="row" style={{ gap: '0.45rem', marginBottom: '0.25rem' }}>
              <span className="chip-xs chip-brand">
                <Database size={11} /> MongoDB Aggregation
              </span>
              <span className="chip-xs chip-teal">Live Atlas Data</span>
            </div>
            <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Advanced MongoDB Analytics</h2>
            <p className="text-sm text-muted" style={{ marginTop: '0.25rem' }}>
              Real-time department, priority, category, and activity analytics computed server-side using{' '}
              <code className="mono">$match</code>, <code className="mono">$group</code>,{' '}
              <code className="mono">$sort</code>, <code className="mono">$project</code>,{' '}
              <code className="mono">$lookup</code>, and <code className="mono">$limit</code>.
            </p>
          </div>
          <div className="row" style={{ gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowInspector((v) => !v)}
            >
              <Layers size={14} /> {showInspector ? 'Hide' : 'Inspect'} Pipeline &amp; Indexes
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                loadAnalytics();
                loadAdvancedNotices();
              }}
              disabled={analyticsLoading || queryLoading}
            >
              <RefreshCw size={14} className={analyticsLoading || queryLoading ? 'spin-icon' : ''} /> Refresh Analytics
            </button>
          </div>
        </div>

        {showInspector && (
          <div className="analytics-inspector">
            <div className="analytics-inspector-grid">
              <div>
                <div className="text-xs text-muted mb-1">Active Aggregation Stages</div>
                <div className="row" style={{ gap: '0.35rem', flexWrap: 'wrap' }}>
                  {(analytics?.pipelineStages || ['$match', '$group', '$sort', '$project', '$lookup', '$limit']).map((stage) => (
                    <span key={stage} className="pipeline-stage-pill mono">{stage}</span>
                  ))}
                </div>
                {analytics?.generatedAt && (
                  <div className="text-xs text-muted mt-1 mono">
                    Last aggregated: {new Date(analytics.generatedAt).toLocaleString('en-IN')}
                  </div>
                )}
              </div>
              <div>
                <div className="text-xs text-muted mb-1">Active MongoDB Indexes ({indexes.length})</div>
                <div className="index-pill-list">
                  {indexes.map((idx) => (
                    <span key={idx.name} className="index-pill mono" title={JSON.stringify(idx.keys)}>
                      {idx.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {analyticsError && (
        <AlertBanner variant="danger" title="Failed to load MongoDB analytics">
          <div className="row-between">
            <span>{analyticsError}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadAnalytics()}>
              Retry
            </button>
          </div>
        </AlertBanner>
      )}

      {/* Summary KPI Cards */}
      {analyticsLoading ? (
        <StatsSkeleton count={6} />
      ) : (
        <div className="stats-grid analytics-kpi-grid">
          <div className="stat-card">
            <div>
              <span>Total Notices</span>
              <strong>{summary.total}</strong>
              <small className="text-xs text-muted">{summary.departmentsCount} depts · {summary.categoriesCount} cats</small>
            </div>
            <div className="stat-icon tone-brand"><FileText size={19} /></div>
          </div>
          <div className="stat-card">
            <div>
              <span>Active Live</span>
              <strong>{summary.active}</strong>
              <small className="text-xs text-muted">
                {summary.total > 0 ? `${Math.round((summary.active / summary.total) * 100)}% of total` : '0% of total'}
              </small>
            </div>
            <div className="stat-icon tone-success"><Activity size={19} /></div>
          </div>
          <div className="stat-card">
            <div>
              <span>Expired Notices</span>
              <strong>{summary.expired}</strong>
              <small className="text-xs text-muted">Past expiry window</small>
            </div>
            <div className="stat-icon tone-muted"><Clock3 size={19} /></div>
          </div>
          <div className="stat-card">
            <div>
              <span>Scheduled</span>
              <strong>{summary.scheduled}</strong>
              <small className="text-xs text-muted">Upcoming publish</small>
            </div>
            <div className="stat-icon tone-warning"><CalendarClock size={19} /></div>
          </div>
          <div className="stat-card">
            <div>
              <span>Drafts</span>
              <strong>{summary.draft}</strong>
              <small className="text-xs text-muted">Admin private</small>
            </div>
            <div className="stat-icon tone-neutral"><FileEdit size={19} /></div>
          </div>
          <div className="stat-card">
            <div>
              <span>Pinned / Urgent</span>
              <strong>{summary.pinned} / {summary.urgent}</strong>
              <small className="text-xs text-muted">{summary.urgentActive} urgent live now</small>
            </div>
            <div className="stat-icon tone-danger"><Pin size={19} /></div>
          </div>
        </div>
      )}

      {/* Charts Row 1: Department-wise & Priority-wise */}
      {analyticsLoading ? (
        <CardsSkeleton count={2} />
      ) : (
        <div className="analytics-grid-2">
          {/* Department-wise stacked bar chart */}
          <div className="card analytics-card">
            <div className="row-between mb-1">
              <div className="row" style={{ gap: '0.45rem' }}>
                <BarChart3 size={17} style={{ color: 'var(--brand)' }} />
                <h3 className="analytics-card-title">Department-wise Notice Distribution</h3>
              </div>
              <span className="chip-xs mono">$group</span>
            </div>
            <p className="text-xs text-muted mb-2">Breakdown of Active, Scheduled, Expired, and Draft notices per department.</p>

            {(analytics?.byDepartment || []).length === 0 ? (
              <div className="analytics-empty">No department records found in MongoDB.</div>
            ) : (
              <>
                <div className="stacked-bar-list">
                  {analytics.byDepartment.map((dept) => {
                    const widthPct = Math.max((dept.total / maxDeptTotal) * 100, 4);
                    const activePct = dept.total ? (dept.active / dept.total) * 100 : 0;
                    const schedPct = dept.total ? (dept.scheduled / dept.total) * 100 : 0;
                    const expPct = dept.total ? (dept.expired / dept.total) * 100 : 0;
                    const draftPct = dept.total ? (dept.draft / dept.total) * 100 : 0;

                    return (
                      <div key={dept.department} className="stacked-bar-item">
                        <div className="row-between text-sm">
                          <strong style={{ fontSize: '0.84rem' }}>{dept.department}</strong>
                          <span className="text-xs text-muted mono">
                            {dept.total} notice{dept.total === 1 ? '' : 's'} ({dept.percentage}%)
                          </span>
                        </div>
                        <div className="stacked-bar-track">
                          <div className="stacked-bar-fill" style={{ width: `${widthPct}%` }}>
                            {dept.active > 0 && (
                              <div className="seg-active" style={{ width: `${activePct}%` }} title={`Active: ${dept.active}`} />
                            )}
                            {dept.scheduled > 0 && (
                              <div className="seg-scheduled" style={{ width: `${schedPct}%` }} title={`Scheduled: ${dept.scheduled}`} />
                            )}
                            {dept.expired > 0 && (
                              <div className="seg-expired" style={{ width: `${expPct}%` }} title={`Expired: ${dept.expired}`} />
                            )}
                            {dept.draft > 0 && (
                              <div className="seg-draft" style={{ width: `${draftPct}%` }} title={`Draft: ${dept.draft}`} />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="chart-mini-legend">
                  <span><i className="seg-active" /> Active</span>
                  <span><i className="seg-scheduled" /> Scheduled</span>
                  <span><i className="seg-expired" /> Expired</span>
                  <span><i className="seg-draft" /> Draft</span>
                </div>
              </>
            )}
          </div>

          {/* Priority-wise Donut Chart */}
          <div className="card analytics-card">
            <div className="row-between mb-1">
              <div className="row" style={{ gap: '0.45rem' }}>
                <Sparkles size={17} style={{ color: 'var(--danger)' }} />
                <h3 className="analytics-card-title">Priority-wise Analytics</h3>
              </div>
              <span className="chip-xs mono">$group + $sort</span>
            </div>
            <p className="text-xs text-muted mb-2">Exact priority share across all documents in MongoDB Atlas.</p>

            <PriorityDonutChart data={analytics?.byPriority || []} total={summary.total} />

            <div className="priority-mini-table">
              {(analytics?.byPriority || []).map((p) => (
                <div key={p.priority} className="priority-mini-row">
                  <StatusBadge value={p.priority} />
                  <span className="text-xs text-muted">Active: <strong>{p.active}</strong></span>
                  <span className="text-xs text-muted">Expired: <strong>{p.expired}</strong></span>
                  <span className="text-xs text-muted">Draft: <strong>{p.draft}</strong></span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Charts Row 2: Category breakdown & Monthly Trend */}
      {!analyticsLoading && (
        <div className="analytics-grid-2">
          <div className="card analytics-card">
            <div className="row-between mb-1">
              <div className="row" style={{ gap: '0.45rem' }}>
                <Layers size={17} style={{ color: 'var(--accent)' }} />
                <h3 className="analytics-card-title">Category-wise Breakdown</h3>
              </div>
              <span className="chip-xs mono">$group</span>
            </div>
            {(analytics?.byCategory || []).length === 0 ? (
              <div className="analytics-empty">No category data available.</div>
            ) : (
              <div className="stacked-bar-list mt-1">
                {analytics.byCategory.map((cat) => (
                  <div key={cat.category} className="stacked-bar-item">
                    <div className="row-between text-sm">
                      <div className="row" style={{ gap: '0.45rem' }}>
                        <span className={`cat-pill cat-${String(cat.category).toLowerCase()}`}>{cat.category}</span>
                        {cat.urgent > 0 && <span className="chip-xs chip-danger">{cat.urgent} urgent</span>}
                      </div>
                      <span className="text-xs text-muted mono">
                        {cat.total} ({cat.percentage}%)
                      </span>
                    </div>
                    <div className="stacked-bar-track">
                      <div
                        className="single-bar-fill"
                        style={{
                          width: `${Math.max((cat.total / maxCategoryTotal) * 100, 4)}%`,
                          background: CATEGORY_COLORS[cat.category] || 'var(--brand)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card analytics-card">
            <div className="row-between mb-1">
              <div className="row" style={{ gap: '0.45rem' }}>
                <TrendingUp size={17} style={{ color: 'var(--success)' }} />
                <h3 className="analytics-card-title">Publishing Trend (By Month)</h3>
              </div>
              <span className="chip-xs mono">$year / $month</span>
            </div>
            {(analytics?.monthlyTrend || []).length === 0 ? (
              <div className="analytics-empty">No publishing trend data yet.</div>
            ) : (
              <div className="trend-chart">
                {analytics.monthlyTrend.map((point) => {
                  const pct = Math.max(Math.round((point.count / maxTrendCount) * 100), 10);
                  return (
                    <div key={point.label} className="trend-col" title={`${point.label}: ${point.count} total, ${point.active} active`}>
                      <span className="trend-val mono">{point.count}</span>
                      <div className="trend-bar-bg">
                        <div className="trend-bar-fill" style={{ height: `${pct}%` }} />
                      </div>
                      <span className="trend-label">{point.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Department-wise table + Recent Activity ($lookup) */}
      {!analyticsLoading && (
        <div className="analytics-grid-2-wide">
          <div className="card analytics-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="analytics-card-head">
              <div className="row" style={{ gap: '0.45rem' }}>
                <Building2 size={17} style={{ color: 'var(--brand)' }} />
                <h3 className="analytics-card-title">Department-wise Statistics Table</h3>
              </div>
              <span className="text-xs text-muted">Click column headers to sort</span>
            </div>
            <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    {[
                      ['department', 'Department'],
                      ['total', 'Total'],
                      ['active', 'Active'],
                      ['scheduled', 'Sched.'],
                      ['expired', 'Expired'],
                      ['draft', 'Draft'],
                      ['urgent', 'Urgent'],
                      ['percentage', 'Share'],
                    ].map(([key, label]) => (
                      <th
                        key={key}
                        onClick={() => toggleDeptSort(key)}
                        style={{ cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}
                      >
                        {label} {deptSort.key === key ? (deptSort.dir === 'desc' ? '↓' : '↑') : ''}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sortedDepartments.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '1.5rem' }} className="text-muted text-sm">
                        No department analytics available.
                      </td>
                    </tr>
                  ) : (
                    sortedDepartments.map((d) => (
                      <tr key={d.department}>
                        <td><span className="tag">{d.department}</span></td>
                        <td className="mono"><strong>{d.total}</strong></td>
                        <td className="mono" style={{ color: 'var(--success)' }}>{d.active}</td>
                        <td className="mono" style={{ color: 'var(--warning)' }}>{d.scheduled}</td>
                        <td className="mono text-muted">{d.expired}</td>
                        <td className="mono text-muted">{d.draft}</td>
                        <td className="mono" style={{ color: d.urgent > 0 ? 'var(--danger)' : 'var(--text-muted)' }}>
                          {d.urgent}
                        </td>
                        <td className="mono text-xs">{d.percentage}%</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card analytics-card">
            <div className="row-between mb-1">
              <div className="row" style={{ gap: '0.45rem' }}>
                <Activity size={17} style={{ color: 'var(--brand)' }} />
                <h3 className="analytics-card-title">Recent Notice Activity</h3>
              </div>
              <span className="chip-xs mono">$lookup + $limit</span>
            </div>
            <p className="text-xs text-muted mb-2">Joined with <code className="mono">users</code> collection for author details.</p>

            {(analytics?.recentActivity || []).length === 0 ? (
              <div className="analytics-empty">No recent notice activity found.</div>
            ) : (
              <div className="activity-feed">
                {analytics.recentActivity.map((item) => (
                  <Link key={item._id} to={`/notices/${item._id}`} className="activity-item">
                    <div className="row-between" style={{ gap: '0.5rem', flexWrap: 'nowrap' }}>
                      <strong className="activity-title">{item.title}</strong>
                      <StatusBadge value={item.lifecycleState} />
                    </div>
                    <div className="row text-xs text-muted" style={{ gap: '0.45rem', marginTop: '0.25rem' }}>
                      <span className={`cat-pill cat-${String(item.category).toLowerCase()}`} style={{ fontSize: '0.68rem', padding: '0.1rem 0.45rem' }}>
                        {item.category}
                      </span>
                      <span>{item.department}</span>
                      <span>·</span>
                      <span className="row" style={{ gap: '0.2rem' }}>
                        <User size={11} /> {item.authorName}
                      </span>
                      <span>·</span>
                      <span>{formatRelativeTime(item.createdAt || item.publishAt)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Advanced Search, Filter, Date-Range, Sort & Paginated Explorer */}
      <div className="card stack-sm" style={{ padding: '1.15rem' }}>
        <div className="row-between" style={{ gap: '0.75rem', flexWrap: 'wrap' }}>
          <div>
            <div className="row" style={{ gap: '0.45rem' }}>
              <CalendarRange size={17} style={{ color: 'var(--brand)' }} />
              <h3 className="analytics-card-title">Advanced Search, Filtering &amp; Pagination</h3>
              <span className="chip-xs mono">GET /api/notices/advanced</span>
            </div>
            <p className="text-xs text-muted" style={{ marginTop: 2 }}>
              Server-side MongoDB aggregation using <code className="mono">$match</code>,{' '}
              <code className="mono">$sort</code>, <code className="mono">$skip</code>,{' '}
              <code className="mono">$limit</code>, and <code className="mono">$lookup</code>.
            </p>
          </div>
          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
              <X size={14} /> Reset Filters
            </button>
          )}
        </div>

        <div className="filter-bar">
          <div className="search-input-wrap" style={{ flex: '1 1 220px' }}>
            <Search size={15} className="search-icon" />
            <input
              className="form-input"
              placeholder="Search title, description, dept, category…"
              value={search}
              onChange={(e) => updateFilter(setSearch)(e.target.value)}
            />
            {search && (
              <button type="button" className="search-clear" onClick={() => updateFilter(setSearch)('')} aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </div>

          <select className="form-select" value={department} onChange={(e) => updateFilter(setDepartment)(e.target.value)} aria-label="Filter department">
            <option value="">All Departments</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>

          <select className="form-select" value={category} onChange={(e) => updateFilter(setCategory)(e.target.value)} aria-label="Filter category">
            <option value="">All Categories</option>
            {NOTICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>

          <select className="form-select" value={priority} onChange={(e) => updateFilter(setPriority)(e.target.value)} aria-label="Filter priority">
            <option value="">All Priorities</option>
            {NOTICE_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>

          <select className="form-select" value={lifecycle} onChange={(e) => updateFilter(setLifecycle)(e.target.value)} aria-label="Filter lifecycle">
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Expired">Expired</option>
            <option value="Draft">Draft</option>
          </select>
        </div>

        <div className="analytics-date-row">
          <label className="date-filter-field">
            <span className="text-xs text-muted">From Date</span>
            <input
              type="date"
              className="form-input"
              value={startDate}
              onChange={(e) => updateFilter(setStartDate)(e.target.value)}
              aria-label="Start date"
            />
          </label>
          <label className="date-filter-field">
            <span className="text-xs text-muted">To Date</span>
            <input
              type="date"
              className="form-input"
              value={endDate}
              onChange={(e) => updateFilter(setEndDate)(e.target.value)}
              aria-label="End date"
            />
          </label>
          <label className="date-filter-field">
            <span className="text-xs text-muted">Sort By</span>
            <select className="form-select" value={sort} onChange={(e) => updateFilter(setSort)(e.target.value)} aria-label="Sort results">
              <option value="newest">Date: Newest First</option>
              <option value="oldest">Date: Oldest First</option>
              <option value="priority">Priority (Urgent → Normal)</option>
              <option value="category">Category (A–Z)</option>
              <option value="department">Department (A–Z)</option>
              <option value="expiry">Expiring Soon</option>
              <option value="title">Title (A–Z)</option>
            </select>
          </label>
          <label className="date-filter-field">
            <span className="text-xs text-muted">Per Page</span>
            <select
              className="form-select"
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              aria-label="Items per page"
            >
              <option value={5}>5 rows</option>
              <option value={10}>10 rows</option>
              <option value={20}>20 rows</option>
              <option value={50}>50 rows</option>
            </select>
          </label>
        </div>

        {queryError && (
          <AlertBanner variant="danger" title="Query Validation / Fetch Error">
            {queryError}
          </AlertBanner>
        )}

        {queryLoading ? (
          <TableSkeleton rows={limit > 6 ? 6 : limit} />
        ) : queryResult.data.length === 0 ? (
          <div className="empty-state" style={{ padding: '2rem 1rem' }}>
            <div className="empty-state-icon"><Database size={24} /></div>
            <strong>No notices match this aggregation query</strong>
            <span className="text-sm">Adjust the search keyword, date range, or filters to see matching records.</span>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Notice</th>
                  <th>Category</th>
                  <th>Department</th>
                  <th>Priority</th>
                  <th>Publish / Expiry</th>
                  <th>Author</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {queryResult.data.map((notice) => (
                  <tr key={notice._id}>
                    <td className="table-notice-cell">
                      <div className="table-title-row">
                        {notice.pinned && <span className="pin-dot" title="Pinned"><Pin size={12} /></span>}
                        <Link to={`/notices/${notice._id}`} className="table-notice-title">
                          {notice.title}
                        </Link>
                      </div>
                      <span className="table-notice-desc">{notice.description}</span>
                    </td>
                    <td><span className={`cat-pill cat-${String(notice.category).toLowerCase()}`}>{notice.category}</span></td>
                    <td><span className="tag">{notice.department}</span></td>
                    <td><StatusBadge value={notice.priority} /></td>
                    <td className="table-date-cell">
                      <div>{formatDisplayDate(notice.publishAt)}</div>
                      <div className="text-xs text-muted">exp {formatDisplayDate(notice.expiresAt)}</div>
                    </td>
                    <td className="text-sm text-muted">{notice.createdBy?.name || 'Admin'}</td>
                    <td><StatusBadge value={notice.lifecycleState} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        <div className="pagination-bar">
          <div className="text-xs text-muted mono">
            Showing {startRow}–{endRow} of {pagination.total} notices · Page {pagination.page} of {pagination.totalPages}
          </div>
          <div className="row" style={{ gap: '0.35rem' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!pagination.hasPrevPage || queryLoading}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
            >
              <ChevronLeft size={14} /> Prev
            </button>
            {Array.from({ length: Math.min(pagination.totalPages, 5) }, (_, idx) => {
              const half = 2;
              let startPage = Math.max(1, pagination.page - half);
              const maxStart = Math.max(1, pagination.totalPages - 4);
              startPage = Math.min(startPage, maxStart);
              const pageNum = startPage + idx;
              if (pageNum > pagination.totalPages) return null;
              return (
                <button
                  key={pageNum}
                  type="button"
                  className={`btn btn-sm ${pageNum === pagination.page ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setPage(pageNum)}
                  disabled={queryLoading}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!pagination.hasNextPage || queryLoading}
              onClick={() => setPage((p) => Math.min(p + 1, pagination.totalPages))}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
