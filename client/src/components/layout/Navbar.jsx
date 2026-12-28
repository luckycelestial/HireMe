import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  LayoutDashboard,
  Settings,
  LogOut,
  Search,
} from 'lucide-react';
import { resolveLocationAlias } from '../../utils/locationAliases';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import { useNotifications } from '../../hooks/useNotifications';
import { getInitials, resolveMediaUrl } from '../../utils/helpers';
import RoleBadge from '../common/RoleBadge';
import NotificationDropdown from '../notifications/NotificationDropdown';

const DASHBOARD_ROUTES = {
  candidate: '/',
  company: '/company/dashboard',
  admin: '/admin/dashboard',
};

const Navbar = () => {
  const { user, isAuthenticated, isCandidate, isCompany, isAdmin, logout } = useAuth();
  const { theme, setTheme, language, setLanguage } = usePreferences();
  const { unreadCount } = useNotifications();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [navSearch, setNavSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile menu and dropdowns when the route changes. Tracking the
  // previous pathname during render avoids the cascading re-render caused
  // by calling setState inside an effect.
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileMenuOpen(false);
    setNotificationOpen(false);
  }

  const notificationRef = useRef(null);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleTheme = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  const closeAllDropdowns = useCallback(() => {
    setNotificationOpen(false);
  }, []);

  // Close dropdowns on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notificationRef.current && !notificationRef.current.contains(e.target)) {
        setNotificationOpen(false);
      }
    };

    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        closeAllDropdowns();
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [closeAllDropdowns]);

  const handleLogout = async () => {
    closeAllDropdowns();
    setMobileMenuOpen(false);
    await logout();
  };

  const dashboardLink = user ? DASHBOARD_ROUTES[user.role] || '/' : '/';
  const hasSidebar = isAuthenticated && (isCandidate || pathname !== '/');
  const sidebarOffsetClass = hasSidebar ? (isAdmin ? 'lg:left-70' : 'lg:left-64') : '';
  const isHeroOverlay = pathname === '/' && !scrolled;

  return (
    <>
      <header
        className={`fixed top-0 right-0 left-0 z-40 transition-colors duration-200 ${sidebarOffsetClass} ${
          isHeroOverlay
            ? 'border-b border-transparent bg-transparent'
            : 'border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90'
        }`}
      >
        <nav
          aria-label="Main navigation"
          className={`flex h-15 items-center justify-between px-4 sm:px-6 lg:px-8 ${
            hasSidebar ? 'w-full' : 'mx-auto max-w-7xl'
          }`}
        >
        {/* Left — Brand mark */}
        <div className="flex items-center gap-2.5">
          <Link to="/" className={`group flex items-center gap-2.5 ${hasSidebar ? 'lg:hidden' : ''}`}>
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-xl shadow-xs transition-transform group-hover:scale-105 ${
                isHeroOverlay
                  ? 'border border-white/25 bg-white/15 text-white backdrop-blur-md'
                  : 'bg-primary-600 text-white'
              }`}
            >
              <Briefcase className="h-4.5 w-4.5" />
            </span>
            <span className="flex items-baseline gap-1.5">
              <span
                className={`text-[17px] font-bold tracking-tight ${
                  isHeroOverlay ? 'text-white' : 'text-slate-900 dark:text-white'
                }`}
              >
                HireMe
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                  isHeroOverlay
                    ? 'bg-white/20 text-white/90'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                TN
              </span>
            </span>
          </Link>
        </div>

        {/* Center — Persistent search bar (hidden on mobile detail/sidebar screens so header stays clean) */}
        {!isCompany && !isAdmin && !hasSidebar && pathname !== '/' && pathname !== '/jobs' && !pathname.startsWith('/login') && !pathname.startsWith('/register') && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const resolved = resolveLocationAlias(navSearch);
              if (resolved) {
                navigate(`/jobs?search=${encodeURIComponent(resolved)}`);
              } else {
                navigate('/jobs');
              }
            }}
            className="mx-2 hidden max-w-xs flex-1 items-center sm:flex sm:max-w-sm"
          >
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder={language === 'ta' ? 'வேலை / நகரம் (cbe, chn)...' : 'Search jobs, cbe, chn...'}
                aria-label="Search jobs"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-primary-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:text-sm"
              />
            </div>
          </form>
        )}

        {/* Right */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* EN / Tamil language toggle */}
          <button
            type="button"
            onClick={() => setLanguage(language === 'ta' ? 'en' : 'ta')}
            aria-label="Toggle language"
            className={`h-8.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
              isHeroOverlay
                ? 'border-white/25 bg-white/15 text-white backdrop-blur-md hover:bg-white/25'
                : 'border-slate-200/90 bg-slate-50/80 text-slate-700 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {language === 'ta' ? 'EN' : 'தமிழ்'}
          </button>

          {/* Dark mode toggle */}
          <button
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
              isHeroOverlay
                ? 'text-white/90 hover:bg-white/15 hover:text-white'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`}
          >
            {isDark ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>

          {isAuthenticated ? (
            <>
              {/* Notification bell */}
              <div className="relative" ref={notificationRef}>
                <button
                  onClick={() => setNotificationOpen((prev) => !prev)}
                  aria-label="Notifications"
                  aria-expanded={notificationOpen}
                  aria-haspopup="true"
                  className={`relative flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                    isHeroOverlay
                      ? 'text-white/90 hover:bg-white/15 hover:text-white'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`}
                >
                  <Bell className="h-4.5 w-4.5" />
                  {unreadCount > 0 && (
                    <span
                      key={unreadCount}
                      className="animate-badge-bounce absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900"
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>
                <NotificationDropdown
                  isOpen={notificationOpen}
                  onClose={() => setNotificationOpen(false)}
                />
              </div>

              {/* Profile initial / avatar button (direct link to Profile, no dropdown box) */}
              <Link
                to="/settings/profile"
                aria-label="Profile"
                title={`${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Profile'}
                className={`flex h-9 w-9 items-center justify-center rounded-full ring-1 transition-all active:scale-95 ${
                  isHeroOverlay
                    ? 'ring-white/40 hover:ring-white'
                    : 'ring-slate-200/90 hover:ring-primary-400 dark:ring-slate-700'
                }`}
              >
                {user?.avatar || user?.companyLogo ? (
                  <img
                    src={resolveMediaUrl(user.avatar || user.companyLogo)}
                    alt={user.firstName}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                      isHeroOverlay
                        ? 'bg-white/20 text-white backdrop-blur-md'
                        : 'bg-slate-900 text-white dark:bg-primary-600'
                    }`}
                  >
                    {getInitials(user?.firstName, user?.lastName)}
                  </span>
                )}
              </Link>
            </>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                to="/login"
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  isHeroOverlay
                    ? 'text-white/95 hover:bg-white/15'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Login
              </Link>
              <Link
                to="/register"
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  isHeroOverlay
                    ? 'bg-white text-primary-700 hover:bg-white/90'
                    : 'bg-primary-600 text-white hover:bg-primary-700'
                }`}
              >
                Register
              </Link>
            </div>
          )}

          {/* Mobile hamburger (guests only; authenticated users have sidebar drawer + avatar menu + bottom nav) */}
          {!isAuthenticated && (
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              className={`rounded-lg p-2 transition-colors md:hidden ${
                isHeroOverlay
                  ? 'text-white/90 hover:bg-white/15 hover:text-white'
                  : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>
        </nav>
      </header>

      {/* Mobile drawer (rendered outside <header> so it's not trapped in the
          stacking context created by the header's backdrop-blur filter) */}
      {mobileMenuOpen && (
        <>
          <div
            className="animate-backdrop-in fixed inset-0 top-16 z-50 bg-black/30 md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div id="mobile-menu" className="animate-slide-in-right fixed top-16 right-0 bottom-0 z-50 w-72 overflow-y-auto border-l border-slate-200 bg-white p-4 shadow-lg md:hidden dark:border-slate-700 dark:bg-slate-900">
            <div className="flex flex-col gap-1">
              {isCompany ? (
                <>
                  <Link
                    to="/company/jobs"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    My Jobs
                  </Link>
                  <Link
                    to="/company/jobs/create"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Post a Job
                  </Link>
                </>
              ) : (
                <Link
                  to="/jobs"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Find Jobs
                </Link>
              )}

              {isAuthenticated ? (
                <>
                  <div className="my-2 border-t border-slate-200 dark:border-slate-700" />

                  <div className="mb-2 flex items-center gap-3 px-3">
                    {user?.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.firstName}
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 font-semibold text-primary-700 dark:bg-primary-900 dark:text-primary-300">
                        {getInitials(user?.firstName, user?.lastName)}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {user?.firstName} {user?.lastName}
                      </p>
                      <RoleBadge role={user?.role} />
                    </div>
                  </div>

                  <Link
                    to={dashboardLink}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    Dashboard
                  </Link>
                  <Link
                    to="/settings/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Settings className="h-4 w-4" />
                    Settings
                  </Link>

                  <div className="my-2 border-t border-slate-200 dark:border-slate-700" />

                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-danger-600 transition-colors hover:bg-danger-50 dark:text-danger-400 dark:hover:bg-danger-950/30"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <div className="my-2 border-t border-slate-200 dark:border-slate-700" />
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg bg-primary-600 px-3 py-2.5 text-center text-sm font-medium text-white transition-colors hover:bg-primary-700"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default Navbar;
