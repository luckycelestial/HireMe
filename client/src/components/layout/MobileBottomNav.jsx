import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  Search,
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

const GUEST_ITEMS = [
  { to: '/', label: 'Home', icon: Home, match: (p) => p === '/' },
  { to: '/jobs', label: 'Jobs', icon: Search, match: (p) => p.startsWith('/jobs') },
  { to: '/login', label: 'Login', icon: LogIn, match: (p) => p === '/login' },
  { to: '/register', label: 'Register', icon: UserPlus, match: (p) => p === '/register' },
];

const CANDIDATE_ITEMS = [
  { to: '/candidate/dashboard', label: 'Home', icon: LayoutDashboard, match: (p) => p === '/candidate/dashboard' },
  { to: '/jobs', label: 'Jobs', icon: Search, match: (p) => p.startsWith('/jobs') },
  { to: '/candidate/applications', label: 'Applied', icon: FileText, match: (p) => p.startsWith('/candidate/applications') },
  { to: '/candidate/saved-jobs', label: 'Saved', icon: Heart, match: (p) => p.startsWith('/candidate/saved-jobs') },
  { to: '/settings/profile', label: 'Profile', icon: User, match: (p) => p.startsWith('/settings') || p.startsWith('/candidate/profile') },
];

const COMPANY_ITEMS = [
  { to: '/company/dashboard', label: 'Home', icon: LayoutDashboard, match: (p) => p === '/company/dashboard' },
  {
    to: '/company/jobs',
    label: 'My Jobs',
    icon: Briefcase,
    match: (p) =>
      p === '/company/jobs' ||
      (p.startsWith('/company/jobs/') && p !== '/company/jobs/create'),
  },
  { to: '/company/jobs/create', label: 'Post', icon: PlusCircle, match: (p) => p === '/company/jobs/create' },
  { to: '/company/analytics', label: 'Stats', icon: BarChart3, match: (p) => p.startsWith('/company/analytics') },
  { to: '/settings/profile', label: 'Settings', icon: Settings, match: (p) => p.startsWith('/settings') },
];

const ADMIN_ITEMS = [
  { to: '/admin/dashboard', label: 'Home', icon: LayoutDashboard, match: (p) => p === '/admin/dashboard' },
  { to: '/admin/users', label: 'Users', icon: Users, match: (p) => p.startsWith('/admin/users') },
  { to: '/admin/jobs', label: 'Jobs', icon: Briefcase, match: (p) => p.startsWith('/admin/jobs') },
  { to: '/admin/moderation', label: 'Reports', icon: ShieldAlert, match: (p) => p.startsWith('/admin/moderation') },
  { to: '/admin/analytics', label: 'Stats', icon: BarChart3, match: (p) => p.startsWith('/admin/analytics') },
];

const MobileBottomNav = () => {
  const { pathname } = useLocation();
  const { isAuthenticated, isCandidate, isCompany, isAdmin } = useAuth();

  let items = GUEST_ITEMS;
  if (isAuthenticated) {
    if (isAdmin) items = ADMIN_ITEMS;
    else if (isCompany) items = COMPANY_ITEMS;
    else if (isCandidate) items = CANDIDATE_ITEMS;
  }

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85 lg:hidden dark:border-slate-700 dark:bg-slate-900/95"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto flex h-16 max-w-lg items-center justify-around px-1">
        {items.map(({ to, label, icon: Icon, match }) => {
          const active = match(pathname);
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
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
