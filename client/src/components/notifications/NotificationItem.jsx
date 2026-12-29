import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  FileText,
  CheckCircle,
  XCircle,
  Bell,
  MessageSquare,
  Star,
} from 'lucide-react';
import { formatRelativeDate } from '../../utils/formatDate';

const ICON_MAP = {
  new_application: { icon: FileText, className: 'text-primary-600 bg-primary-50' },
  status_update: { icon: CheckCircle, className: 'text-emerald-600 bg-emerald-50' },
  job_deactivated: { icon: XCircle, className: 'text-rose-600 bg-rose-50' },
  application_withdrawn: { icon: Briefcase, className: 'text-slate-600 bg-slate-100' },
  account_update: { icon: Star, className: 'text-amber-600 bg-amber-50' },
  system: { icon: MessageSquare, className: 'text-indigo-600 bg-indigo-50' },
};

const DEFAULT_ICON = { icon: Bell, className: 'text-slate-500 bg-slate-100 dark:bg-slate-700' };

const NotificationItem = ({ notification, onRead }) => {
  const navigate = useNavigate();
  const { icon: Icon, className: iconClassName } = ICON_MAP[notification.type] || DEFAULT_ICON;

  const handleClick = () => {
    if (!notification.isRead) {
      onRead(notification._id);
    }
    if (notification.link) {
      navigate(notification.link);
    }
  };

  return (
    <button
      onClick={handleClick}
      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50 ${
        !notification.isRead ? 'bg-primary-50/50 dark:bg-primary-950/10' : ''
      }`}
    >
      <div className={`mt-0.5 shrink-0 rounded-full p-2 ${iconClassName}`}>
        <Icon className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-900 dark:text-white">
          {notification.title}
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
          {notification.message}
        </p>
        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
          {formatRelativeDate(notification.createdAt)}
        </p>
      </div>

      {!notification.isRead && (
        <div className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary-500" />
      )}
    </button>
  );
};

export default NotificationItem;
