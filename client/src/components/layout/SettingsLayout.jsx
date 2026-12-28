import { NavLink, Outlet, useLocation } from 'react-router-dom';
import ErrorBoundary from '../common/ErrorBoundary';
import { User, Settings } from 'lucide-react';

const TABS = [
  { path: '/settings/profile', label: 'Profile', icon: User },
  { path: '/settings/account', label: 'Account & Notifications', icon: Settings },
];

const tabLinkClass = ({ isActive }) =>
  `flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
  }`;

const SettingsLayout = () => {
  const { pathname } = useLocation();
  const isProfilePage = pathname.startsWith('/settings/profile');

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <h1 className="mb-6 text-2xl font-bold text-slate-900 dark:text-white">
        {isProfilePage ? 'Profile' : 'Settings'}
      </h1>

      {/* Desktop tabs */}
      <nav
        className="mb-8 hidden gap-1 border-b border-slate-200 pb-4 sm:flex dark:border-slate-700"
        aria-label="Settings navigation"
      >
        {TABS.map(({ path, label, icon: Icon }) => (
          <NavLink key={path} to={path} className={tabLinkClass}>
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <ErrorBoundary>
        <Outlet />
      </ErrorBoundary>
    </div>
  );
};

export default SettingsLayout;
