const SkeletonCardItem = () => (
  <div className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
    {/* Identity header */}
    <div className="mb-3.5 flex items-center gap-3">
      <div className="h-11 w-11 shrink-0 rounded-xl bg-slate-200/80 dark:bg-slate-800" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-3/4 rounded-md bg-slate-200/80 dark:bg-slate-800" />
        <div className="h-3 w-1/2 rounded-md bg-slate-100 dark:bg-slate-800/70" />
      </div>
    </div>

    {/* Salary & context */}
    <div className="mb-3.5 flex items-center justify-between">
      <div className="h-5 w-36 rounded-md bg-slate-200/80 dark:bg-slate-800" />
      <div className="h-3.5 w-20 rounded-md bg-slate-100 dark:bg-slate-800/70" />
    </div>

    {/* 3-col hairline info bar */}
    <div className="mb-3.5 grid grid-cols-3 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/50">
      <div className="space-y-1.5">
        <div className="mx-auto h-4 w-4 rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="mx-auto h-3 w-14 rounded bg-slate-200 dark:bg-slate-700" />
      </div>
      <div className="space-y-1.5">
        <div className="mx-auto h-4 w-4 rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="mx-auto h-3 w-14 rounded bg-slate-200 dark:bg-slate-700" />
      </div>
      <div className="space-y-1.5">
        <div className="mx-auto h-4 w-4 rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="mx-auto h-3 w-14 rounded bg-slate-200 dark:bg-slate-700" />
      </div>
    </div>

    {/* Actions */}
    <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
      <div className="h-10 rounded-xl bg-slate-200/80 dark:bg-slate-800" />
      <div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
    </div>
  </div>
);

const SkeletonCard = ({ count = 1 }) => (
  <>
    {Array.from({ length: count }, (_, i) => (
      <SkeletonCardItem key={i} />
    ))}
  </>
);

export default SkeletonCard;
