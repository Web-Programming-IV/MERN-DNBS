import { useState } from 'react';
import { X, Save } from 'lucide-react';
import {
  DEPARTMENTS,
  NOTICE_CATEGORIES,
  NOTICE_PRIORITIES,
  NOTICE_STATUSES,
  toLocalDateTimeInput,
} from '../utils/constants.js';
import AlertBanner from './AlertBanner.jsx';

function buildInitialState(notice) {
  if (notice) {
    return {
      title: notice.title || '',
      description: notice.description || '',
      category: notice.category || 'Academic',
      department: notice.department || 'All Departments',
      priority: notice.priority || 'Normal',
      status: notice.status || 'Published',
      pinned: Boolean(notice.pinned),
      publishAt: toLocalDateTimeInput(notice.publishAt),
      expiresAt: toLocalDateTimeInput(notice.expiresAt),
    };
  }
  const now = Date.now();
  return {
    title: '',
    description: '',
    category: 'Academic',
    department: 'All Departments',
    priority: 'Normal',
    status: 'Published',
    pinned: false,
    publishAt: toLocalDateTimeInput(now),
    expiresAt: toLocalDateTimeInput(now + 14 * 24 * 60 * 60 * 1000),
  };
}

export default function NoticeFormModal({ notice, onClose, onSave }) {
  const [form, setForm] = useState(() => buildInitialState(notice));
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  function validate() {
    const errs = {};
    if (form.title.trim().length < 3) errs.title = 'Title must be at least 3 characters.';
    if (form.description.trim().length < 5) errs.description = 'Description must be at least 5 characters.';
    if (!form.publishAt) errs.publishAt = 'Select a publishing date.';
    if (!form.expiresAt) errs.expiresAt = 'Select an expiry date.';
    if (form.publishAt && form.expiresAt && new Date(form.expiresAt) <= new Date(form.publishAt)) {
      errs.expiresAt = 'Expiry date must be later than the publishing date.';
    }
    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError('');
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await onSave({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        publishAt: new Date(form.publishAt).toISOString(),
        expiresAt: new Date(form.expiresAt).toISOString(),
      });
    } catch (err) {
      setApiError(err.message || 'Could not save notice.');
      if (err.errors) setErrors(err.errors);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notice-modal-title"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-card stack" style={{ width: 'min(640px, 100%)', maxHeight: '92vh', overflowY: 'auto' }}>
        <div className="row-between">
          <div>
            <span className="section-eyebrow" style={{ marginBottom: 2 }}>Notice Management</span>
            <h2 id="notice-modal-title" style={{ fontSize: '1.3rem' }}>
              {notice ? 'Edit Notice' : 'Create New Notice'}
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        {apiError && <AlertBanner variant="danger">{apiError}</AlertBanner>}

        <form onSubmit={handleSubmit} className="form-grid" noValidate>
          <div className="form-field full">
            <label className="form-label" htmlFor="notice-title">
              Notice Title <span className="req">*</span>
            </label>
            <input
              id="notice-title"
              className={`form-input ${errors.title ? 'invalid' : ''}`}
              maxLength={140}
              placeholder="e.g., Mid-Semester Examination Timetable – Spring 2026"
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
            />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="notice-desc">
              Announcement Details <span className="req">*</span>
            </label>
            <textarea
              id="notice-desc"
              className={`form-textarea ${errors.description ? 'invalid' : ''}`}
              rows={4}
              placeholder="Write the complete announcement for students and staff…"
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
            />
            {errors.description && <span className="field-error">{errors.description}</span>}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="notice-cat">Category</label>
            <select
              id="notice-cat"
              className="form-select"
              value={form.category}
              onChange={(e) => update('category', e.target.value)}
            >
              {NOTICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="notice-dept">Target Department</label>
            <select
              id="notice-dept"
              className="form-select"
              value={form.department}
              onChange={(e) => update('department', e.target.value)}
            >
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="notice-priority">Priority</label>
            <select
              id="notice-priority"
              className="form-select"
              value={form.priority}
              onChange={(e) => update('priority', e.target.value)}
            >
              {NOTICE_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="notice-status">Publishing Status</label>
            <select
              id="notice-status"
              className="form-select"
              value={form.status}
              onChange={(e) => update('status', e.target.value)}
            >
              {NOTICE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="notice-pub">Publish Date &amp; Time <span className="req">*</span></label>
            <input
              id="notice-pub"
              type="datetime-local"
              className={`form-input ${errors.publishAt ? 'invalid' : ''}`}
              value={form.publishAt}
              onChange={(e) => update('publishAt', e.target.value)}
            />
            {errors.publishAt && <span className="field-error">{errors.publishAt}</span>}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="notice-exp">Expiry Date &amp; Time <span className="req">*</span></label>
            <input
              id="notice-exp"
              type="datetime-local"
              className={`form-input ${errors.expiresAt ? 'invalid' : ''}`}
              value={form.expiresAt}
              onChange={(e) => update('expiresAt', e.target.value)}
            />
            {errors.expiresAt && <span className="field-error">{errors.expiresAt}</span>}
          </div>

          <div className="form-field full">
            <label className="row" style={{ gap: '0.55rem', cursor: 'pointer', fontSize: '0.88rem', fontWeight: 500 }}>
              <input
                type="checkbox"
                checked={form.pinned}
                onChange={(e) => update('pinned', e.target.checked)}
                style={{ width: 16, height: 16, accentColor: 'var(--brand)' }}
              />
              Pin this notice to the top of the notice board
            </label>
          </div>

          <div className="form-field full">
            <div className="row" style={{ justifyContent: 'flex-end', marginTop: '0.4rem' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                <Save size={15} />
                {busy ? 'Saving…' : notice ? 'Save Changes' : form.status === 'Draft' ? 'Save Draft' : 'Publish Notice'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
