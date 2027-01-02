import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { BellRing, Check, Circle, Eye, EyeOff, GraduationCap, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { extractApiError } from '../services/api.js';
import { evaluatePassword, validateRegistration } from '../utils/validators.js';
import { STUDENT_DEPARTMENTS } from '../utils/constants.js';
import AlertBanner from '../components/AlertBanner.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function RegisterPage() {
  useDocumentTitle('Student Registration');
  const { isAuthenticated, user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    department: 'CSE',
    registerNumber: '',
    password: '',
    confirmPassword: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  if (isAuthenticated) {
    return <Navigate to={user?.role === 'admin' ? '/admin' : '/student'} replace />;
  }

  const pw = evaluatePassword(form.password);
  const update = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    if (fieldErrors[k]) setFieldErrors((p) => ({ ...p, [k]: '' }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const errs = validateRegistration(form);
    if (!form.department) errs.department = 'Select your department.';
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        department: form.department,
        registerNumber: form.registerNumber.trim().toUpperCase(),
        password: form.password,
      });
      toast.success('Student account created! Welcome to Campus DNBS.');
      navigate('/student', { replace: true });
    } catch (err) {
      const parsed = extractApiError(err);
      setError(parsed.message);
      if (parsed.errors) setFieldErrors(parsed.errors);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-page">
      <div className="container auth-split-wrap">
        <aside className="auth-aside">
          <div className="brand">
            <div className="brand-mark"><BellRing size={19} /></div>
            <div className="brand-text">
              <strong style={{ color: '#fff' }}>Campus DNBS</strong>
              <span style={{ color: '#93c5fd' }}>Student Onboarding</span>
            </div>
          </div>

          <span className="auth-crest">
            <GraduationCap size={13} /> Hindustan Institute of Technology
          </span>

          <div style={{ marginTop: '1.5rem' }}>
            <h2>Create your student portal account.</h2>
            <p style={{ color: '#cbd5e1', marginTop: '0.75rem', fontSize: '0.94rem' }}>
              Register once with your department and receive instant academic circulars, exam schedules, and campus event updates in real time.
            </p>
          </div>

          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <div className="auth-feature-icon"><GraduationCap size={17} /></div>
              <div>
                <strong>Personalized Department Feed</strong>
                <span>Automatically tailored to your selected department.</span>
              </div>
            </div>
            <div className="auth-feature-item">
              <div className="auth-feature-icon"><ShieldCheck size={17} /></div>
              <div>
                <strong>Safe Student Role Assignment</strong>
                <span>Server-enforced student permissions with bcrypt password hashing.</span>
              </div>
            </div>
          </div>
        </aside>

        <div className="auth-card stack">
          <div>
            <span className="section-eyebrow">New Student</span>
            <h1 style={{ fontSize: '1.6rem' }}>Student Registration</h1>
            <p className="text-sm mt-1">
              Fill in your details below to join Campus DNBS.
            </p>
          </div>

          {error && <AlertBanner variant="danger" title="Registration failed">{error}</AlertBanner>}

          <form onSubmit={handleSubmit} className="form-grid" noValidate>
            <div className="form-field full">
              <label className="form-label" htmlFor="reg-name">Full Name <span className="req">*</span></label>
              <input
                id="reg-name"
                className={`form-input ${fieldErrors.name ? 'invalid' : ''}`}
                placeholder="e.g., Priya Sharma"
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
              />
              {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
            </div>

            <div className="form-field full">
              <label className="form-label" htmlFor="reg-email">College Email <span className="req">*</span></label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                className={`form-input ${fieldErrors.email ? 'invalid' : ''}`}
                placeholder="student@college.edu"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
              />
              {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="reg-dept">Department <span className="req">*</span></label>
              <select
                id="reg-dept"
                className={`form-select ${fieldErrors.department ? 'invalid' : ''}`}
                value={form.department}
                onChange={(e) => update('department', e.target.value)}
              >
                {STUDENT_DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              {fieldErrors.department && <span className="field-error">{fieldErrors.department}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="reg-no">Register Number</label>
              <input
                id="reg-no"
                className="form-input"
                placeholder="e.g., 24CSE104"
                value={form.registerNumber}
                onChange={(e) => update('registerNumber', e.target.value)}
              />
            </div>

            <div className="form-field full">
              <label className="form-label" htmlFor="reg-pass">Password <span className="req">*</span></label>
              <div className="password-wrap">
                <input
                  id="reg-pass"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`form-input ${fieldErrors.password ? 'invalid' : ''}`}
                  placeholder="Min 8 chars, upper, lower, and number"
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                />
                <button
                  type="button"
                  className="password-eye"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {form.password && (
                <div className="mt-1">
                  <div className="strength-bar">
                    <div className="strength-fill" style={{ width: `${pw.percent}%`, background: pw.color }} />
                  </div>
                  <div className="row-between mt-1">
                    <span className="field-hint">Strength: <strong style={{ color: pw.color }}>{pw.strengthLabel}</strong></span>
                  </div>
                  <div className="pw-checklist">
                    {pw.checks.slice(0, 4).map((c) => (
                      <span key={c.label} className={`pw-check ${c.passed ? 'ok' : ''}`}>
                        {c.passed ? <Check size={12} /> : <Circle size={10} />} {c.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
            </div>

            <div className="form-field full">
              <label className="form-label" htmlFor="reg-confirm">Confirm Password <span className="req">*</span></label>
              <input
                id="reg-confirm"
                type="password"
                autoComplete="new-password"
                className={`form-input ${fieldErrors.confirmPassword ? 'invalid' : ''}`}
                placeholder="Re-enter your password"
                value={form.confirmPassword}
                onChange={(e) => update('confirmPassword', e.target.value)}
              />
              {fieldErrors.confirmPassword && <span className="field-error">{fieldErrors.confirmPassword}</span>}
            </div>

            <div className="form-field full">
              <button type="submit" className="btn btn-primary btn-lg mt-1" style={{ width: '100%' }} disabled={busy}>
                <UserPlus size={17} />
                {busy ? 'Creating account…' : 'Create Student Account'}
              </button>
            </div>
          </form>

          <p className="text-sm text-muted" style={{ textAlign: 'center', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--brand)', fontWeight: 600 }}>
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
