import { Outlet, NavLink, Link } from 'react-router-dom';
import ErrorBoundary from '../common/ErrorBoundary';
import {
  Briefcase,
  FileText,
  Bookmark,
  User,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import { getInitials, resolveMediaUrl } from '../../utils/helpers';

const CANDIDATE_NAV = [
  { to: '/jobs', labelEn: 'Jobs', labelTa: 'வேலைகள்', icon: Briefcase },
  {
    to: '/candidate/applications',
    labelEn: 'Applied Jobs',
    labelTa: 'விண்ணப்பங்கள்',
    icon: FileText,
  },
  {
    to: '/candidate/saved-jobs',
    labelEn: 'Saved Jobs',
    labelTa: 'சேமித்த வேலைகள்',
    icon: Bookmark,
  },
  {
    to: '/candidate/profile',
    labelEn: 'My Profile',
    labelTa: 'என் சுயவிவரம்',
    icon: User,
  },
  {
    to: '/settings/account',
    labelEn: 'Settings',
    labelTa: 'அமைப்புகள்',
    icon: Settings,
    matchPaths: ['/settings'],
  },
];

export const CandidateSidebar = () => {
  const { user, logout } = useAuth();
  const { language, sidebarCollapsed, setSidebarCollapsed } = usePreferences();
  const isTa = language === 'ta';

  return (
    <aside
      className={`fixed top-0 bottom-0 left-0 z-30 hidden overflow-y-auto border-r border-slate-200/90 bg-white transition-[width] duration-200 lg:block ${
        sidebarCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      <div className="flex h-full flex-col">
        {/* Brand header + collapse toggle */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-slate-100 ${
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {!sidebarCollapsed && (
            <Link to="/jobs" className="flex items-center gap-2.5 pl-1">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-600 text-white shadow-xs">
                <Briefcase className="h-4.5 w-4.5" />
              </span>
              <span className="flex items-baseline gap-1.5">
                <span className="text-[17px] font-bold tracking-tight text-slate-900">
                  HireMe
                </span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                  TN
                </span>
              </span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4.5 w-4.5" />
            ) : (
              <PanelLeftClose className="h-4.5 w-4.5" />
            )}
          </button>
        </div>

        {/* Navigation (5 items cleanly scoped to Job Seeker portal) */}
        <nav aria-label="Candidate navigation" className="flex-1 space-y-1 px-3 py-4">
          {CANDIDATE_NAV.map(({ to, labelEn, labelTa, icon: Icon }) => {
            const label = isTa ? labelTa : labelEn;
            return (
              <NavLink
                key={to}
                to={to}
                title={sidebarCollapsed ? label : undefined}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                    sidebarCollapsed ? 'justify-center px-0' : ''
                  } ${
                    isActive
                      ? 'bg-primary-50/90 font-semibold text-primary-700 ring-1 ring-primary-100'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-950'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* User identity + accessible Logout */}
        <div
          className={`mt-auto flex items-center border-t border-slate-200/80 p-3.5 ${
            sidebarCollapsed ? 'flex-col gap-2.5' : 'justify-between gap-2'
          }`}
        >
          <Link
            to="/candidate/profile"
            className="flex min-w-0 items-center gap-3 rounded-lg p-1 transition-colors hover:bg-slate-50"
            title={`${user?.firstName || ''} ${user?.lastName || ''}`.trim()}
          >
            {user?.avatar ? (
              <img
                src={resolveMediaUrl(user.avatar)}
                alt={user.firstName}
                className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                {getInitials(user?.firstName, user?.lastName)}
              </div>
            )}
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {user?.district || user?.location || (isTa ? 'வேலை தேடுபவர்' : 'Job Seeker')}
                </p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={logout}
            aria-label={isTa ? 'வெளியேறு' : 'Log out'}
            title={isTa ? 'வெளியேறு' : 'Log out'}
            className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};

const CandidateLayout = () => {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <ErrorBoundary>
        <Outlet />
      </ErrorBoundary>
    </div>
  );
};

export default CandidateLayout;
