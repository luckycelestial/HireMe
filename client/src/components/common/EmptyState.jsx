import { Link } from 'react-router-dom';
import { Inbox } from 'lucide-react';

const EmptyState = ({ icon: Icon = Inbox, title, description, actionLabel, actionHref, onAction }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
      <Icon className="h-7 w-7" />
    </div>

    <h3 className="mb-1 text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>

    {description && (
      <p className="mb-5 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>
    )}

    {actionLabel && (actionHref || onAction) && (
      actionHref ? (
        <Link
          to={actionHref}
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-slate-800 active:scale-[0.98] dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
        >
          {actionLabel}
        </Link>
      ) : (
        <button
          onClick={onAction}
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-slate-800 active:scale-[0.98] dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
        >
          {actionLabel}
        </button>
      )
    )}
  </div>
);

export default EmptyState;
