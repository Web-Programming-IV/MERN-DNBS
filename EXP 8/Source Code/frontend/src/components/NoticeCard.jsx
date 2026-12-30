import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  FileText,
  GraduationCap,
  PartyPopper,
  Pencil,
  Pin,
  Plane,
  Trash2,
  User,
} from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import { formatDisplayDate, getLifecycleState } from '../utils/constants.js';

function CategoryIcon({ category }) {
  switch (category) {
    case 'Academic':
      return <BookOpen size={14} />;
    case 'Examination':
      return <GraduationCap size={14} />;
    case 'Events':
      return <PartyPopper size={14} />;
    case 'Holidays':
      return <Plane size={14} />;
    case 'Department':
      return <Building2 size={14} />;
    default:
      return <FileText size={14} />;
  }
}

export default function NoticeCard({
  notice,
  showLifecycle = false,
  showAuthor = false,
  showExpiry = false,
  onEdit,
  onDelete,
}) {
  const lifecycle = getLifecycleState(notice);
  const catTone = String(notice.category || 'general').toLowerCase();
  const isUrgent = notice.priority === 'Urgent';

  return (
    <article
      className={`card notice-card tone-${catTone} ${isUrgent ? 'is-urgent' : ''} ${notice.pinned ? 'is-pinned' : ''}`}
    >
      <div className="notice-card-accent" aria-hidden="true" />

      <div className="notice-card-top">
        <div className="row" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
          <span className={`cat-pill cat-${catTone}`}>
            <CategoryIcon category={notice.category} />
            {notice.category}
          </span>
          {notice.pinned && (
            <span className="pin-pill" title="Pinned notice">
              <Pin size={11} /> Pinned
            </span>
          )}
        </div>
        <div className="row" style={{ gap: '0.35rem', flexWrap: 'nowrap' }}>
          {notice.priority && notice.priority !== 'Normal' && <StatusBadge value={notice.priority} />}
          {showLifecycle && <StatusBadge value={lifecycle} />}
        </div>
      </div>

      <h3 className="notice-card-title">
        <Link to={`/notices/${notice._id}`}>{notice.title}</Link>
      </h3>

      <p className="notice-card-desc">{notice.description}</p>

      <div className="notice-card-meta">
        <span className="meta-item">
          <Building2 size={13} />
          {notice.department}
        </span>
        <span className="meta-item">
          <CalendarDays size={13} />
          {formatDisplayDate(notice.publishAt)}
        </span>
        {showExpiry && (
          <span className="meta-item">
            Expires {formatDisplayDate(notice.expiresAt)}
          </span>
        )}
        {showAuthor && notice.createdBy?.name && (
          <span className="meta-item">
            <User size={13} />
            {notice.createdBy.name}
          </span>
        )}
      </div>

      <div className="notice-card-footer">
        <Link to={`/notices/${notice._id}`} className="notice-read-link">
          Read full notice <ArrowRight size={14} />
        </Link>

        {(onEdit || onDelete) && (
          <div className="row" style={{ gap: '0.3rem', flexWrap: 'nowrap' }}>
            {onEdit && (
              <button
                type="button"
                className="icon-btn icon-btn-sm"
                onClick={() => onEdit(notice)}
                title="Edit notice"
                aria-label="Edit notice"
              >
                <Pencil size={14} />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                className="icon-btn icon-btn-sm icon-btn-danger"
                onClick={() => onDelete(notice)}
                title="Delete notice"
                aria-label="Delete notice"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
