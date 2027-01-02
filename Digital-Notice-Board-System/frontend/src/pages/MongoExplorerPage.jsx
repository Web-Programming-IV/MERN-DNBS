import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  FileText,
  Filter,
  LayoutGrid,
  List,
  Pin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import { noticeService } from '../services/noticeService.js';
import { extractApiError } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  DEPARTMENTS,
  NOTICE_CATEGORIES,
  NOTICE_PRIORITIES,
  formatDisplayDate,
  getLifecycleState,
} from '../utils/constants.js';
import NoticeCard from '../components/NoticeCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import LiveStatusPill from '../components/LiveStatusPill.jsx';
import { CardsSkeleton, TableSkeleton } from '../components/SkeletonLoader.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function MongoExplorerPage() {
  useDocumentTitle('MongoDB Notice Explorer');
  const { user } = useAuth();
  const { noticeEventVersion } = useSocket();
  const toast = useToast();
  const outletCtx = useOutletContext() || {};
  const apiStatus = outletCtx.apiStatus;
  const isAdmin = user?.role === 'admin';

  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastFetchedAt, setLastFetchedAt] = useState(null);
  const [queryLatencyMs, setQueryLatencyMs] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [showQueryInfo, setShowQueryInfo] = useState(false);

  // Dynamic query filters backed directly by MongoDB
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [department, setDepartment] = useState('');
  const [scope, setScope] = useState('all');
  const [priority, setPriority] = useState('');
  const [lifecycle, setLifecycle] = useState('');
  const [sort, setSort] = useState('newest');

  const buildParams = useCallback(() => {
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (category) params.category = category;
    if (priority) params.priority = priority;
    if (sort && sort !== 'newest') params.sort = sort;

    if (isAdmin) {
      if (department) params.department = department;
      if (lifecycle) params.lifecycle = lifecycle;
    } else if (scope && scope !== 'all') {
      params.scope = scope;
    }
    return params;
  }, [search, category, department, scope, priority, lifecycle, sort, isAdmin]);

  const fetchNotices = useCallback(async (opts = {}) => {
    if (!opts.silent) setLoading(true);
    setError('');
    try {
      const started = performance.now();
      const params = buildParams();
      const res = await noticeService.list(params);
      setQueryLatencyMs(Math.round(performance.now() - started));
      setNotices(Array.isArray(res.data) ? res.data : []);
      setLastFetchedAt(new Date());
    } catch (err) {
      setError(extractApiError(err).message);
      setNotices([]);
    } finally {
      if (!opts.silent) setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => fetchNotices(), 220);
    return () => window.clearTimeout(timer);
  }, [fetchNotices]);

  // Real-time WebSocket auto-sync: automatically reflect created, updated, or deleted notices
  useEffect(() => {
    if (noticeEventVersion === 0) return;
    fetchNotices({ silent: true });
  }, [noticeEventVersion, fetchNotices]);

  const summary = useMemo(() => {
    const urgent = notices.filter((n) => n.priority === 'Urgent').length;
    const pinned = notices.filter((n) => n.pinned).length;
    const active = notices.filter((n) => getLifecycleState(n) === 'Active').length;
    return { total: notices.length, active, urgent, pinned };
  }, [notices]);

  const activeFilters = useMemo(() => {
    const chips = [];
    if (search.trim()) chips.push({ key: 'search', label: `Search: "${search.trim()}"`, clear: () => setSearch('') });
    if (category) chips.push({ key: 'category', label: `Category: ${category}`, clear: () => setCategory('') });
    if (isAdmin && department) chips.push({ key: 'dept', label: `Dept: ${department}`, clear: () => setDepartment('') });
    if (!isAdmin && scope !== 'all') chips.push({ key: 'scope', label: scope === 'my-dept' ? `${user?.department} Only` : 'All Campus', clear: () => setScope('all') });
    if (priority) chips.push({ key: 'priority', label: `Priority: ${priority}`, clear: () => setPriority('') });
    if (isAdmin && lifecycle) chips.push({ key: 'lifecycle', label: `Status: ${lifecycle}`, clear: () => setLifecycle('') });
    return chips;
  }, [search, category, department, scope, priority, lifecycle, isAdmin, user?.department]);

  const resetAll = () => {
    setSearch('');
    setCategory('');
    setDepartment('');
    setScope('all');
    setPriority('');
    setLifecycle('');
    setSort('newest');
  };

  const queryPreview = useMemo(() => {
    const params = new URLSearchParams(buildParams()).toString();
    return `/api/notices${params ? `?${params}` : ''}`;
  }, [buildParams]);

  return (
    <div className="page-container stack">
      <div className="portal-hero-banner page-header-row">
        <div>
          <span className="section-eyebrow">Hindustan Institute of Technology · Live MongoDB → React</span>
          <h1>Notice Explorer</h1>
          <p>
            Query live campus notices directly from MongoDB Atlas with dynamic search, multi-facet filtering, sorting, and automatic real-time sync.
            {isAdmin ? ' Showing all lifecycle states (Admin access).' : ` Scoped securely to ${user?.department} & All Departments.`}
          </p>
        </div>
        <div className="row" style={{ gap: '0.55rem' }}>
          <LiveStatusPill />
          <button type="button" className="btn btn-secondary" onClick={() => fetchNotices()} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin-icon' : ''} /> Refresh Data
          </button>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        <div className="stat-card">
          <div>
            <span>Matching Records</span>
            <strong>{loading ? '—' : summary.total}</strong>
          </div>
          <div className="stat-icon tone-brand"><Database size={19} /></div>
        </div>
        <div className="stat-card">
          <div>
            <span>Active Notices</span>
            <strong>{loading ? '—' : summary.active}</strong>
          </div>
          <div className="stat-icon tone-success"><FileText size={19} /></div>
        </div>
        <div className="stat-card">
          <div>
            <span>Urgent Priority</span>
            <strong>{loading ? '—' : summary.urgent}</strong>
          </div>
          <div className="stat-icon tone-danger"><AlertCircle size={19} /></div>
        </div>
        <div className="stat-card">
          <div>
            <span>Pinned</span>
            <strong>{loading ? '—' : summary.pinned}</strong>
          </div>
          <div className="stat-icon tone-info"><Pin size={19} /></div>
        </div>
      </div>

      <div className="card toolbar-card stack-sm">
        <div className="row-between" style={{ gap: '0.75rem', flexWrap: 'wrap' }}>
          <div className="row" style={{ gap: '0.45rem' }}>
            <SlidersHorizontal size={16} style={{ color: 'var(--brand)' }} />
            <strong style={{ fontSize: '0.92rem' }}>Dynamic MongoDB Filters</strong>
            <span className="chip-xs mono">
              {apiStatus?.health?.database?.databaseName || 'MongoDB'}
            </span>
          </div>

          <div className="row" style={{ gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowQueryInfo((v) => !v)}
            >
              <Filter size={13} /> Query Preview {showQueryInfo ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
            <div className="segmented-toggle" role="group" aria-label="Display layout">
              <button
                type="button"
                className={`seg-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
              >
                <LayoutGrid size={14} /> Cards
              </button>
              <button
                type="button"
                className={`seg-btn ${viewMode === 'table' ? 'active' : ''}`}
                onClick={() => setViewMode('table')}
              >
                <List size={14} /> Table
              </button>
            </div>
          </div>
        </div>

        <div className="filter-bar">
          <div className="search-input-wrap" style={{ flex: '1 1 260px' }}>
            <Search size={15} className="search-icon" />
            <input
              className="form-input"
              placeholder="Search title, description, category, or department…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button type="button" className="search-clear" onClick={() => setSearch('')} aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </div>

          <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
            <option value="">All Categories</option>
            {NOTICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>

          {isAdmin ? (
            <select className="form-select" value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Department">
              <option value="">All Departments</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          ) : (
            <select className="form-select" value={scope} onChange={(e) => setScope(e.target.value)} aria-label="Audience scope">
              <option value="all">{user?.department} + Campus</option>
              <option value="my-dept">{user?.department} Only</option>
              <option value="campus">All Campus Only</option>
            </select>
          )}

          <select className="form-select" value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority">
            <option value="">All Priorities</option>
            {NOTICE_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>

          {isAdmin && (
            <select className="form-select" value={lifecycle} onChange={(e) => setLifecycle(e.target.value)} aria-label="Lifecycle state">
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Draft">Draft</option>
              <option value="Expired">Expired</option>
            </select>
          )}

          <select className="form-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort order">
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="priority">Sort: Priority</option>
            <option value="expiry">Sort: Expiring Soon</option>
            <option value="title">Sort: Title (A–Z)</option>
          </select>
        </div>

        {(activeFilters.length > 0 || lastFetchedAt) && (
          <div className="row-between" style={{ gap: '0.5rem', flexWrap: 'wrap', paddingTop: '0.35rem', borderTop: '1px solid var(--border)' }}>
            <div className="row" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
              {activeFilters.map((f) => (
                <button key={f.key} type="button" className="filter-chip" onClick={f.clear}>
                  <span>{f.label}</span>
                  <X size={12} />
                </button>
              ))}
              {activeFilters.length > 0 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={resetAll}>
                  Reset All
                </button>
              )}
              {activeFilters.length === 0 && (
                <span className="text-xs text-muted">No filters applied — showing all accessible notices</span>
              )}
            </div>
            {lastFetchedAt && (
              <span className="text-xs text-muted mono">
                Synced at {lastFetchedAt.toLocaleTimeString()}
              </span>
            )}
          </div>
        )}

        {showQueryInfo && (
          <div className="query-preview-box">
            <div className="row-between" style={{ marginBottom: 6, gap: '0.5rem' }}>
              <span className="text-xs text-muted">
                Active REST Endpoint (Bearer JWT · role: <strong>{user?.role}</strong>
                {queryLatencyMs !== null ? ` · ${queryLatencyMs} ms` : ''})
              </span>
              <button
                type="button"
                className="copy-mini-btn"
                onClick={() => {
                  navigator.clipboard?.writeText(queryPreview);
                  toast.success('REST query URL copied.');
                }}
              >
                <Copy size={11} /> Copy Query
              </button>
            </div>
            <code className="mono text-sm">GET {queryPreview}</code>
          </div>
        )}
      </div>

      {error && (
        <AlertBanner variant="danger" title="MongoDB Data Fetch Error">
          <div className="row-between" style={{ gap: '0.75rem' }}>
            <span>{error}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => fetchNotices()}>
              Retry Query
            </button>
          </div>
        </AlertBanner>
      )}

      {loading ? (
        viewMode === 'grid' ? <CardsSkeleton count={6} /> : <TableSkeleton rows={6} />
      ) : notices.length === 0 && !error ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Database size={26} /></div>
          <strong>No matching notices found in MongoDB</strong>
          <span className="text-sm">
            {activeFilters.length > 0
              ? 'Try widening your search query or clearing some filters.'
              : 'There are currently no notices accessible for your role.'}
          </span>
          {activeFilters.length > 0 && (
            <button type="button" className="btn btn-secondary btn-sm mt-1" onClick={resetAll}>
              Reset All Filters
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid-3">
          {notices.map((notice) => (
            <NoticeCard
              key={notice._id}
              notice={notice}
              showAuthor
              showExpiry
              showLifecycle={isAdmin}
            />
          ))}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title &amp; Description</th>
                <th>Category</th>
                <th>Department</th>
                <th>Priority</th>
                <th>Date</th>
                <th>Author</th>
                {isAdmin && <th>Status</th>}
              </tr>
            </thead>
            <tbody>
              {notices.map((notice) => {
                const catTone = String(notice.category || 'general').toLowerCase();
                return (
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
                    <td><span className={`cat-pill cat-${catTone}`}>{notice.category}</span></td>
                    <td>
                      <span className="tag">
                        <Building2 size={11} style={{ display: 'inline', verticalAlign: '-1px', marginRight: 3 }} />
                        {notice.department}
                      </span>
                    </td>
                    <td><StatusBadge value={notice.priority} /></td>
                    <td className="table-date-cell">
                      <div className="row" style={{ gap: '0.25rem', flexWrap: 'nowrap' }}>
                        <CalendarDays size={12} /> {formatDisplayDate(notice.publishAt)}
                      </div>
                      <div className="text-xs text-muted">exp {formatDisplayDate(notice.expiresAt)}</div>
                    </td>
                    <td className="text-sm text-muted">
                      <span className="row" style={{ gap: '0.25rem', flexWrap: 'nowrap' }}>
                        <User size={12} /> {notice.createdBy?.name || 'Admin'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td><StatusBadge value={getLifecycleState(notice)} /></td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
