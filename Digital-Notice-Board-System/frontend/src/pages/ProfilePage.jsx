import { useState } from 'react';
import { Building2, Mail, Radio, Save, Shield, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { extractApiError } from '../services/api.js';
import { DEPARTMENTS, STUDENT_DEPARTMENTS } from '../utils/constants.js';
import StatusBadge from '../components/StatusBadge.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import LiveStatusPill from '../components/LiveStatusPill.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function ProfilePage() {
  useDocumentTitle('Profile & Settings');
  const { user, updateProfile } = useAuth();
  const { socketMeta } = useSocket();
  const toast = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    department: user?.department || 'CSE',
    registerNumber: user?.registerNumber || '',
    bio: user?.bio || '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const deptOptions = user?.role === 'admin' ? DEPARTMENTS : STUDENT_DEPARTMENTS;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    setBusy(true);
    try {
      await updateProfile({
        name: form.name.trim(),
        department: form.department,
        registerNumber: form.registerNumber.trim().toUpperCase(),
        bio: form.bio.trim(),
      });
      toast.success('Profile updated. Your notice board feed and WebSocket rooms are synced.');
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  const initials = (user?.name || 'U')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="page-container stack">
      <div className="portal-hero-banner page-header-row">
        <div>
          <span className="section-eyebrow">Hindustan Institute of Technology · Account Settings</span>
          <h1>Profile &amp; Department</h1>
          <p>Update your personal details and department to keep your notice feed and live notifications accurate.</p>
        </div>
      </div>

      <div className="profile-grid">
        <aside className="card stack">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '0.6rem' }}>
            <div className="profile-avatar-lg">{initials}</div>
            <div>
              <h2 style={{ fontSize: '1.25rem' }}>{user?.name}</h2>
              <p className="text-sm text-muted">{user?.email}</p>
            </div>
            <div className="row" style={{ gap: '0.4rem', justifyContent: 'center' }}>
              <StatusBadge value={user?.role === 'admin' ? 'Admin' : 'Student'} />
              <span className="tag">{user?.department}</span>
            </div>
          </div>

          <div className="profile-meta-list">
            <div className="profile-meta-item">
              <Mail size={15} />
              <span>{user?.email}</span>
            </div>
            <div className="profile-meta-item">
              <Building2 size={15} />
              <span>Department: <strong>{user?.department}</strong></span>
            </div>
            <div className="profile-meta-item">
              {user?.role === 'admin' ? <Shield size={15} /> : <User size={15} />}
              <span>Role: <strong>{user?.role === 'admin' ? 'Administrator' : 'Student'}</strong></span>
            </div>
            <div className="profile-meta-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.4rem' }}>
              <div className="row" style={{ gap: '0.4rem' }}>
                <Radio size={15} />
                <span>Real-Time Channel:</span>
              </div>
              <LiveStatusPill />
              {socketMeta?.rooms && (
                <div className="row" style={{ gap: '0.3rem', flexWrap: 'wrap' }}>
                  {socketMeta.rooms.map((r) => (
                    <span key={r} className="chip-xs mono">{r}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>

        <div className="card stack" style={{ padding: '1.75rem' }}>
          <h2 style={{ fontSize: '1.15rem' }}>Edit Personal Information</h2>

          {error && <AlertBanner variant="danger">{error}</AlertBanner>}

          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-field">
              <label className="form-label" htmlFor="prof-name">Full Name</label>
              <input
                id="prof-name"
                className="form-input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="prof-dept">Department</label>
              <select
                id="prof-dept"
                className="form-select"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              >
                {deptOptions.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            {user?.role === 'student' && (
              <div className="form-field full">
                <label className="form-label" htmlFor="prof-reg">Register Number</label>
                <input
                  id="prof-reg"
                  className="form-input"
                  value={form.registerNumber}
                  onChange={(e) => setForm({ ...form, registerNumber: e.target.value })}
                  placeholder="e.g., 24CSE104"
                />
              </div>
            )}

            <div className="form-field full">
              <label className="form-label" htmlFor="prof-bio">Bio / Academic Note</label>
              <textarea
                id="prof-bio"
                className="form-textarea"
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Optional short note about your year, section, or role…"
              />
            </div>

            <div className="form-field full">
              <div className="row" style={{ justifyContent: 'flex-end', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  <Save size={15} /> {busy ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
