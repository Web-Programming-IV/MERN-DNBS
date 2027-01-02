import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BellRing,
  BookOpen,
  Building2,
  Database,
  GraduationCap,
  PartyPopper,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { noticeService } from '../services/noticeService.js';
import { extractApiError } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { NOTICE_CATEGORIES } from '../utils/constants.js';
import NoticeCard from '../components/NoticeCard.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import { CardsSkeleton, StatsSkeleton } from '../components/SkeletonLoader.jsx';
import LiveStatusPill from '../components/LiveStatusPill.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function StudentDashboardPage() {
  useDocumentTitle('Student Notice Board');
  const { user } = useAuth();
  const { noticeEventVersion } = useSocket();
  const isAdmin = user?.role === 'admin';

  const [notices, setNotices] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [error, setError] = useState('');
  const [scope, setScope] = useState('all');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');

  const loadNotices = useCallback(async (opts = {}) => {
    if (!opts.silent) setLoading(true);
    setError('');
    try {
      const params = {};
      if (!isAdmin && scope) params.scope = scope;
      if (category) params.category = category;
      if (search.trim()) params.search = search.trim();
      if (isAdmin) params.lifecycle = 'Active';

      const [listRes, statsRes] = await Promise.all([
        noticeService.list(params),
        noticeService.stats(),
      ]);
      setNotices(listRes.data || []);
      setStats(statsRes.data || {});
      setInitialLoaded(true);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      if (!opts.silent) setLoading(false);
    }
  }, [scope, category, search, isAdmin]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadNotices(), 200);
    return () => window.clearTimeout(timer);
  }, [loadNotices]);

  // Real-time WebSocket auto-refresh without manual page reload
  useEffect(() => {
    if (noticeEventVersion === 0) return;
    loadNotices({ silent: true });
  }, [noticeEventVersion, loadNotices]);

  const hasFilters = Boolean(category || search.trim());

  return (
    <div className="page-container stack">
      <div className="portal-hero-banner page-header-row">
        <div>
          <span className="section-eyebrow">
            Hindustan Institute of Technology · {isAdmin ? 'Active Campus Preview' : `${user?.department} Department Feed`}
          </span>
          <h1>Welcome, {user?.name?.split(' ')[0]}</h1>
          <p>
            {isAdmin
              ? 'Live view of all currently active published notices across departments.'
              : `Active notices for ${user?.department} and all-department circulars${user?.registerNumber ? ` · Reg No: ${user.registerNumber}` : ''}.`}
          </p>
        </div>
        <div className="row" style={{ gap: '0.55rem' }}>
          <LiveStatusPill />
          <button type="button" className="btn btn-secondary" onClick={() => loadNotices()} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin-icon' : ''} /> Refresh
          </button>
          <Link to="/explorer" className="btn btn-primary">
            <Database size={15} /> Notice Explorer
          </Link>
        </div>
      </div>

      {!isAdmin && (
        !initialLoaded && loading ? (
          <StatsSkeleton count={4} />
        ) : (
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))' }}>
            <div className="stat-card">
              <div><span>Visible Notices</span><strong>{stats.visible ?? 0}</strong></div>
              <div className="stat-icon tone-brand"><BellRing size={19} /></div>
            </div>
            <div className="stat-card">
              <div><span>{user?.department} Only</span><strong>{stats.myDepartment ?? 0}</strong></div>
              <div className="stat-icon tone-info"><Building2 size={19} /></div>
            </div>
            <div className="stat-card">
              <div><span>Exams &amp; Academic</span><strong>{(stats.examination ?? 0) + (stats.academic ?? 0)}</strong></div>
              <div className="stat-icon tone-success"><GraduationCap size={19} /></div>
            </div>
            <div className="stat-card">
              <div><span>Urgent Alerts</span><strong>{stats.urgent ?? 0}</strong></div>
              <div className="stat-icon tone-danger"><AlertCircle size={19} /></div>
            </div>
          </div>
        )
      )}

      <div className="card toolbar-card stack-sm">
        <div className="row-between" style={{ gap: '0.85rem', flexWrap: 'wrap' }}>
          {!isAdmin && (
            <div className="segmented-toggle" role="tablist" aria-label="Notice scope">
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'all'}
                className={`seg-btn ${scope === 'all' ? 'active' : ''}`}
                onClick={() => setScope('all')}
              >
                For Me ({user?.department} + Campus)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'my-dept'}
                className={`seg-btn ${scope === 'my-dept' ? 'active' : ''}`}
                onClick={() => setScope('my-dept')}
              >
                {user?.department} Only
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'campus'}
                className={`seg-btn ${scope === 'campus' ? 'active' : ''}`}
                onClick={() => setScope('campus')}
              >
                All Campus
              </button>
            </div>
          )}

          <div className="row" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
            {[
              { label: 'Academic', icon: BookOpen },
              { label: 'Examination', icon: GraduationCap },
              { label: 'Events', icon: PartyPopper },
            ].map(({ label, icon: Icon }) => (
              <button
                key={label}
                type="button"
                className={`chip-btn ${category === label ? 'active' : ''}`}
                onClick={() => setCategory((prev) => (prev === label ? '' : label))}
              >
                <Icon size={13} /> {label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-bar">
          <div className="search-input-wrap" style={{ flex: '1 1 260px' }}>
            <Search size={15} className="search-icon" />
            <input
              className="form-input"
              placeholder="Search announcements, exam schedules, events…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button type="button" className="search-clear" onClick={() => setSearch('')} aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </div>
          <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
            <option value="">All Categories</option>
            {NOTICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setCategory(''); setSearch(''); }}>
              <X size={14} /> Clear
            </button>
          )}
        </div>
      </div>

      {error && (
        <AlertBanner variant="danger" title="Unable to load notices">
          <div className="row-between" style={{ gap: '0.75rem' }}>
            <span>{error}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadNotices()}>
              Retry
            </button>
          </div>
        </AlertBanner>
      )}

      {loading ? (
        <CardsSkeleton count={6} />
      ) : notices.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><BellRing size={26} /></div>
          <strong>No notices found</strong>
          <span className="text-sm">
            {hasFilters
              ? 'Try clearing your search or selecting a different category.'
              : 'New notices for your department will appear here automatically.'}
          </span>
          {hasFilters && (
            <button type="button" className="btn btn-secondary btn-sm mt-1" onClick={() => { setCategory(''); setSearch(''); }}>
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid-3">
          {notices.map((notice) => (
            <NoticeCard key={notice._id} notice={notice} showAuthor showExpiry />
          ))}
        </div>
      )}
    </div>
  );
}
