import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BellRing,
  BookOpen,
  Building2,
  Database,
  GraduationCap,
  Lock,
  PartyPopper,
  Radio,
  Shield,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { noticeService } from '../services/noticeService.js';
import { useAuth } from '../context/AuthContext.jsx';
import NoticeCard from '../components/NoticeCard.jsx';
import { CardsSkeleton } from '../components/SkeletonLoader.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

const HIGHLIGHTS = [
  { icon: BookOpen, tone: 'academic', title: 'Academic Circulars', text: 'Timetables, assignment deadlines, and syllabus updates organized in one structured feed.' },
  { icon: GraduationCap, tone: 'examination', title: 'Examination Alerts', text: 'Mid-semester & final schedules, seating plans, and urgent hall ticket notifications.' },
  { icon: PartyPopper, tone: 'events', title: 'Events & Workshops', text: 'Hackathons, symposiums, clubs, guest lectures, and cultural announcements.' },
  { icon: Building2, tone: 'department', title: 'Department Targeting', text: 'Every student receives curated circulars for their department plus campus-wide notices.' },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: Shield,
    title: 'Draft, Schedule & Publish',
    text: 'Administrators compose circulars with priority levels, department targets, pinning, and automatic publish/expiry windows.',
  },
  {
    step: '02',
    icon: Radio,
    title: 'Instant Department Broadcast',
    text: 'Authenticated Socket.IO rooms push live alerts, unread badges, and toast notifications straight to the right students.',
  },
  {
    step: '03',
    icon: BarChart3,
    title: 'Explore & Analyze Live Data',
    text: 'MongoDB Atlas aggregation pipelines power real-time search, multi-facet filtering, pagination, and department analytics.',
  },
];

const TECH_STACK = [
  { name: 'MongoDB Atlas', color: '#10b981' },
  { name: 'Express.js v4', color: '#64748b' },
  { name: 'React 18 + Vite', color: '#3b82f6' },
  { name: 'Node.js', color: '#22c55e' },
  { name: 'JWT + Bcrypt', color: '#f59e0b' },
  { name: 'Socket.IO', color: '#8b5cf6' },
];

const DEPARTMENTS_LIST = ['CSE', 'IT', 'AI&DS', 'ECE', 'EEE', 'MECH', 'CIVIL', 'MBA'];

export default function HomePage() {
  useDocumentTitle('Campus Home');
  const { isAuthenticated, user } = useAuth();
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    noticeService
      .getPublic(6)
      .then((res) => setNotices(res.data || []))
      .catch(() => setError('Unable to load campus announcements right now. Ensure the backend API is running.'))
      .finally(() => setLoading(false));
  }, []);

  const dashboardPath = user?.role === 'admin' ? '/admin' : '/student';

  return (
    <>
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-glow-2" aria-hidden="true" />
        <div className="container hero-grid">
          <div>
            <div className="hero-subbrand">
              <span className="institution-tag">
                <GraduationCap size={13} /> Hindustan Institute of Technology
              </span>
              <span className="hero-eyebrow" style={{ marginBottom: 0 }}>
                <Sparkles size={12} /> Official Campus Portal
              </span>
            </div>
            <h1>Digital Notice Board System</h1>
            <p className="hero-lead">
              A unified, real-time campus communication platform delivering academic announcements, examination alerts,
              events, and targeted department-wise notices — powered by MongoDB Atlas, JWT security, and Socket.IO live sync.
            </p>
            <div className="hero-actions">
              {isAuthenticated ? (
                <>
                  <Link to={dashboardPath} className="btn btn-white btn-lg">
                    Open {user?.role === 'admin' ? 'Admin Dashboard' : 'Student Notice Board'}
                    <ArrowRight size={18} />
                  </Link>
                  <Link to="/explorer" className="btn btn-outline-light btn-lg">
                    <Database size={17} /> Notice Explorer
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-white btn-lg">
                    <Lock size={17} /> Sign In to Portal
                  </Link>
                  <Link to="/register" className="btn btn-outline-light btn-lg">
                    <UserPlus size={17} /> Student Registration
                  </Link>
                </>
              )}
            </div>

            <div className="hero-stats">
              <div className="hero-stat">
                <strong>{loading ? '—' : notices.length}</strong>
                <span>Public Active</span>
              </div>
              <div className="hero-stat">
                <strong>{DEPARTMENTS_LIST.length}</strong>
                <span>Departments</span>
              </div>
              <div className="hero-stat">
                <strong>Real-Time</strong>
                <span>Socket.IO Sync</span>
              </div>
            </div>
          </div>

          <div className="hero-panel">
            <div className="hero-panel-header">
              <div className="window-dots" aria-hidden="true">
                <span /><span /><span />
              </div>
              <span>dnbs-platform-capabilities</span>
            </div>
            <div className="hero-stack-list">
              <div className="hero-stack-item">
                <div className="stack-letter r"><Shield size={18} /></div>
                <div style={{ flex: 1 }}>
                  <strong>Role-Based Portals</strong>
                  <span>Dedicated Admin management &amp; Student department feeds</span>
                </div>
              </div>
              <div className="hero-stack-item">
                <div className="stack-letter m"><Radio size={18} /></div>
                <div style={{ flex: 1 }}>
                  <strong>Instant WebSocket Alerts</strong>
                  <span>Live toast notifications, unread badge &amp; zero-refresh sync</span>
                </div>
              </div>
              <div className="hero-stack-item">
                <div className="stack-letter e"><BarChart3 size={18} /></div>
                <div style={{ flex: 1 }}>
                  <strong>MongoDB Aggregation Analytics</strong>
                  <span>Department, priority, category stats, trends &amp; pagination</span>
                </div>
              </div>
              <div className="hero-stack-item">
                <div className="stack-letter n"><ShieldCheck size={18} /></div>
                <div style={{ flex: 1 }}>
                  <strong>JWT &amp; Cloud-Ready Security</strong>
                  <span>Protected REST APIs, strict CORS &amp; Render/Vercel ready</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="dept-strip">
        <div className="container dept-strip-inner">
          <span className="dept-strip-label">Supported Departments</span>
          <div className="dept-strip-list">
            {DEPARTMENTS_LIST.map((dept) => (
              <Link
                key={dept}
                to={isAuthenticated ? '/explorer' : '/login'}
                className="dept-pill"
                title={`View notices for ${dept}`}
              >
                {dept}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Campus Categories</span>
              <h2>Everything Important, Organized Clearly</h2>
              <p>Notices feature scheduled publishing, automatic expiry tracking, priority highlights, and instant delivery.</p>
            </div>
          </div>
          <div className="grid-4">
            {HIGHLIGHTS.map(({ icon: Icon, tone, title, text }) => (
              <div key={title} className="card feature-card">
                <div className={`feature-icon cat-${tone}`}><Icon size={20} /></div>
                <h3>{title}</h3>
                <p className="text-sm">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">How DNBS Works</span>
              <h2>Built for Speed, Clarity &amp; Real-Time Reach</h2>
              <p>From creation to department delivery and MongoDB analytics in one seamless campus workflow.</p>
            </div>
            <Link to="/system" className="btn btn-secondary btn-sm">
              <Activity size={14} /> Explore REST API &amp; Status
            </Link>
          </div>
          <div className="workflow-grid">
            {WORKFLOW_STEPS.map(({ step, icon: Icon, title, text }) => (
              <div key={step} className="card workflow-card">
                <div className="row-between">
                  <span className="workflow-step-badge">{step}</span>
                  <Icon size={20} style={{ color: 'var(--brand)' }} />
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>

          <div className="mt-2" style={{ paddingTop: '1.6rem' }}>
            <div className="tech-ribbon">
              {TECH_STACK.map((t) => (
                <span key={t.name} className="tech-chip">
                  <span className="tech-chip-dot" style={{ background: t.color }} />
                  {t.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Live MongoDB Atlas Feed</span>
              <h2>Latest Public Announcements</h2>
              <p>Showing currently active campus-wide circulars directly from the database. Sign in for department-specific notices.</p>
            </div>
            <Link to={isAuthenticated ? dashboardPath : '/login'} className="btn btn-secondary">
              {isAuthenticated ? 'Go to Dashboard' : 'Sign In for Full Feed'} <ArrowRight size={15} />
            </Link>
          </div>

          {error && <AlertBanner variant="warning">{error}</AlertBanner>}

          {loading ? (
            <CardsSkeleton count={3} />
          ) : notices.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><BellRing size={26} /></div>
              <strong>No active public notices right now</strong>
              <span className="text-sm">
                Sign in as an Administrator to publish notices, or register as a student to check department updates.
              </span>
            </div>
          ) : (
            <div className="grid-3">
              {notices.map((notice) => (
                <NoticeCard key={notice._id} notice={notice} showAuthor />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="home-cta-card">
            <div>
              <span className="institution-tag">
                <GraduationCap size={13} /> Hindustan Institute of Technology
              </span>
              <h2>Never miss an important campus update again.</h2>
              <p>
                Access department-specific exam schedules, project reviews, event registrations, and instant Socket.IO alerts from desktop or mobile.
              </p>
            </div>
            <div className="row" style={{ gap: '0.6rem' }}>
              <Link to={isAuthenticated ? dashboardPath : '/register'} className="btn btn-white btn-lg">
                {isAuthenticated ? 'Open My Portal' : 'Get Started Free'} <ArrowRight size={16} />
              </Link>
              <Link to="/system" className="btn btn-outline-light btn-lg">
                <Activity size={16} /> System Status
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
