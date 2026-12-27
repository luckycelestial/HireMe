import { useCallback, useState } from 'react';
import { Outlet, NavLink, Link } from 'react-router-dom';
import ErrorBoundary from '../common/ErrorBoundary';
import {
  LayoutDashboard,
  FileText,
  Heart,
  Settings,
  Briefcase,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useRegisterSidebar } from '../../hooks/useSidebar';
import { getInitials } from '../../utils/helpers';
import ModalPortal from '../common/ModalPortal';

const NAV_ITEMS = [
  { to: '/candidate/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/jobs', label: 'Find Jobs', icon: Search },
  { to: '/candidate/applications', label: 'My Applications', icon: FileText },
  { to: '/candidate/saved-jobs', label: 'Saved Jobs', icon: Heart },
  { to: '/settings/profile', label: 'Settings', icon: Settings },
];

export const CandidateSidebar = () => {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Expose the open trigger to the Navbar via shared context so the mobile
  // hamburger lives inside the header (no floating button overlapping content).
  const openSidebar = useCallback(() => setSidebarOpen(true), []);
  useRegisterSidebar(openSidebar);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center px-5">
        <Link to="/" onClick={() => setSidebarOpen(false)} className="flex items-center gap-2">
          <Briefcase className="h-6 w-6 text-primary-600" />
          <span className="text-lg font-bold text-slate-900 dark:text-white">JobBoard</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav aria-label="Candidate navigation" className="flex-1 space-y-1 px-3 py-2">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/candidate/dashboard'}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/30 dark:text-primary-400'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
              }`
            }
          >
            <Icon className="h-5 w-5 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User identity (pinned to bottom) */}
      <div className="mt-auto flex items-center gap-3 border-t border-slate-200 px-5 py-4 dark:border-slate-700">
        {user?.avatar ? (
          <img
            src={user.avatar}
            alt={user.firstName}
            className="h-10 w-10 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-700 dark:bg-primary-900 dark:text-primary-300">
            {getInitials(user?.firstName, user?.lastName)}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
            {user?.firstName} {user?.lastName}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Candidate</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed top-0 bottom-0 left-0 z-30 hidden w-64 overflow-y-auto border-r border-slate-200 bg-white lg:block dark:border-slate-700 dark:bg-slate-900">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar overlay (trigger lives in the Navbar via SidebarContext).
          Portal'd so `fixed` positioning is always viewport-relative. */}
      {sidebarOpen && (
        <ModalPortal>
          <div
            className="animate-backdrop-in fixed inset-0 z-40 bg-black/30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="animate-slide-in-left fixed top-0 bottom-0 left-0 z-50 w-64 overflow-y-auto border-r border-slate-200 bg-white shadow-lg lg:hidden dark:border-slate-700 dark:bg-slate-900">
            <button
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="absolute top-5 right-4"
            >
              <X className="h-5 w-5 text-slate-500 dark:text-slate-400" />
            </button>
            {sidebarContent}
          </aside>
        </ModalPortal>
      )}
    </>
  );
};

const CandidateLayout = () => {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <ErrorBoundary>
        <Outlet />
      </ErrorBoundary>
    </div>
  );
};

export default CandidateLayout;
