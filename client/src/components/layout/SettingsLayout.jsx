import { NavLink, Outlet, useLocation } from 'react-router-dom';
import ErrorBoundary from '../common/ErrorBoundary';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import { User, Settings } from 'lucide-react';

const tabLinkClass = ({ isActive }) =>
  `flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
    isActive
      ? 'bg-primary-50 text-primary-700'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;

const SettingsLayout = () => {
  const { pathname } = useLocation();
  const { isCandidate } = useAuth();
  const { language } = usePreferences();
  const isTa = language === 'ta';

  const isProfilePage = pathname.startsWith('/settings/profile');

  // Candidates manage their resume & work profile under My Profile (/candidate/profile),
  // so Settings (/settings/account) remains dedicated purely to account & preferences.
  const tabs = isCandidate
    ? [
        { path: '/settings/account', label: isTa ? 'கணக்கு & அமைப்புகள்' : 'Account, Language & Alerts', icon: Settings },
        { path: '/candidate/profile', label: isTa ? 'என் சுயவிவரம்' : 'My Profile', icon: User },
      ]
    : [
        { path: '/settings/profile', label: isTa ? 'சுயவிவரம்' : 'Profile', icon: User },
        { path: '/settings/account', label: isTa ? 'கணக்கு & அறிவிப்புகள்' : 'Account & Notifications', icon: Settings },
      ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
          {isProfilePage ? (isTa ? 'சுயவிவரம்' : 'Profile') : (isTa ? 'அமைப்புகள்' : 'Settings')}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isProfilePage
            ? isTa
              ? 'உங்கள் தனிப்பட்ட மற்றும் நிறுவன விவரங்களைப் புதுப்பிக்கவும்.'
              : 'Update your personal or company details.'
            : isTa
              ? 'மொழி, கடவுச்சொல் மற்றும் அறிவிப்பு விருப்பங்களை நிர்வகிக்கவும்.'
              : 'Manage your account security, language, and notification preferences.'}
        </p>
      </div>

      {/* Tabs */}
      <nav
        className="mb-7 flex flex-wrap gap-2 border-b border-slate-200 pb-4"
        aria-label="Settings navigation"
      >
        {tabs.map(({ path, label, icon: Icon }) => (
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
