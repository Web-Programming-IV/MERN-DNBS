import { useState } from 'react';
import { Save, Shield, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { extractApiError } from '../services/api.js';
import { DEPARTMENTS, STUDENT_DEPARTMENTS } from '../utils/constants.js';
import StatusBadge from '../components/StatusBadge.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function ProfilePage() {
  useDocumentTitle('Profile & Settings');
  const { user, updateProfile } = useAuth();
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
      toast.success('Profile updated. Your notice board feed is synced.');
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section" style={{ paddingTop: '2.5rem' }}>
      <div className="container" style={{ maxWidth: 720 }}>
        <div className="card stack" style={{ padding: '2rem' }}>
          <div className="row-between">
            <div className="row" style={{ gap: '0.85rem' }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  background: 'var(--brand-soft)',
                  color: 'var(--brand)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {user?.role === 'admin' ? <Shield size={24} /> : <User size={24} />}
              </div>
              <div>
                <h1 style={{ fontSize: '1.45rem' }}>{user?.name}</h1>
                <p className="text-sm">{user?.email}</p>
              </div>
            </div>
            <StatusBadge value={user?.role === 'admin' ? 'Admin' : 'Student'} />
          </div>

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
              <label className="form-label" htmlFor="prof-bio">Bio / Notes</label>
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
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  <Save size={15} /> {busy ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
