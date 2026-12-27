import { useCallback, useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import ErrorBoundary from '../common/ErrorBoundary';
import {
  LayoutDashboard,
  Briefcase,
  PlusCircle,
  BarChart3,
  Settings,
  X,
  ExternalLink,
  Building2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useRegisterSidebar } from '../../hooks/useSidebar';
import { getInitials } from '../../utils/helpers';
import ModalPortal from '../common/ModalPortal';

const NAV_ITEMS = [
  { to: '/company/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/company/jobs', label: 'My Jobs', icon: Briefcase },
  { to: '/company/jobs/create', label: 'Post a Job', icon: PlusCircle },
  { to: '/company/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings/profile', label: 'Settings', icon: Settings },
];

const isNavItemActive = (to, pathname) => {
  if (to === '/company/dashboard') {
    return pathname === '/company/dashboard';
  }
  if (to === '/company/jobs') {
    return (
      pathname === '/company/jobs' ||
      (pathname.startsWith('/company/jobs/') && pathname !== '/company/jobs/create')
    );
  }
  if (to === '/company/jobs/create') {
    return pathname === '/company/jobs/create';
  }
  if (to === '/settings/profile') {
    return pathname.startsWith('/settings');
  }
  return pathname.startsWith(to);
};

export const CompanySidebar = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();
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
      <nav aria-label="Company navigation" className="flex-1 space-y-1 px-3 py-2">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
          const active = isNavItemActive(to, pathname);
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? 'page' : undefined}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/30 dark:text-primary-400'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Public profile quick-link + Company identity (pinned to bottom) */}
      <div className="mt-auto">
        {user?._id && (
          <div className="border-t border-slate-200 px-3 py-3 dark:border-slate-700">
            <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Public View
            </p>
            <Link
              to={`/company/${user._id}`}
              onClick={() => setSidebarOpen(false)}
              className="group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Building2 className="h-4 w-4 shrink-0" />
              <span className="flex-1">Company Profile</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
            </Link>
          </div>
        )}

        <div className="flex items-center gap-3 border-t border-slate-200 px-5 py-4 dark:border-slate-700">
          {user?.companyLogo ? (
            <img
              src={user.companyLogo}
              alt={user.companyName}
              className="h-10 w-10 rounded-lg object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-sm font-bold text-primary-700 dark:bg-primary-900 dark:text-primary-300">
              {getInitials(user?.companyName || user?.firstName, user?.lastName)}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              {user?.companyName || `${user?.firstName} ${user?.lastName}`}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Company</p>
          </div>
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

const CompanyLayout = () => {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <ErrorBoundary>
        <Outlet />
      </ErrorBoundary>
    </div>
  );
};

export default CompanyLayout;
