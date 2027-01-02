import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, CalendarDays, Clock, Pin, Printer, User } from 'lucide-react';
import { noticeService } from '../services/noticeService.js';
import { extractApiError } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { formatDisplayDateTime, getLifecycleState } from '../utils/constants.js';
import StatusBadge from '../components/StatusBadge.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function NoticeDetailPage() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const { subscribe } = useSocket();

  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [liveBanner, setLiveBanner] = useState('');

  useDocumentTitle(notice?.title || 'Notice Details');

  useEffect(() => {
    setLoading(true);
    setError('');
    setLiveBanner('');
    if (!isAuthenticated) {
      noticeService
        .getPublic(12)
        .then((res) => {
          const found = (res.data || []).find((n) => n._id === id);
          if (found) setNotice(found);
          else setError('Sign in to view this notice.');
        })
        .catch(() => setError('Unable to load notice details.'))
        .finally(() => setLoading(false));
      return;
    }

    noticeService
      .getById(id)
      .then((res) => setNotice(res.data))
      .catch((err) => setError(extractApiError(err).message))
      .finally(() => setLoading(false));
  }, [id, isAuthenticated]);

  // Reflect live updates or removal if admin edits/deletes this notice while viewing
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    return subscribe((eventName, payload) => {
      if (String(payload?.noticeId) !== String(id)) return;
      if (eventName === 'notice:updated' && payload.notice) {
        setNotice(payload.notice);
        setLiveBanner('This notice was just updated by the administrator.');
      } else if (eventName === 'notice:deleted') {
        setLiveBanner('This notice has been removed or unpublished.');
        if (user?.role !== 'admin') {
          setNotice(null);
          setError('This notice is no longer available.');
        }
      }
    });
  }, [subscribe, id, isAuthenticated, user?.role]);

  const backPath = !isAuthenticated ? '/' : user?.role === 'admin' ? '/admin' : '/student';
  const catTone = String(notice?.category || 'general').toLowerCase();

  return (
    <div className="page-container" style={{ maxWidth: 900, marginInline: 'auto' }}>
      <div className="row-between mb-2 no-print">
        <Link to={backPath} className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} /> Back to Notice Board
        </Link>
        {notice && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>
            <Printer size={15} /> Print Notice
          </button>
        )}
      </div>

      {liveBanner && (
        <div className="mb-2 no-print">
          <AlertBanner variant="info" title="Live Update">{liveBanner}</AlertBanner>
        </div>
      )}

      {loading ? (
        <div className="card">
          <LoadingSpinner label="Loading announcement from MongoDB…" />
        </div>
      ) : error ? (
        <div className="stack">
          <AlertBanner variant="danger" title="Unable to Open Notice">{error}</AlertBanner>
          {!isAuthenticated && (
            <Link to="/login" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
              Sign In to Continue
            </Link>
          )}
        </div>
      ) : notice ? (
        <article className={`card notice-detail-card tone-${catTone}`}>
          <div className="notice-detail-bar" aria-hidden="true" />
          <div className="notice-detail-inner stack">
            <div className="print-letterhead">
              <h2>HINDUSTAN INSTITUTE OF TECHNOLOGY</h2>
              <p>Digital Notice Board System (DNBS) · Official Campus Circular</p>
            </div>
            <div className="row" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className={`cat-pill cat-${catTone}`}>{notice.category}</span>
              <span className="tag">
                <Building2 size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
                {notice.department}
              </span>
              <StatusBadge value={notice.priority} />
              {user?.role === 'admin' && <StatusBadge value={getLifecycleState(notice)} />}
              {notice.pinned && (
                <span className="pin-pill"><Pin size={11} /> Pinned</span>
              )}
            </div>

            <h1 className="notice-detail-title">{notice.title}</h1>

            <div className="detail-meta-grid">
              <div className="detail-meta-item">
                <User size={15} />
                <div>
                  <span>Published By</span>
                  <strong>{notice.createdBy?.name || 'Campus Administration'}</strong>
                </div>
              </div>
              <div className="detail-meta-item">
                <CalendarDays size={15} />
                <div>
                  <span>Published Date</span>
                  <strong>{formatDisplayDateTime(notice.publishAt)}</strong>
                </div>
              </div>
              <div className="detail-meta-item">
                <Clock size={15} />
                <div>
                  <span>Valid Until</span>
                  <strong>{formatDisplayDateTime(notice.expiresAt)}</strong>
                </div>
              </div>
            </div>

            <div className="notice-detail-body">{notice.description}</div>

            <div className="notice-detail-footer">
              <span className="text-xs text-muted mono">Notice ID: {notice._id}</span>
              <span className="text-xs text-muted">
                Last updated: {formatDisplayDateTime(notice.updatedAt || notice.createdAt)}
              </span>
            </div>
          </div>
        </article>
      ) : null}
    </div>
  );
}
