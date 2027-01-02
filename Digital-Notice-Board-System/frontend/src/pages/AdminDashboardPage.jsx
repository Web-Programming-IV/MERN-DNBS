import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  BarChart3,
  CalendarClock,
  Clock3,
  FileEdit,
  FileText,
  LayoutGrid,
  List,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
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
  formatDisplayDate,
  getLifecycleState,
} from '../utils/constants.js';
import StatusBadge from '../components/StatusBadge.jsx';
import NoticeCard from '../components/NoticeCard.jsx';
import NoticeFormModal from '../components/NoticeFormModal.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import AdvancedAnalyticsSection from '../components/AdvancedAnalyticsSection.jsx';
import { CardsSkeleton, StatsSkeleton, TableSkeleton } from '../components/SkeletonLoader.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function AdminDashboardPage() {
  useDocumentTitle('Admin Dashboard');
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'analytics' ? 'analytics' : 'manage';
  const setActiveTab = (tab) => {
    if (tab === 'analytics') setSearchParams({ tab: 'analytics' });
    else setSearchParams({});
  };
  const { user } = useAuth();
  const { noticeEventVersion, presence } = useSocket();
  const toast = useToast();

  const [notices, setNotices] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, scheduled: 0, expired: 0, draft: 0, urgent: 0 });
  const [loading, setLoading] = useState(true);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('table');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [department, setDepartment] = useState('');
  const [lifecycle, setLifecycle] = useState('');

  const [modalState, setModalState] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async (opts = {}) => {
    if (!opts.silent) setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (category) params.category = category;
      if (department) params.department = department;
      if (lifecycle) params.lifecycle = lifecycle;

      const [listRes, statsRes] = await Promise.all([
        noticeService.list(params),
        noticeService.stats(),
      ]);
      setNotices(listRes.data || []);
      setStats(statsRes.data || { total: 0, active: 0, scheduled: 0, expired: 0, draft: 0, urgent: 0 });
      setInitialLoaded(true);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      if (!opts.silent) setLoading(false);
    }
  }, [search, category, department, lifecycle]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadData(), 200);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  // Real-time WebSocket auto-sync when notices change in another tab/admin session
  useEffect(() => {
    if (noticeEventVersion === 0) return;
    loadData({ silent: true });
  }, [noticeEventVersion, loadData]);

  const hasFilters = Boolean(search.trim() || category || department || lifecycle);
  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setDepartment('');
    setLifecycle('');
  };

  async function handleSave(payload) {
    try {
      if (modalState?.notice?._id) {
        await noticeService.update(modalState.notice._id, payload);
        toast.success('Notice updated and broadcast to targeted users.', { title: 'Notice Updated' });
      } else {
        await noticeService.create(payload);
        toast.success(
          payload.status === 'Draft'
            ? 'Notice saved privately as a draft.'
            : `Notice published live to ${payload.department}.`,
          { title: payload.status === 'Draft' ? 'Draft Saved' : 'Published Live' }
        );
      }
      setModalState(null);
      await loadData({ silent: true });
    } catch (err) {
      throw extractApiError(err);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await noticeService.remove(deleteTarget._id);
      toast.success('Notice deleted and removed from student feeds.');
      setDeleteTarget(null);
      await loadData({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setDeleting(false);
    }
  }

  const statItems = [
    { key: '', label: 'Total Notices', value: stats.total, icon: FileText, tone: 'brand' },
    { key: 'Active', label: 'Active Live', value: stats.active, icon: Activity, tone: 'success' },
    { key: 'Scheduled', label: 'Scheduled', value: stats.scheduled, icon: CalendarClock, tone: 'warning' },
    { key: 'Draft', label: 'Drafts', value: stats.draft, icon: FileEdit, tone: 'neutral' },
    { key: 'Expired', label: 'Expired', value: stats.expired, icon: Clock3, tone: 'muted' },
    { key: 'Urgent', label: 'Urgent Active', value: stats.urgent, icon: AlertCircle, tone: 'danger', clickable: false },
  ];

  return (
    <div className="page-container stack">
      <div className="portal-hero-banner page-header-row">
        <div>
          <span className="section-eyebrow">Hindustan Institute of Technology · Administrator Workspace</span>
          <h1>Notice Board Management</h1>
          <p>
            Welcome, {user?.name}. Create, edit, schedule, pin, analyze, and broadcast notices in real time across campus departments.
          </p>
        </div>
        <div className="row" style={{ gap: '0.55rem' }}>
          {presence && (
            <span className="presence-pill" title="Live authenticated users connected via WebSocket">
              <Users size={14} />
              <span>{presence.onlineUsers} online</span>
            </span>
          )}
          <button type="button" className="btn btn-secondary" onClick={() => loadData()} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin-icon' : ''} /> Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setModalState({})}>
            <Plus size={16} /> Create Notice
          </button>
        </div>
      </div>

      {/* Admin Dashboard Workspace Tabs */}
      <div className="admin-tab-bar" role="tablist" aria-label="Admin workspace sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'manage'}
          className={`admin-tab-btn ${activeTab === 'manage' ? 'active' : ''}`}
          onClick={() => setActiveTab('manage')}
        >
          <FileText size={15} /> Notice Management
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'analytics'}
          className={`admin-tab-btn ${activeTab === 'analytics' ? 'active' : ''}`}
          onClick={() => setActiveTab('analytics')}
        >
          <BarChart3 size={15} /> Advanced MongoDB Analytics
        </button>
      </div>

      {activeTab === 'analytics' ? (
        <AdvancedAnalyticsSection />
      ) : (
        <>
      {!initialLoaded && loading ? (
        <StatsSkeleton count={6} />
      ) : (
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))' }}>
          {statItems.map(({ key, label, value, icon: Icon, tone, clickable = true }) => {
            const isSelected = clickable && key !== '' && lifecycle === key;
            return (
              <button
                key={label}
                type="button"
                className={`stat-card stat-card-btn ${isSelected ? 'selected' : ''}`}
                onClick={() => clickable && setLifecycle((prev) => (prev === key ? '' : key))}
                style={{ cursor: clickable ? 'pointer' : 'default' }}
              >
                <div style={{ textAlign: 'left' }}>
                  <span>{label}</span>
                  <strong>{value ?? 0}</strong>
                </div>
                <div className={`stat-icon tone-${tone}`}>
                  <Icon size={19} />
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="card toolbar-card">
        <div className="toolbar-row">
          <div className="filter-bar" style={{ flex: 1 }}>
            <div className="search-input-wrap" style={{ flex: '1 1 240px' }}>
              <Search size={15} className="search-icon" />
              <input
                className="form-input"
                placeholder="Search title, description, or department…"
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
            <select className="form-select" value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Filter by department">
              <option value="">All Departments</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select className="form-select" value={lifecycle} onChange={(e) => setLifecycle(e.target.value)} aria-label="Filter by status">
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Draft">Draft</option>
              <option value="Expired">Expired</option>
            </select>
            {hasFilters && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
                <X size={14} /> Reset
              </button>
            )}
          </div>

          <div className="segmented-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={`seg-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
            >
              <List size={14} /> Table
            </button>
            <button
              type="button"
              className={`seg-btn ${viewMode === 'cards' ? 'active' : ''}`}
              onClick={() => setViewMode('cards')}
            >
              <LayoutGrid size={14} /> Cards
            </button>
          </div>
        </div>
      </div>

      {error && (
        <AlertBanner variant="danger" title="Could not load notices">
          <div className="row-between" style={{ gap: '0.75rem' }}>
            <span>{error}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadData()}>
              Retry
            </button>
          </div>
        </AlertBanner>
      )}

      {loading ? (
        viewMode === 'table' ? <TableSkeleton rows={5} /> : <CardsSkeleton count={6} />
      ) : notices.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><FileText size={26} /></div>
          <strong>{hasFilters ? 'No notices match your filters' : 'No notices published yet'}</strong>
          <span className="text-sm">
            {hasFilters
              ? 'Try removing one or more filters to view all notices.'
              : 'Create your first campus announcement to broadcast it to students.'}
          </span>
          <div className="row mt-1">
            {hasFilters && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
                Clear Filters
              </button>
            )}
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setModalState({})}>
              <Plus size={14} /> Create Notice
            </button>
          </div>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid-3">
          {notices.map((notice) => (
            <NoticeCard
              key={notice._id}
              notice={notice}
              showLifecycle
              showExpiry
              onEdit={(n) => setModalState({ notice: n })}
              onDelete={(n) => setDeleteTarget(n)}
            />
          ))}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Notice</th>
                <th>Category</th>
                <th>Department</th>
                <th>Schedule</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {notices.map((notice) => {
                const catTone = String(notice.category || 'general').toLowerCase();
                return (
                  <tr key={notice._id}>
                    <td className="table-notice-cell">
                      <div className="table-title-row">
                        {notice.pinned && (
                          <span className="pin-dot" title="Pinned notice">
                            <Pin size={12} />
                          </span>
                        )}
                        <Link to={`/notices/${notice._id}`} className="table-notice-title">
                          {notice.title}
                        </Link>
                        {notice.priority !== 'Normal' && <StatusBadge value={notice.priority} />}
                      </div>
                      <span className="table-notice-desc">{notice.description}</span>
                    </td>
                    <td>
                      <span className={`cat-pill cat-${catTone}`}>{notice.category}</span>
                    </td>
                    <td>
                      <span className="tag">{notice.department}</span>
                    </td>
                    <td className="table-date-cell">
                      <div>{formatDisplayDate(notice.publishAt)}</div>
                      <div className="text-xs text-muted">to {formatDisplayDate(notice.expiresAt)}</div>
                    </td>
                    <td>
                      <StatusBadge value={getLifecycleState(notice)} />
                    </td>
                    <td>
                      <div className="row" style={{ gap: '0.35rem', justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                        <button
                          type="button"
                          className="icon-btn icon-btn-sm"
                          onClick={() => setModalState({ notice })}
                          title="Edit notice"
                          aria-label="Edit notice"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-sm icon-btn-danger"
                          onClick={() => setDeleteTarget(notice)}
                          title="Delete notice"
                          aria-label="Delete notice"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
        </>
      )}

      {modalState && (
        <NoticeFormModal
          notice={modalState.notice}
          onClose={() => setModalState(null)}
          onSave={handleSave}
        />
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Notice?"
        message={`Permanently delete "${deleteTarget?.title}"? Students will stop seeing it immediately.`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        busy={deleting}
      />
    </div>
  );
}
