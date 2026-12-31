import { useState, useCallback } from 'react';
import { Bell } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import * as authService from '../../api/authService';
import ToggleSwitch from '../../components/common/ToggleSwitch';

const NOTIFICATION_SETTINGS = [
  {
    key: 'emailOnApplication',
    label: 'New Applications',
    description: 'Receive email when someone applies to your job listing',
    roles: ['company'],
  },
  {
    key: 'emailOnStatusChange',
    label: 'Application Status Updates',
    description: 'Receive alerts when an employer updates your application status',
    roles: ['candidate'],
  },
  {
    key: 'emailOnNewJob',
    label: 'Local Job Alerts',
    description: 'Receive email alerts for openings matching your skills and district',
    roles: ['candidate'],
  },
  {
    key: 'inAppNotifications',
    label: 'In-App Notifications',
    description: 'Show notification bell badge and dropdown updates in ThiranJobs',
    roles: ['company', 'candidate', 'admin'],
  },
];

const DEFAULT_PREFS = {
  emailOnApplication: true,
  emailOnStatusChange: true,
  emailOnNewJob: false,
  inAppNotifications: true,
};

const NotificationSettingsPage = () => {
  const { user, updateUser } = useAuth();
  const { language } = usePreferences();
  const isTa = language === 'ta';

  const [prefs, setPrefs] = useState(() => ({
    ...DEFAULT_PREFS,
    ...(user?.notificationPrefs || {}),
  }));
  const [savingKey, setSavingKey] = useState(null);

  const visibleSettings = NOTIFICATION_SETTINGS.filter((s) =>
    s.roles.includes(user?.role),
  );

  const handleToggle = useCallback(
    async (key, newValue) => {
      const prevPrefs = { ...prefs };
      const updatedPrefs = { ...prefs, [key]: newValue };

      setPrefs(updatedPrefs);
      setSavingKey(key);

      try {
        const res = await authService.updateProfile({
          notificationPrefs: updatedPrefs,
        });
        const updatedUser = res?.data?.user || res?.user;
        if (updatedUser) updateUser(updatedUser);
        toast.success('Notification preference saved');
      } catch (err) {
        setPrefs(prevPrefs);
        toast.error(err?.response?.data?.message || 'Failed to save preferences.');
      } finally {
        setSavingKey(null);
      }
    },
    [prefs, updateUser],
  );

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-950">
            <Bell className="h-4.5 w-4.5 text-primary-600" />
            <span>{isTa ? 'அறிவிப்பு அமைப்புகள்' : 'Notification Preferences'}</span>
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {isTa
              ? 'மாற்றங்கள் உடனடியாகச் சேமிக்கப்படும்.'
              : 'Changes are saved automatically.'}
          </p>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {visibleSettings.map(({ key, label, description }) => (
          <div key={key} className="py-4 first:pt-0 last:pb-0">
            <ToggleSwitch
              checked={!!prefs[key]}
              onChange={(val) => handleToggle(key, val)}
              disabled={savingKey === key}
              label={label}
              description={description}
            />
          </div>
        ))}
      </div>

      {visibleSettings.length === 0 && (
        <p className="text-sm text-slate-500">
          No notification settings available for your role.
        </p>
      )}
    </section>
  );
};

export default NotificationSettingsPage;
