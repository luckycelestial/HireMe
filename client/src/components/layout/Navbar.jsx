import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Bell,
  Menu,
  X,
  User,
  FileText,
  Bookmark,
  Settings,
  LogOut,
  Search,
  LayoutDashboard,
} from 'lucide-react';
import { resolveLocationAlias } from '../../utils/locationAliases';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import { useNotifications } from '../../hooks/useNotifications';
import * as authService from '../../api/authService';
import { getInitials, resolveMediaUrl } from '../../utils/helpers';
import { getDashboardRoute } from '../../utils/routes';
import NotificationDropdown from '../notifications/NotificationDropdown';
import BrandLogo from '../common/BrandLogo';

const Navbar = () => {
  const { user, isAuthenticated, isCandidate, isCompany, isAdmin, logout, updateUser } = useAuth();
  const { language, setLanguage, sidebarCollapsed } = usePreferences();
  const { unreadCount } = useNotifications();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isTa = language === 'ta';

  const [navSearch, setNavSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileMenuOpen(false);
    setNotificationOpen(false);
    setAccountOpen(false);
  }

  const dashboardLink = user ? getDashboardRoute(user.role) : '/';
  const isLanding = pathname === '/';
  const hasSidebar = isAuthenticated && !isLanding && (isCandidate || isCompany || isAdmin);

  const notificationRef = useRef(null);
  const accountRef = useRef(null);
  const adminSearchRef = useRef(null);
  const [adminSearchMenuOpen, setAdminSearchMenuOpen] = useState(false);

  const closeAllDropdowns = useCallback(() => {
    setNotificationOpen(false);
    setAccountOpen(false);
    setAdminSearchMenuOpen(false);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notificationRef.current && !notificationRef.current.contains(e.target)) {
        setNotificationOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
      if (adminSearchRef.current && !adminSearchRef.current.contains(e.target)) {
        setAdminSearchMenuOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeAllDropdowns();
        setMobileMenuOpen(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && isAdmin && hasSidebar) {
        e.preventDefault();
        adminSearchRef.current?.querySelector('input')?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [closeAllDropdowns, isAdmin, hasSidebar]);

  const handleToggleLanguage = async () => {
    const nextLang = isTa ? 'en' : 'ta';
    setLanguage(nextLang);
    if (isAuthenticated) {
      try {
        const res = await authService.updateProfile({ preferredLanguage: nextLang });
        const updatedUser = res?.data?.user || res?.user;
        if (updatedUser) updateUser(updatedUser);
      } catch {
        // Non-blocking sync; localStorage already updated
      }
    }
  };

  const handleLogout = async () => {
    closeAllDropdowns();
    setMobileMenuOpen(false);
    await logout();
  };

  const sidebarOffsetClass = hasSidebar
    ? isAdmin
      ? 'lg:left-70'
      : isCandidate && sidebarCollapsed
        ? 'lg:left-20'
        : 'lg:left-64'
    : '';

  const getEmployerPageTitle = () => {
    if (pathname === '/company/dashboard') return 'Dashboard';
    if (pathname === '/company/jobs/create') return 'Post a Job';
    if (pathname.startsWith('/company/applicants') || pathname.endsWith('/applications')) {
      return 'Applicants';
    }
    if (pathname.endsWith('/edit')) return 'Edit Job';
    if (pathname.startsWith('/company/jobs')) return 'My Jobs';
    if (pathname.startsWith('/company/analytics')) return 'Analytics';
    if (pathname.startsWith('/settings')) return 'Settings';
    return 'Employer Portal';
  };

  const getAdminPageTitle = () => {
    if (pathname === '/admin/dashboard') return 'Admin Dashboard';
    if (pathname.startsWith('/admin/users')) return 'Users Management';
    if (pathname.startsWith('/admin/jobs')) return 'Jobs Management';
    if (pathname.startsWith('/admin/applications')) return 'Applications Overview';
    if (pathname.startsWith('/admin/moderation')) return 'Moderation Queue';
    if (pathname.startsWith('/admin/analytics')) return 'Platform Analytics';
    if (pathname.startsWith('/settings')) return 'Admin Settings';
    return 'Admin Console';
  };

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const fullName = `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Account';
  const companyDisplay = user?.companyName || fullName;

  return (
    <>
      <header
        className={
          isLanding
            ? 'fixed top-3 right-4 left-4 z-40 mx-auto max-w-6xl rounded-full border border-[#E7DDD0]/90 bg-white/95 shadow-[0_14px_38px_-10px_rgba(61,30,16,0.14)] backdrop-blur-md transition-all sm:top-4'
            : `fixed top-0 right-0 left-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md transition-[left] duration-200 ${sidebarOffsetClass}`
        }
      >
        <nav
          aria-label="Main navigation"
          className={`flex items-center justify-between ${
            isLanding
              ? 'h-14 px-4 sm:h-15 sm:px-6'
              : `h-16 px-4 sm:px-6 lg:px-8 ${hasSidebar ? 'w-full' : 'mx-auto max-w-7xl'}`
          }`}
        >
          {/* Left — Brand mark or Employer/Admin Context */}
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo
              to={
                isAuthenticated && isCandidate
                  ? '/jobs'
                  : isCompany
                    ? '/company/dashboard'
                    : isAdmin
                      ? '/admin/dashboard'
                      : '/'
              }
              className={hasSidebar && !(isCandidate && sidebarCollapsed) ? 'lg:hidden' : ''}
            />

            {isLanding && (
              <div className="hidden items-center gap-6 md:flex">
                <Link
                  to="/jobs"
                  className="text-sm font-medium text-[#523324] transition-colors hover:text-[#9E1B24]"
                >
                  {isTa ? 'வேலைகள்' : 'Jobs'}
                </Link>
                <a
                  href="#locations"
                  className="text-sm font-medium text-[#523324] transition-colors hover:text-[#9E1B24]"
                >
                  {isTa ? 'மாவட்டங்கள்' : 'Districts'}
                </a>
                <a
                  href="#plans"
                  className="text-sm font-medium text-[#523324] transition-colors hover:text-[#9E1B24]"
                >
                  {isTa ? 'திட்டங்கள்' : 'Pricing'}
                </a>
              </div>
            )}

            {isAdmin && hasSidebar && (
              <div className="hidden min-w-0 items-center gap-2.5 lg:flex">
                <span className="truncate text-sm font-bold tracking-tight text-slate-950">
                  {getAdminPageTitle()}
                </span>
                <span className="text-slate-300">—</span>
                <span className="truncate text-xs font-medium text-slate-500">
                  {todayFormatted}
                </span>
              </div>
            )}

            {isCompany && hasSidebar && (
              <div className="hidden min-w-0 items-center gap-2.5 lg:flex">
                <span className="text-sm font-bold tracking-tight text-slate-950">
                  {getEmployerPageTitle()}
                </span>
                <span className="text-slate-300">/</span>
                <span className="text-xs font-medium text-slate-500">
                  {user?.companyLocation || user?.district || 'Tamil Nadu'}
                </span>
              </div>
            )}
          </div>

          {/* Center — Contextual quick search */}
          {isAdmin && hasSidebar ? (
            <div ref={adminSearchRef} className="relative mx-4 hidden max-w-sm flex-1 xl:block">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = navSearch.trim();
                  setAdminSearchMenuOpen(false);
                  if (pathname.startsWith('/admin/users')) {
                    navigate(q ? `/admin/users?search=${encodeURIComponent(q)}` : '/admin/users');
                  } else if (pathname.startsWith('/admin/applications')) {
                    navigate(q ? `/admin/applications?search=${encodeURIComponent(q)}` : '/admin/applications');
                  } else {
                    navigate(q ? `/admin/jobs?search=${encodeURIComponent(q)}` : '/admin/jobs');
                  }
                }}
              >
                <div className="relative w-full">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={navSearch}
                    onFocus={() => setAdminSearchMenuOpen(true)}
                    onChange={(e) => {
                      setNavSearch(e.target.value);
                      setAdminSearchMenuOpen(true);
                    }}
                    placeholder="Search users, companies, jobs..."
                    aria-label="Global admin search"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/90 py-1.5 pr-14 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none sm:text-sm"
                  />
                  <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] font-semibold text-slate-400 sm:inline-block">
                    ⌘K
                  </kbd>
                </div>
              </form>

              {adminSearchMenuOpen && navSearch.trim() && (
                <div className="animate-dropdown-in absolute top-full right-0 left-0 z-50 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  {[
                    { label: `Search "${navSearch.trim()}" in Users`, to: `/admin/users?search=${encodeURIComponent(navSearch.trim())}` },
                    { label: `Search "${navSearch.trim()}" in Jobs`, to: `/admin/jobs?search=${encodeURIComponent(navSearch.trim())}` },
                    { label: `Search "${navSearch.trim()}" in Applications`, to: `/admin/applications?search=${encodeURIComponent(navSearch.trim())}` },
                  ].map((item) => (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => {
                        setAdminSearchMenuOpen(false);
                        navigate(item.to);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700"
                    >
                      <Search className="h-3.5 w-3.5 text-slate-400" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : isCompany && hasSidebar ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = navSearch.trim();
                navigate(q ? `/company/jobs?search=${encodeURIComponent(q)}` : '/company/jobs');
              }}
              className="mx-4 hidden max-w-xs flex-1 items-center xl:flex"
            >
              <div className="relative w-full">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={navSearch}
                  onChange={(e) => setNavSearch(e.target.value)}
                  placeholder="Search your job posts..."
                  aria-label="Search company jobs"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-1.5 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none sm:text-sm"
                />
              </div>
            </form>
          ) : (
            !isCompany &&
            !isAdmin &&
            !hasSidebar &&
            pathname !== '/' &&
            pathname !== '/jobs' &&
            !pathname.startsWith('/login') &&
            !pathname.startsWith('/register') && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const resolved = resolveLocationAlias(navSearch);
                  navigate(resolved ? `/jobs?search=${encodeURIComponent(resolved)}` : '/jobs');
                }}
                className="mx-3 hidden max-w-xs flex-1 items-center sm:flex sm:max-w-sm"
              >
                <div className="relative w-full">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={navSearch}
                    onChange={(e) => setNavSearch(e.target.value)}
                    placeholder={isTa ? 'வேலை / நகரம் (cbe, chn)...' : 'Search jobs, cbe, chn...'}
                    aria-label="Search jobs"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:bg-white focus:outline-none sm:text-sm"
                  />
                </div>
              </form>
            )
          )}

          {/* Right controls */}
          <div className="flex items-center gap-2">
            {isLanding && (
              <div className="hidden items-center gap-6 md:flex">
                <Link
                  to="/jobs"
                  className="text-sm font-medium text-[#523324] transition-colors hover:text-[#9E1B24]"
                >
                  {isTa ? 'வேலைகள்' : 'Jobs'}
                </Link>
                <a
                  href="#locations"
                  className="text-sm font-medium text-[#523324] transition-colors hover:text-[#9E1B24]"
                >
                  {isTa ? 'மாவட்டங்கள்' : 'Districts'}
                </a>
                <a
                  href="#plans"
                  className="text-sm font-medium text-[#523324] transition-colors hover:text-[#9E1B24]"
                >
                  {isTa ? 'திட்டங்கள்' : 'Pricing'}
                </a>
              </div>
            )}

            {isAdmin && hasSidebar && (
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 md:inline-flex">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                All systems operational
              </span>
            )}

            {isCompany && hasSidebar && (
              <Link
                to="/company/jobs/create"
                className="hidden items-center gap-1.5 rounded-2xl bg-[#9E1B24] px-4 py-2 text-xs font-bold text-white shadow-[0_8px_18px_-5px_rgba(158,27,36,0.45),inset_0_3px_5px_rgba(255,255,255,0.3),inset_0_-4px_8px_rgba(74,9,13,0.45)] transition-all hover:bg-[#8A161E] active:scale-[0.98] sm:inline-flex"
              >
                + Post a Job
              </Link>
            )}

            {/* EN / தமிழ் switcher */}
            <button
              type="button"
              onClick={handleToggleLanguage}
              aria-label="Toggle language"
              className="inline-flex h-9 items-center rounded-2xl bg-[#FAF5EC] px-3.5 text-xs font-bold text-[#3D1E10] shadow-[0_6px_14px_-4px_rgba(61,30,16,0.14),inset_0_3px_5px_#FFFFFF,inset_0_-3px_6px_rgba(186,168,140,0.35)] transition-all hover:bg-[#F3ECE0] active:scale-[0.98]"
            >
              {isTa ? 'EN' : 'தமிழ்'}
            </button>

            {isLanding ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
                >
                  {isTa ? 'உள்நுழை' : 'Login'}
                </Link>
                <Link
                  to="/register"
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    isAuthenticated
                      ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      : 'bg-[#2B140A] text-white hover:bg-[#3D1E10]'
                  }`}
                >
                  {isTa ? 'பதிவு' : 'Register'}
                </Link>
                {isAuthenticated && (
                  <Link
                    to={dashboardLink}
                    className="rounded-full bg-[#2B140A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3D1E10]"
                  >
                    {isCandidate ? (isTa ? 'வேலைகள்' : 'Browse Jobs') : 'Open Dashboard'}
                  </Link>
                )}
              </div>
            ) : isAuthenticated ? (
              <>
                {/* Notification Centre trigger */}
                <div className="relative" ref={notificationRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      setNotificationOpen((prev) => !prev);
                    }}
                    aria-label="Notifications"
                    aria-expanded={notificationOpen}
                    aria-haspopup="true"
                    className="relative flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950"
                  >
                    <Bell className="h-4.5 w-4.5" />
                    {unreadCount > 0 && (
                      <span
                        key={unreadCount}
                        className="animate-badge-bounce absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white"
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

                {/* Clean circular avatar trigger with compact account popover */}
                <div className="relative" ref={accountRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationOpen(false);
                      setAccountOpen((prev) => !prev);
                    }}
                    aria-label="Account menu"
                    aria-expanded={accountOpen}
                    aria-haspopup="menu"
                    title={fullName}
                    className="flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-slate-200 transition-all hover:ring-primary-500 active:scale-95"
                  >
                    {user?.avatar || user?.companyLogo ? (
                      <img
                        src={resolveMediaUrl(user.avatar || user.companyLogo)}
                        alt={user.firstName || 'Profile'}
                        className="h-8.5 w-8.5 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                        {getInitials(user?.firstName, user?.lastName)}
                      </span>
                    )}
                  </button>

                  {accountOpen && (
                    <div
                      role="menu"
                      className="animate-dropdown-in absolute top-full right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl"
                    >
                      <div className="border-b border-slate-100 px-3 py-2.5">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {isCompany ? companyDisplay : fullName}
                        </p>
                        <p className="truncate text-xs text-slate-500">{user?.email}</p>
                      </div>

                      <div className="py-1">
                        {isCandidate ? (
                          <>
                            <Link
                              to="/candidate/profile"
                              role="menuitem"
                              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
                            >
                              <User className="h-4 w-4 text-slate-400" />
                              {isTa ? 'என் சுயவிவரம்' : 'My Profile'}
                            </Link>
                            <Link
                              to="/candidate/applications"
                              role="menuitem"
                              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
                            >
                              <FileText className="h-4 w-4 text-slate-400" />
                              {isTa ? 'விண்ணப்பங்கள்' : 'Applied Jobs'}
                            </Link>
                            <Link
                              to="/candidate/saved-jobs"
                              role="menuitem"
                              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
                            >
                              <Bookmark className="h-4 w-4 text-slate-400" />
                              {isTa ? 'சேமித்த வேலைகள்' : 'Saved Jobs'}
                            </Link>
                          </>
                        ) : isCompany ? (
                          <>
                            <Link
                              to="/company/dashboard"
                              role="menuitem"
                              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
                            >
                              <LayoutDashboard className="h-4 w-4 text-slate-400" />
                              Dashboard
                            </Link>
                            <Link
                              to="/settings/profile"
                              role="menuitem"
                              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
                            >
                              <User className="h-4 w-4 text-slate-400" />
                              Company Profile
                            </Link>
                          </>
                        ) : (
                          <Link
                            to={dashboardLink}
                            role="menuitem"
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
                          >
                            <LayoutDashboard className="h-4 w-4 text-slate-400" />
                            Dashboard
                          </Link>
                        )}
                        <Link
                          to="/settings/account"
                          role="menuitem"
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
                        >
                          <Settings className="h-4 w-4 text-slate-400" />
                          {isTa ? 'அமைப்புகள்' : 'Settings'}
                        </Link>
                      </div>

                      <div className="border-t border-slate-100 pt-1">
                        <button
                          type="button"
                          onClick={handleLogout}
                          role="menuitem"
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50"
                        >
                          <LogOut className="h-4 w-4" />
                          {isTa ? 'வெளியேறு' : 'Log out'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
                >
                  {isTa ? 'உள்நுழை' : 'Login'}
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
                >
                  {isTa ? 'பதிவு' : 'Register'}
                </Link>
              </div>
            )}

            {/* Mobile hamburger (guests on non-landing pages) */}
            {!isAuthenticated && !isLanding && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-menu"
                className="rounded-xl p-2 text-slate-600 transition-colors hover:bg-slate-100 md:hidden"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            )}
          </div>
        </nav>
      </header>

      {/* Guest Mobile Drawer */}
      {mobileMenuOpen && !isAuthenticated && (
        <>
          <div
            className="animate-backdrop-in fixed inset-0 top-16 z-50 bg-black/30 md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div
            id="mobile-menu"
            className="animate-slide-in-right fixed top-16 right-0 bottom-0 z-50 w-72 overflow-y-auto border-l border-slate-200 bg-white p-4 shadow-xl md:hidden"
          >
            <div className="flex flex-col gap-1">
              <Link
                to="/jobs"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                {isTa ? 'வேலைகள் தேடு' : 'Find Jobs'}
              </Link>
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                {isTa ? 'முகப்பு' : 'About ThiranJobs'}
              </Link>
              <div className="my-2 border-t border-slate-200" />
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                {isTa ? 'உள்நுழை' : 'Login'}
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl bg-primary-600 px-3 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-700"
              >
                {isTa ? 'பதிவு' : 'Register'}
              </Link>
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default Navbar;
