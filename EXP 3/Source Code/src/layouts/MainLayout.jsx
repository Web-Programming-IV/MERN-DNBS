import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import ToastContainer from '../components/ToastContainer.jsx';
import { useApiStatus } from '../hooks/useApiStatus.js';

export default function MainLayout({ children }) {
  const apiStatus = useApiStatus(30000);

  return (
    <div className="app-shell">
      <Navbar apiStatus={apiStatus} />
      <main className="main-content">
        {children || <Outlet context={{ apiStatus }} />}
      </main>
      <Footer />
      <ToastContainer />
    </div>
  );
}
