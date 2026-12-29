import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  FileText,
  ShieldAlert,
  BarChart3,
  ExternalLink,
  ShieldCheck,
  Settings,
  LogOut,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import * as adminService from '../../api/adminService';

const ADMIN_NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/jobs', label: 'Jobs', icon: Briefcase },
  { to: '/admin/applications', label: 'Applications', icon: FileText },
  { to: '/admin/moderation', label: 'Moderation', icon: ShieldAlert, showBadge: true },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
];

const PUBLIC_SITE_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/jobs', label: 'Find Jobs' },
];

const AdminSidebar = () => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [moderationCount, setModerationCount] = useState(0);

  useEffect(() => {
    let mounted = true;
    const loadModerationCount = async () => {
      try {
        const res = await adminService.getAdminDashboard();
        const data = res?.data || res;
        if (mounted && typeof data?.moderationPending === 'number') {
          setModerationCount(data.moderationPending);
        }
      } catch {
        // Silent background badge check
      }
    };
    loadModerationCount();
    return () => {
      mounted = false;
    };
  }, [pathname]);

  const adminName =
    `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Platform Admin';

  return (
    <aside
      aria-label="Admin navigation"
      className="fixed top-0 bottom-0 left-0 z-30 hidden w-70 shrink-0 flex-col border-r border-slate-200/80 bg-white lg:flex"
    >
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
        <Link to="/admin/dashboard" className="group flex items-center gap-2.5">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 text-white shadow-sm transition-transform group-hover:scale-105">
            <Briefcase className="h-4.5 w-4.5" />
            <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-white text-blue-700 ring-1 ring-slate-200">
              <MapPin className="h-2.5 w-2.5" />
            </span>
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[17px] font-bold tracking-tight text-slate-950">
              HireMe
            </span>
            <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-blue-700 uppercase ring-1 ring-blue-200/70">
              ADMIN
            </span>
          </div>
        </Link>
      </div>

      {/* Navigation sections */}
      <div className="flex-1 space-y-6 overflow-y-auto px-3.5 py-5">
        <div>
          <p className="px-3 pb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Operations Console
          </p>
          <nav className="space-y-1">
            {ADMIN_NAV_ITEMS.map(({ to, label, icon: Icon, showBadge }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-blue-50 font-semibold text-blue-700 shadow-2xs ring-1 ring-blue-200/60'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                          isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'
                        }`}
                      />
                      <span>{label}</span>
                    </span>
                    {showBadge && moderationCount > 0 && (
                      <span
                        className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          moderationCount >= 5
                            ? 'bg-rose-100 text-rose-700 ring-1 ring-rose-200'
                            : 'bg-amber-100 text-amber-800 ring-1 ring-amber-200'
                        }`}
                      >
                        {moderationCount > 99 ? '99+' : moderationCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Public site links */}
        <div className="border-t border-slate-100 pt-5">
          <p className="px-3 pb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Public Site
          </p>
          <nav className="space-y-1">
            {PUBLIC_SITE_LINKS.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className="group flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950"
              >
                <span>{label}</span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-600" />
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {/* Footer Admin System Card */}
      <div className="border-t border-slate-100 p-3.5">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-50 to-indigo-50 text-rose-600 ring-1 ring-rose-200/70">
              <ShieldCheck className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900">
                Admin Panel
              </p>
              <p className="truncate text-[11px] text-slate-500">
                System Management
              </p>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/70 pt-2.5">
            <span className="truncate text-[11px] font-medium text-slate-500">
              {adminName}
            </span>
            <div className="flex items-center gap-1">
              <Link
                to="/settings/account"
                title="Admin Settings"
                aria-label="Admin Settings"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white hover:text-slate-900 hover:shadow-2xs"
              >
                <Settings className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={logout}
                title="Log out"
                aria-label="Log out"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default AdminSidebar;
