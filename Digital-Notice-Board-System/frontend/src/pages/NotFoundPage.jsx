import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function NotFoundPage() {
  useDocumentTitle('Page Not Found');

  return (
    <section className="section">
      <div className="container">
        <div className="empty-state" style={{ padding: '4rem 1.5rem' }}>
          <span className="exp-number">HTTP 404</span>
          <h1 style={{ fontSize: '2rem', marginTop: '0.5rem' }}>Page Not Found</h1>
          <p className="text-sm">The requested page does not exist on the Digital Notice Board System.</p>
          <Link to="/" className="btn btn-primary mt-2">
            <ArrowLeft size={16} /> Back to Home
          </Link>
        </div>
      </div>
    </section>
  );
}
