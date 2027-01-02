import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cloud,
  Copy,
  Database,
  Globe,
  RefreshCw,
  Server,
  ShieldCheck,
  Terminal,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import api, { API_BASE_URL } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import AlertBanner from '../components/AlertBanner.jsx';

const PUBLIC_ENDPOINTS = [
  { key: 'health', method: 'GET', path: '/health', label: 'Backend Health & Runtime', exp: 'EXP 1 / 10' },
  { key: 'ready', method: 'GET', path: '/health/ready', label: 'Database Readiness Probe', exp: 'EXP 10' },
  { key: 'meta', method: 'GET', path: '/notices/meta', label: 'Categories & Departments Metadata', exp: 'EXP 2' },
  { key: 'public', method: 'GET', path: '/notices/public?limit=4', label: 'Public Active Campus Notices', exp: 'EXP 2 / 6' },
];

const DEPLOY_CHECKLIST = [
  { label: 'Render Blueprint (render.yaml)', detail: 'Root dir, npm ci, npm start, /api/health probe' },
  { label: 'Vercel SPA Routing (vercel.json)', detail: 'Rewrites client routes to /index.html + security headers' },
  { label: 'Environment Templates', detail: '.env.production.example files without real secrets' },
  { label: 'Strict Production Env Validation', detail: 'Rejects missing or placeholder JWT_SECRET & MONGODB_URI' },
  { label: 'Shared CORS Allowlist', detail: 'Exact origin check for Express REST & Socket.IO' },
  { label: 'Zero Localhost Production Lock-in', detail: 'VITE_API_URL & VITE_SOCKET_URL resolved dynamically' },
];

export default function SystemStatusPage() {
  useDocumentTitle('API Explorer & System Status');
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState('');
  const [checking, setChecking] = useState(true);

  const [selectedEp, setSelectedEp] = useState(PUBLIC_ENDPOINTS[0]);
  const [epResult, setEpResult] = useState({ status: null, latencyMs: null, body: null, error: '' });
  const [epLoading, setEpLoading] = useState(false);

  const fetchHealth = useCallback(async () => {
    setChecking(true);
    setHealthError('');
    try {
      const res = await api.get('/health');
      setHealth(res.data);
    } catch (err) {
      setHealth(null);
      setHealthError(
        err?.response?.data?.message ||
          'Backend API is currently unreachable. Start the Express server to inspect live health metrics.'
      );
    } finally {
      setChecking(false);
    }
  }, []);

  const runEndpoint = useCallback(async (ep) => {
    setSelectedEp(ep);
    setEpLoading(true);
    setEpResult({ status: null, latencyMs: null, body: null, error: '' });
    const started = performance.now();
    try {
      const res = await api.get(ep.path, { validateStatus: () => true });
      const latencyMs = Math.round(performance.now() - started);
      setEpResult({
        status: res.status,
        latencyMs,
        body: res.data,
        error: '',
      });
    } catch (err) {
      const latencyMs = Math.round(performance.now() - started);
      setEpResult({
        status: 0,
        latencyMs,
        body: null,
        error: err.message || 'Network error calling backend endpoint.',
      });
    } finally {
      setEpLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHealth();
    runEndpoint(PUBLIC_ENDPOINTS[0]);
  }, [fetchHealth, runEndpoint]);

  const copyJson = () => {
    if (!epResult.body) return;
    navigator.clipboard?.writeText(JSON.stringify(epResult.body, null, 2));
    toast.success('JSON response copied to clipboard.');
  };

  const dbConnected = Boolean(health?.database?.connected);
  const envLabel = health?.environment || (import.meta.env.PROD ? 'production' : 'development');
  const isProdMode = envLabel === 'production';

  return (
    <div className={isAuthenticated ? 'page-container stack' : 'container section stack'} style={!isAuthenticated ? { paddingTop: '2.2rem', paddingBottom: '3.2rem' } : undefined}>
      <div className="portal-hero-banner row-between" style={{ gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <span className="section-eyebrow">EXP 2 REST APIs · EXP 10 Cloud Deployment Readiness</span>
          <h1>System Status &amp; Live API Explorer</h1>
          <p>
            Inspect live Express backend health, MongoDB Atlas connectivity, Socket.IO gateway metrics,
            and real REST API JSON responses — with zero mocked or fabricated deployment statuses.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            fetchHealth();
            runEndpoint(selectedEp);
          }}
          disabled={checking || epLoading}
        >
          <RefreshCw size={15} className={checking || epLoading ? 'spin-icon' : ''} /> Re-Check Live Status
        </button>
      </div>

      {healthError && (
        <AlertBanner variant="warning" title="Backend API Unreachable">
          {healthError}
        </AlertBanner>
      )}

      {/* Live Metrics Cards */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
        <div className="stat-card">
          <div>
            <span>Backend API</span>
            <strong style={{ fontSize: '1.22rem', color: health ? 'var(--success)' : 'var(--danger)' }}>
              {checking ? 'Checking…' : health ? 'Online' : 'Offline'}
            </strong>
            <small className="text-xs text-muted mono" style={{ display: 'block', marginTop: 2 }}>
              {health ? `uptime ${health.uptimeSeconds}s` : 'no response'}
            </small>
          </div>
          <div className={`stat-icon ${health ? 'tone-success' : 'tone-danger'}`}>
            <Server size={19} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <span>MongoDB Atlas</span>
            <strong style={{ fontSize: '1.22rem', color: dbConnected ? 'var(--success)' : 'var(--warning)' }}>
              {checking ? 'Checking…' : dbConnected ? 'Connected' : health ? 'Disconnected' : 'Unknown'}
            </strong>
            <small className="text-xs text-muted mono" style={{ display: 'block', marginTop: 2 }}>
              {health?.database?.databaseName || health?.database?.status || '—'}
            </small>
          </div>
          <div className={`stat-icon ${dbConnected ? 'tone-success' : 'tone-warning'}`}>
            <Database size={19} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <span>Socket.IO Gateway</span>
            <strong style={{ fontSize: '1.22rem' }}>
              {health?.realtime?.initialized ? `${health.realtime.onlineUsers} online` : '—'}
            </strong>
            <small className="text-xs text-muted mono" style={{ display: 'block', marginTop: 2 }}>
              {health?.realtime?.connections ?? 0} active socket(s)
            </small>
          </div>
          <div className="stat-icon tone-info">
            <Activity size={19} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <span>Runtime Mode</span>
            <strong style={{ fontSize: '1.22rem', textTransform: 'capitalize' }}>
              {envLabel}
            </strong>
            <small className="text-xs text-muted mono" style={{ display: 'block', marginTop: 2 }}>
              {health?.runtime ? `${health.runtime.nodeVersion} · ${health.runtime.memoryRssMb || '—'} MB` : 'awaiting API'}
            </small>
          </div>
          <div className="stat-icon tone-brand">
            <Cloud size={19} />
          </div>
        </div>
      </div>

      {/* EXP 2 Interactive Live REST API Explorer */}
      <div className="card stack" style={{ padding: '1.35rem' }}>
        <div className="row-between" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
          <div>
            <div className="row" style={{ gap: '0.45rem' }}>
              <Terminal size={17} style={{ color: 'var(--brand)' }} />
              <h2 style={{ fontSize: '1.1rem', margin: 0 }}>Live REST API Explorer</h2>
              <span className="chip-xs mono chip-brand">EXP 2</span>
            </div>
            <p className="text-xs text-muted" style={{ marginTop: 3 }}>
              Base URL: <code className="mono">{API_BASE_URL}</code> — click any safe public endpoint to inspect its live JSON response.
            </p>
          </div>
          {epResult.status !== null && (
            <div className="row" style={{ gap: '0.45rem' }}>
              <span className={`chip-xs mono ${epResult.status >= 200 && epResult.status < 300 ? 'chip-teal' : 'chip-danger'}`}>
                HTTP {epResult.status || 'ERR'}
              </span>
              {epResult.latencyMs !== null && (
                <span className="chip-xs mono">{epResult.latencyMs} ms</span>
              )}
              {epResult.body && (
                <button type="button" className="copy-mini-btn" onClick={copyJson}>
                  <Copy size={12} /> Copy JSON
                </button>
              )}
            </div>
          )}
        </div>

        <div className="analytics-grid-2-wide">
          <div className="endpoint-list">
            {PUBLIC_ENDPOINTS.map((ep) => (
              <button
                key={ep.key}
                type="button"
                className={`endpoint-btn ${selectedEp.key === ep.key ? 'active' : ''}`}
                onClick={() => runEndpoint(ep)}
              >
                <span className="method-badge">{ep.method}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="mono text-sm" style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    /api{ep.path}
                  </div>
                  <div className="text-xs text-muted">{ep.label}</div>
                </div>
                <span className="chip-xs">{ep.exp}</span>
              </button>
            ))}
          </div>

          <pre className="json-viewer">
            {epLoading
              ? 'Sending live request…'
              : epResult.error
                ? `// Request failed\n${epResult.error}`
                : epResult.body
                  ? JSON.stringify(epResult.body, null, 2)
                  : '// Select an endpoint on the left to inspect its response.'}
          </pre>
        </div>
      </div>

      {/* EXP 10 Cloud Deployment Readiness Matrix */}
      <div className="card stack" style={{ padding: '1.35rem' }}>
        <div className="row-between" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
          <div>
            <div className="row" style={{ gap: '0.45rem' }}>
              <Globe size={17} style={{ color: 'var(--accent)' }} />
              <h2 style={{ fontSize: '1.1rem', margin: 0 }}>Cloud Deployment Readiness</h2>
              <span className="chip-xs mono chip-teal">EXP 10</span>
            </div>
            <p className="text-xs text-muted" style={{ marginTop: 3 }}>
              Target stack: <strong>Render</strong> (Backend + Socket.IO) · <strong>Vercel</strong> (React/Vite SPA) · <strong>MongoDB Atlas</strong> (Database).
            </p>
          </div>
          <span className={`chip-xs ${isProdMode ? 'chip-teal' : 'chip-brand'}`}>
            {isProdMode ? 'Running in Production Mode' : 'Local Preview · Config Ready to Deploy'}
          </span>
        </div>

        <div className="readiness-grid">
          {DEPLOY_CHECKLIST.map((item) => (
            <div key={item.label} className="readiness-item">
              <CheckCircle2 size={17} style={{ color: 'var(--success)', flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>{item.label}</strong>
                <span>{item.detail}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="row-between" style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border)', flexWrap: 'wrap', gap: '0.65rem' }}>
          <div className="row text-xs text-muted" style={{ gap: '0.45rem' }}>
            {dbConnected ? (
              <ShieldCheck size={14} style={{ color: 'var(--success)' }} />
            ) : health ? (
              <AlertTriangle size={14} style={{ color: 'var(--warning)' }} />
            ) : (
              <XCircle size={14} style={{ color: 'var(--danger)' }} />
            )}
            <span>
              Honest status check: No secrets are exposed here, and this page never fabricates a cloud-deployed status.
              See <code className="mono">Digital-Notice-Board-System/DEPLOYMENT.md</code> for step-by-step Render &amp; Vercel hosting.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
