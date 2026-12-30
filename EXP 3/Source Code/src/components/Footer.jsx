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
                <span style={{ color: '#94a3b8' }}>Campus Announcements &amp; Updates</span>
              </div>
            </div>
            <p>
              Centralized academic portal delivering timely examination schedules, college events,
              holidays, and department-wise notices with secure role-based access.
            </p>
          </div>

          <div>
            <h4>Quick Links</h4>
            <div className="footer-links">
              <Link to="/">Campus Home</Link>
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
          <span>&copy; {new Date().getFullYear()} Digital Notice Board System (DNBS). All rights reserved.</span>
          <span className="mono" style={{ fontSize: '0.76rem' }}>MERN Stack · JWT Secured · MongoDB Atlas</span>
        </div>
      </div>
    </footer>
  );
}
