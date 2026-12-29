import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import MobileBottomNav from './MobileBottomNav';
import ErrorBoundary from '../common/ErrorBoundary';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import { CompanySidebar } from './CompanyLayout';
import { CandidateSidebar } from './CandidateLayout';
import AdminSidebar from './AdminSidebar';

const MainLayout = () => {
  const { pathname } = useLocation();
  const { isAuthenticated, isAdmin, isCompany, isCandidate } = useAuth();
  const { sidebarCollapsed } = usePreferences();

  const showSidebar =
    isAuthenticated && pathname !== '/' && (isCandidate || isCompany || isAdmin);

  const contentOffsetClass = showSidebar
    ? isAdmin
      ? 'lg:pl-70'
      : isCandidate && sidebarCollapsed
        ? 'lg:pl-20'
        : 'lg:pl-64'
    : '';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      {showSidebar && isAdmin && <AdminSidebar />}
      {showSidebar && isCompany && <CompanySidebar />}
      {showSidebar && isCandidate && <CandidateSidebar />}
      <Navbar />
      <main
        id="main-content"
        className={`grow pt-16 ${pathname === '/' ? '' : 'pb-20 lg:pb-0'} ${contentOffsetClass} transition-[padding] duration-200`}
      >
        <ErrorBoundary>
          <div key={pathname} className="animate-fade-in">
            <Outlet />
          </div>
        </ErrorBoundary>
      </main>
      {!showSidebar && <Footer />}
      <MobileBottomNav />
    </div>
  );
};

export default MainLayout;
