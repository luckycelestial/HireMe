import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  LogIn,
  UserPlus,
  LayoutDashboard,
  FileText,
  Heart,
  User,
  Briefcase,
  PlusCircle,
  BarChart3,
  Settings,
  Users,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import { useT } from '../../utils/i18n';
import { resolveMediaUrl } from '../../utils/helpers';

const GUEST_ITEMS = [
  { to: '/', labelKey: 'home', icon: Home, match: (p) => p === '/' || p.startsWith('/jobs') },
  { to: '/login', labelKey: 'login', icon: LogIn, match: (p) => p === '/login' },
  { to: '/register', labelKey: 'register', icon: UserPlus, match: (p) => p === '/register' },
];

const CANDIDATE_ITEMS = [
  { to: '/', labelKey: 'home', icon: Home, match: (p) => p === '/' || p.startsWith('/jobs') },
  { to: '/candidate/applications', labelKey: 'applied', icon: FileText, match: (p) => p.startsWith('/candidate/applications') },
  {
    to: '/settings/profile',
    labelKey: 'profile',
    icon: User,
    featured: true,
    match: (p) => p.startsWith('/settings/profile') || p.startsWith('/candidate/profile'),
  },
  { to: '/candidate/saved-jobs', labelKey: 'saved', icon: Heart, match: (p) => p.startsWith('/candidate/saved-jobs') },
  {
    to: '/settings/account',
    labelKey: 'settings',
    icon: Settings,
    match: (p) => p === '/settings' || p.startsWith('/settings/account') || p.startsWith('/settings/notifications'),
  },
];

const COMPANY_ITEMS = [
  { to: '/company/dashboard', labelKey: 'home', icon: LayoutDashboard, match: (p) => p === '/company/dashboard' },
  {
    to: '/company/jobs',
    labelKey: 'myJobs',
    icon: Briefcase,
    match: (p) =>
      p === '/company/jobs' ||
      (p.startsWith('/company/jobs/') && p !== '/company/jobs/create'),
  },
  { to: '/company/jobs/create', labelKey: 'post', icon: PlusCircle, match: (p) => p === '/company/jobs/create' },
  { to: '/company/analytics', labelKey: 'stats', icon: BarChart3, match: (p) => p.startsWith('/company/analytics') },
  { to: '/settings/profile', labelKey: 'settings', icon: Settings, match: (p) => p.startsWith('/settings') },
];

const ADMIN_ITEMS = [
  { to: '/admin/dashboard', labelKey: 'home', icon: LayoutDashboard, match: (p) => p === '/admin/dashboard' },
  { to: '/admin/users', labelKey: 'users', icon: Users, match: (p) => p.startsWith('/admin/users') },
  { to: '/admin/jobs', labelKey: 'jobs', icon: Briefcase, match: (p) => p.startsWith('/admin/jobs') },
  { to: '/admin/moderation', labelKey: 'reports', icon: ShieldAlert, match: (p) => p.startsWith('/admin/moderation') },
  { to: '/admin/analytics', labelKey: 'stats', icon: BarChart3, match: (p) => p.startsWith('/admin/analytics') },
];

const MobileBottomNav = () => {
  const { pathname } = useLocation();
  const { user, isAuthenticated, isCandidate, isCompany, isAdmin } = useAuth();
  const { language } = usePreferences();
  const t = useT(language);

  // Job detail page renders its own focused Call/WhatsApp/Apply bottom CTA bar on mobile
  if (pathname.startsWith('/jobs/') && pathname !== '/jobs') {
    return null;
  }

  let items = GUEST_ITEMS;
  if (isAuthenticated) {
    if (isAdmin) items = ADMIN_ITEMS;
    else if (isCompany) items = COMPANY_ITEMS;
    else if (isCandidate) items = CANDIDATE_ITEMS;
  }

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur-md supports-[backdrop-filter]:bg-white/85 lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto flex h-16 max-w-lg items-center justify-around px-1">
        {items.map(({ to, labelKey, icon: Icon, featured, match }) => {
          const active = match(pathname);
          if (featured) {
            return (
              <Link
                key={to}
                to={to}
                aria-current={active ? 'page' : undefined}
                className="flex min-w-0 flex-1 flex-col items-center justify-center pb-1"
              >
                <div
                  className={`-mt-5 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-gradient-to-tr from-primary-600 to-blue-500 text-white shadow-[0_8px_20px_-2px_rgba(37,99,235,0.55)] ring-4 ring-white transition-transform active:scale-95 dark:ring-slate-900 ${
                    active ? 'scale-105 brightness-110' : 'hover:scale-105'
                  }`}
                >
                  {user?.avatar ? (
                    <img
                      src={resolveMediaUrl(user.avatar)}
                      alt={user.firstName || 'Profile'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Icon className="h-5 w-5 stroke-[2.25]" />
                  )}
                </div>
                <span
                  className={`mt-0.5 truncate text-[11px] font-semibold ${
                    active
                      ? 'text-primary-600 dark:text-primary-400'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {t(labelKey)}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? 'page' : undefined}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'text-primary-600 dark:text-primary-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className={`h-5 w-5 shrink-0 ${active ? 'stroke-[2.25]' : ''}`} />
              <span className="truncate">{t(labelKey)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
