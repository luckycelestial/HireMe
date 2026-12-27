import { useCallback, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  FileText,
  BarChart3,
  Shield,
  ShieldAlert,
  X,
  Home,
  Search,
  ExternalLink,
} from 'lucide-react';
import { useRegisterSidebar } from '../../hooks/useSidebar';
import ModalPortal from '../common/ModalPortal';

const ADMIN_NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/jobs', label: 'Jobs', icon: Briefcase },
  { to: '/admin/applications', label: 'Applications', icon: FileText },
  { to: '/admin/moderation', label: 'Moderation', icon: ShieldAlert },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
];

// Quick-links to public site sections so admins can jump out of the
// admin shell without hunting through the navbar dropdown.
const PUBLIC_SITE_LINKS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/jobs', label: 'Find Jobs', icon: Search },
];

const AdminSidebar = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Expose the open trigger to the Navbar via shared context so the mobile
  // hamburger lives inside the header (no floating button overlapping content).
  const openSidebar = useCallback(() => setSidebarOpen(true), []);
  useRegisterSidebar(openSidebar);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center px-5">
        <Link to="/" onClick={() => setSidebarOpen(false)} className="flex items-center gap-2">
          <Briefcase className="h-6 w-6 text-primary-600" />
          <span className="text-lg font-bold text-slate-900 dark:text-white">JobBoard</span>
        </Link>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 space-y-1 px-3 py-2">
        {ADMIN_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/admin/dashboard'}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-50 text-primary-700 dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700/50 dark:hover:text-white'
              }`
            }
          >
            <Icon className="h-5 w-5 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Public site quick-links + Admin identity (pinned to bottom) */}
      <div className="mt-auto">
        <div className="border-t border-slate-200 px-3 py-3 dark:border-slate-700">
          <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-500">
            Public Site
          </p>
          {PUBLIC_SITE_LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className="group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700/50 dark:hover:text-white"
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{label}</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-3 border-t border-slate-200 px-5 py-4 dark:border-slate-700">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-500/10">
            <Shield className="h-5 w-5 text-red-500 dark:text-red-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Admin Panel</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">System Management</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="fixed top-0 bottom-0 left-0 z-30 hidden w-70 overflow-y-auto border-r border-slate-200 bg-white lg:block dark:border-slate-700 dark:bg-slate-900">
        {sidebarContent}
      </aside>

      {/* Portal'd so `fixed` positioning is always viewport-relative,
          regardless of any animated/transformed ancestor. */}
      {sidebarOpen && (
        <ModalPortal>
          <div
            className="animate-backdrop-in fixed inset-0 z-40 bg-black/30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="animate-slide-in-left fixed top-0 bottom-0 left-0 z-50 w-70 overflow-y-auto border-r border-slate-200 bg-white shadow-lg lg:hidden dark:border-slate-700 dark:bg-slate-900">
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

export default AdminSidebar;
