import { Outlet, Link, useLocation } from 'react-router-dom';
import ErrorBoundary from '../common/ErrorBoundary';
import {
  LayoutDashboard,
  Briefcase,
  PlusCircle,
  Users,
  BarChart3,
  Settings,
  ExternalLink,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { COMPANY_INDUSTRIES } from '../../utils/constants';
import { getInitials, resolveMediaUrl } from '../../utils/helpers';

const NAV_ITEMS = [
  { to: '/company/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/company/jobs', label: 'My Jobs', icon: Briefcase },
  { to: '/company/jobs/create', label: 'Post a Job', icon: PlusCircle, highlight: true },
  { to: '/company/applicants', label: 'Applicants', icon: Users },
  { to: '/company/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings/profile', label: 'Settings', icon: Settings },
];

const isNavItemActive = (to, pathname) => {
  if (to === '/company/dashboard') {
    return pathname === '/company/dashboard';
  }
  if (to === '/company/applicants') {
    return (
      pathname.startsWith('/company/applicants') ||
      (pathname.startsWith('/company/jobs/') && pathname.endsWith('/applications'))
    );
  }
  if (to === '/company/jobs') {
    return (
      pathname === '/company/jobs' ||
      (pathname.startsWith('/company/jobs/') &&
        pathname !== '/company/jobs/create' &&
        !pathname.endsWith('/applications'))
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
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  const companyName =
    user?.companyName?.trim() ||
    `${user?.firstName || ''} ${user?.lastName || ''}`.trim() ||
    'Employer';
  const industryLabel =
    COMPANY_INDUSTRIES.find((i) => i.value === user?.companyIndustry)?.label ||
    'Local Business';
  const isVerified = user?.verificationStatus === 'verified';

  return (
    <aside className="fixed top-0 bottom-0 left-0 z-30 hidden w-64 overflow-y-auto border-r border-[#D6C8B2] bg-[#FAF5EC] lg:block">
      <div className="flex h-full flex-col">
        {/* Brand header */}
        <div className="flex h-16 shrink-0 items-center border-b border-[#D6C8B2] bg-[#FCF9F3] px-5">
          <Link to="/company/dashboard" className="group flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#6E1017] border-b-[3px] bg-primary-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] transition-transform group-hover:scale-105">
              <Briefcase className="h-4.5 w-4.5" />
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold tracking-tight text-[#3D1E10]">
                HireMe
              </span>
              <span className="text-[11px] font-bold tracking-wide text-[#664939] uppercase">
                Employer
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation links */}
        <nav aria-label="Company navigation" className="flex-1 space-y-1.5 px-3.5 py-5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = isNavItemActive(to, pathname);
            return (
              <Link
                key={to}
                to={to}
                aria-current={active ? 'page' : undefined}
                className={`group flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-[15px] transition-all ${
                  active
                    ? 'border border-[#6E1017] border-b-[3px] bg-primary-600 font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_4px_rgba(61,30,16,0.14)]'
                    : 'font-semibold text-[#523324] hover:bg-[#EDE4D3] hover:text-[#3D1E10]'
                }`}
              >
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 ${
                    active ? 'text-white' : 'text-[#856B59] group-hover:text-[#3D1E10]'
                  }`}
                />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Employer Footer Profile Block */}
        <div className="mt-auto border-t border-[#D6C8B2] bg-[#F3ECE0] p-3.5">
          {user?._id && (
            <Link
              to={`/company/${user._id}`}
              className="group mb-3 flex items-center justify-between rounded-lg border border-[#C9BBA3] border-b-[3px] border-b-[#B09F84] bg-[#FCF9F3] px-3 py-2 text-xs font-bold text-[#3D1E10] shadow-[inset_0_1px_0_#FFFFFF] transition-all hover:bg-[#F5EFE4] active:translate-y-px active:border-b-2"
            >
              <span>Public View</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#856B59] transition-transform group-hover:translate-x-0.5 group-hover:text-primary-600" />
            </Link>
          )}

          <div className="flex items-center justify-between gap-2">
            <Link
              to="/settings/profile"
              className="flex min-w-0 items-center gap-2.5 rounded-lg p-1 transition-colors hover:bg-white"
            >
              {user?.companyLogo ? (
                <img
                  src={resolveMediaUrl(user.companyLogo)}
                  alt={companyName}
                  className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-blue-600 to-blue-800 text-xs font-bold text-white shadow-xs">
                  {getInitials(companyName, '')}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <p className="truncate text-xs font-bold text-slate-950">
                    {companyName}
                  </p>
                  {isVerified && (
                    <ShieldCheck
                      className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                      title="Verified Employer"
                    />
                  )}
                </div>
                <p className="truncate text-[11px] font-medium text-slate-500">
                  Local Employer • {industryLabel}
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={logout}
              aria-label="Log out"
              title="Log out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};

const CompanyLayout = () => {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <ErrorBoundary>
        <Outlet />
      </ErrorBoundary>
    </div>
  );
};

export default CompanyLayout;
