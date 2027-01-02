import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { BellRing, Building2, Eye, EyeOff, GraduationCap, KeyRound, Radio, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { extractApiError } from '../services/api.js';
import { isValidEmail } from '../utils/validators.js';
import AlertBanner from '../components/AlertBanner.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function LoginPage() {
  useDocumentTitle('Sign In');
  const { isAuthenticated, user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  if (isAuthenticated) {
    return <Navigate to={user?.role === 'admin' ? '/admin' : '/student'} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const errs = {};
    if (!isValidEmail(email)) errs.email = 'Enter a valid email address.';
    if (!password) errs.password = 'Enter your password.';
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    try {
      const res = await login({ email: email.trim().toLowerCase(), password });
      toast.success(`Welcome back, ${res.user.name}!`);
      const target =
        location.state?.from && location.state.from !== '/login'
          ? location.state.from
          : res.user.role === 'admin'
            ? '/admin'
            : '/student';
      navigate(target, { replace: true });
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
              <span style={{ color: '#93c5fd' }}>Digital Notice Board</span>
            </div>
          </div>

          <span className="auth-crest">
            <GraduationCap size={13} /> Hindustan Institute of Technology
          </span>

          <div style={{ marginTop: '1.5rem' }}>
            <h2>Stay ahead of every campus circular.</h2>
            <p style={{ color: '#cbd5e1', marginTop: '0.75rem', fontSize: '0.94rem' }}>
              Sign in with your college Administrator or Student credentials to access real-time department notices, exam updates, and MongoDB-powered search.
            </p>
          </div>

          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <div className="auth-feature-icon"><Radio size={17} /></div>
              <div>
                <strong>Instant WebSocket Delivery</strong>
                <span>Get notified the moment an admin posts or edits a notice.</span>
              </div>
            </div>
            <div className="auth-feature-item">
              <div className="auth-feature-icon"><Building2 size={17} /></div>
              <div>
                <strong>Department-Wise Feed</strong>
                <span>Filter out clutter and focus on your department circulars.</span>
              </div>
            </div>
            <div className="auth-feature-item">
              <div className="auth-feature-icon"><ShieldCheck size={17} /></div>
              <div>
                <strong>JWT Role-Based Access</strong>
                <span>Protected Admin CRUD and read-only Student portals.</span>
              </div>
            </div>
          </div>
        </aside>

        <div className="auth-card stack">
          <div>
            <span className="section-eyebrow">Portal Access</span>
            <h1 style={{ fontSize: '1.65rem' }}>Sign In</h1>
            <p className="text-sm mt-1">
              Enter your registered email and password to continue.
            </p>
          </div>

          {error && <AlertBanner variant="danger" title="Authentication failed">{error}</AlertBanner>}

          <form onSubmit={handleSubmit} className="stack-sm" noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="login-email">Email Address <span className="req">*</span></label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                className={`form-input ${fieldErrors.email ? 'invalid' : ''}`}
                placeholder="you@college.edu"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
                }}
              />
              {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="login-pass">Password <span className="req">*</span></label>
              <div className="password-wrap">
                <input
                  id="login-pass"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={`form-input ${fieldErrors.password ? 'invalid' : ''}`}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                  }}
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
              {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
            </div>

            <button type="submit" className="btn btn-primary btn-lg mt-2" style={{ width: '100%' }} disabled={busy}>
              <KeyRound size={17} />
              {busy ? 'Signing in…' : 'Sign In to Dashboard'}
            </button>
          </form>

          <p className="text-sm text-muted" style={{ textAlign: 'center', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
            New student?{' '}
            <Link to="/register" style={{ color: 'var(--brand)', fontWeight: 600 }}>
              Create a student account
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
