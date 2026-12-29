import { useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { usePreferences } from '../../hooks/usePreferences';
import NotificationItem from './NotificationItem';

const NotificationDropdown = ({ isOpen, onClose }) => {
  const { notifications, unreadCount, refreshNotifications, markOneAsRead, markAllRead } =
    useNotifications();
  const { language } = usePreferences();
  const isTa = language === 'ta';

  useEffect(() => {
    if (isOpen) {
      refreshNotifications();
    }
  }, [isOpen, refreshNotifications]);

  if (!isOpen) return null;

  return (
    <div
      role="region"
      aria-label="Notifications"
      className="animate-dropdown-in absolute top-full right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xl sm:w-96"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            {isTa ? 'அறிவிப்புகள்' : 'Notifications'}
          </h3>
          {unreadCount > 0 && (
            <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-700 tabular-nums">
              {unreadCount} {isTa ? 'புதியது' : 'new'}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="flex items-center gap-1 text-xs font-semibold text-primary-600 transition-colors hover:text-primary-700"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            {isTa ? 'அனைத்தையும் படித்ததாகக் குறி' : 'Mark all read'}
          </button>
        )}
      </div>

      {/* Notification list */}
      <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
        {notifications.length > 0 ? (
          notifications.map((notification) => (
            <div key={notification._id} onClick={onClose}>
              <NotificationItem
                notification={notification}
                onRead={markOneAsRead}
              />
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Bell className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {isTa ? 'புதிய அறிவிப்புகள் இல்லை' : 'You are all caught up'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {isTa
                ? 'விண்ணப்ப நிலை மாற்றங்கள் மற்றும் முக்கிய செய்திகள் இங்கே தோன்றும்.'
                : 'Application status updates and important account alerts will appear here.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationDropdown;
