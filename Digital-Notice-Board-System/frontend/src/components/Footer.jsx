import { Link } from 'react-router-dom';
import { BellRing } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand">
              <div className="brand-mark" aria-hidden="true">
                <BellRing size={19} />
              </div>
              <div className="brand-text">
                <strong style={{ color: '#ffffff' }}>Digital Notice Board System</strong>
                <span style={{ color: '#94a3b8' }}>Hindustan Institute of Technology</span>
              </div>
            </div>
            <p>
              Centralized academic communication portal delivering timely examination schedules, college events,
              holidays, and department-wise notices with real-time Socket.IO alerts and role-based security.
            </p>
          </div>

          <div>
            <h4>Quick Links</h4>
            <div className="footer-links">
              <Link to="/">Campus Home</Link>
              <Link to="/system">API Explorer &amp; System Status</Link>
              <Link to="/login">Admin &amp; Student Login</Link>
              <Link to="/register">Student Registration</Link>
              <Link to="/student">Student Notice Board</Link>
              <Link to="/admin">Admin Dashboard</Link>
            </div>
          </div>

          <div>
            <h4>Categories</h4>
            <div className="footer-links">
              <span>Academic Announcements</span>
              <span>Examination Updates</span>
              <span>College Events</span>
              <span>Holiday Notices</span>
            </div>
          </div>

          <div>
            <h4>Departments</h4>
            <div className="footer-links">
              <span>CSE · IT · AI&amp;DS</span>
              <span>ECE · EEE</span>
              <span>MECH · CIVIL</span>
              <span>MBA</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; {new Date().getFullYear()} Digital Notice Board System (DNBS) · Hindustan Institute of Technology.</span>
          <span className="mono" style={{ fontSize: '0.76rem' }}>MERN Stack · JWT Secured · Socket.IO · MongoDB Atlas</span>
        </div>
      </div>
    </footer>
  );
}
