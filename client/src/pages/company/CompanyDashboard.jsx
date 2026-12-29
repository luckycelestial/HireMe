import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  ArrowRight,
  AlertTriangle,
  MapPin,
  Phone,
  Users,
  BarChart3,
  ArrowUpRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import * as userService from '../../api/userService';
import { getInitials, hasValidAdAccess, resolveMediaUrl } from '../../utils/helpers';
import { EXPERIENCE_LEVELS } from '../../utils/constants';

const STATUS_STAGE = {
  pending: {
    bar: 'bg-[#C27D38]',
    dot: 'bg-[#C27D38]',
    pill: 'border-amber-200/90 bg-amber-50 text-amber-800',
    avatar: 'border-amber-200/80 bg-amber-50 text-amber-900',
    label: 'Pending',
  },
  reviewed: {
    bar: 'bg-[#4E7A65]',
    dot: 'bg-[#4E7A65]',
    pill: 'border-emerald-200/90 bg-emerald-50 text-emerald-800',
    avatar: 'border-emerald-200/80 bg-emerald-50 text-emerald-900',
    label: 'Reviewed',
  },
  shortlisted: {
    bar: 'bg-primary-600',
    dot: 'bg-primary-600',
    pill: 'border-primary-200/90 bg-primary-50 text-primary-700',
    avatar: 'border-primary-200/80 bg-primary-50 text-primary-800',
    label: 'Shortlisted',
  },
  interviewed: {
    bar: 'bg-slate-800',
    dot: 'bg-slate-800',
    pill: 'border-slate-300 bg-slate-100 text-slate-800',
    avatar: 'border-slate-300 bg-slate-100 text-slate-800',
    label: 'Interviewed',
  },
  offered: {
    bar: 'bg-emerald-600',
    dot: 'bg-emerald-600',
    pill: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    avatar: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    label: 'Offered',
  },
  hired: {
    bar: 'bg-emerald-700',
    dot: 'bg-emerald-700',
    pill: 'border-emerald-300 bg-emerald-100 text-emerald-900',
    avatar: 'border-emerald-300 bg-emerald-100 text-emerald-900',
    label: 'Hired',
  },
  rejected: {
    bar: 'bg-slate-300',
    dot: 'bg-slate-400',
    pill: 'border-slate-200 bg-slate-100 text-slate-600',
    avatar: 'border-slate-200 bg-slate-100 text-slate-600',
    label: 'Rejected',
  },
};

const DashboardSkeleton = () => (
  <div className="animate-pulse space-y-6">
    <div className="space-y-2">
      <div className="h-8 w-80 rounded bg-slate-200" />
      <div className="h-4 w-56 rounded bg-slate-200" />
    </div>
    <div className="h-28 rounded-xl border border-slate-200 bg-white" />
    <div className="h-32 rounded-xl border border-slate-200 bg-white" />
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="h-80 rounded-xl border border-slate-200 bg-white lg:col-span-7" />
      <div className="h-80 rounded-xl border border-slate-200 bg-white lg:col-span-5" />
    </div>
  </div>
);

const ApplicationOverview = ({ statusDistribution }) => {
  const total = useMemo(
    () => Object.values(statusDistribution).reduce((sum, val) => sum + val, 0),
    [statusDistribution],
  );

  const segments = Object.entries(STATUS_STAGE)
    .filter(([status]) => statusDistribution[status] > 0)
    .map(([status, config]) => ({
      status,
      count: statusDistribution[status],
      percentage: total > 0 ? ((statusDistribution[status] / total) * 100).toFixed(0) : '0',
      ...config,
    }));

  return (
    <section className="rounded-xl border border-slate-200/90 bg-white p-6 sm:p-7">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-950">
            Application Pipeline
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Stage distribution across all active openings
          </p>
        </div>
        <span className="text-sm font-semibold tabular-nums text-slate-700">
          {total} {total === 1 ? 'applicant' : 'applicants'}
        </span>
      </div>

      {total === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
          <p className="text-sm text-slate-500">
            No applications received yet. Publish a job opening to start building your pipeline.
          </p>
        </div>
      ) : (
        <>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
            {segments.map(({ status, percentage, bar, label }) => (
              <div
                key={status}
                className={`${bar} transition-all duration-500`}
                style={{ width: `${percentage}%` }}
                title={`${label}: ${percentage}%`}
              />
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-2">
            {segments.map(({ status, count, percentage, dot, label }) => (
              <div key={status} className="inline-flex items-center gap-2 text-sm">
                <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
                <span className="font-medium text-slate-700">{label}</span>
                <span className="font-semibold tabular-nums text-slate-950">{count}</span>
                <span className="tabular-nums text-slate-400">({percentage}%)</span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
};

const RecentApplicationsCard = ({ applications }) => {
  const navigate = useNavigate();

  return (
    <section className="flex flex-col rounded-xl border border-slate-200/90 bg-white lg:col-span-7">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 px-6 py-5">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-950">
            Recent Applications
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">Latest candidates for your openings</p>
        </div>
        <Link
          to="/company/applicants"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 transition-colors hover:text-primary-900"
        >
          Manage all
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {!applications?.length ? (
        <div className="my-auto p-10 text-center">
          <p className="text-sm text-slate-500">No applications received yet.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200/60">
          {applications.map((app) => {
            const candidate = app.candidate || {};
            const fullName =
              `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim() || 'Candidate';
            const expLabel =
              EXPERIENCE_LEVELS.find((l) => l.value === candidate.experience)?.label ||
              candidate.experience;
            const jobLoc =
              app.job?.city && app.job?.district
                ? `${app.job.city}, ${app.job.district}`
                : app.job?.district || app.job?.location || candidate.location;
            const stage = STATUS_STAGE[app.status] || {
              dot: 'bg-slate-400',
              pill: 'border-slate-200 bg-slate-100 text-slate-600',
              avatar: 'border-slate-200 bg-slate-100 text-slate-700',
              label: app.status || 'Pending',
            };
            const appliedDate = new Date(app.createdAt).toLocaleDateString('en-IN', {
              month: 'short',
              day: 'numeric',
            });

            return (
              <div
                key={app._id}
                className="flex flex-col justify-between gap-3 px-6 py-4 transition-colors hover:bg-slate-50/60 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-4">
                  {candidate.avatar ? (
                    <img
                      src={resolveMediaUrl(candidate.avatar)}
                      alt={fullName}
                      className="h-11 w-11 shrink-0 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${stage.avatar}`}
                    >
                      {getInitials(candidate.firstName, candidate.lastName)}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="truncate text-[15px] font-bold text-slate-950">{fullName}</p>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${stage.pill}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${stage.dot}`} />
                        {stage.label}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-sm font-medium text-slate-700">
                      {app.job?.title || 'Job Opening'}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      {jobLoc && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          {jobLoc}
                        </span>
                      )}
                      {expLabel && <span>· {expLabel}</span>}
                      <span>· {appliedDate}</span>
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {candidate.phone && (
                    <a
                      href={`tel:${candidate.phone}`}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      Call
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={!app.job?._id}
                    onClick={() =>
                      app.job?._id &&
                      navigate(`/company/jobs/${app.job._id}/applications`, {
                        state: { jobTitle: app.job?.title },
                      })
                    }
                    className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-slate-900 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700 disabled:opacity-50"
                  >
                    Review
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

const MonthlyApplicationsChart = ({ monthlyData }) => {
  const maxCount = monthlyData?.length ? Math.max(...monthlyData.map((m) => m.count), 1) : 1;
  const totalVol = monthlyData?.reduce((sum, m) => sum + (m.count || 0), 0) || 0;
  const peakItem = monthlyData?.reduce(
    (best, cur) => (cur.count > (best?.count ?? -1) ? cur : best),
    null,
  );

  return (
    <section className="flex flex-col rounded-xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-7 lg:col-span-5">
      <div className="mb-4 flex items-baseline justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-950">Monthly Volume</h2>
          <p className="mt-0.5 text-sm text-slate-500">Applications across recent months</p>
        </div>
        <Link
          to="/company/analytics"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:text-primary-900"
        >
          Analytics
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {monthlyData?.length > 0 && (
        <div className="mb-2 flex items-center gap-6 rounded-lg border border-slate-200/70 bg-slate-50/70 px-4 py-2.5 text-xs">
          <div>
            <span className="text-slate-500">6-month total: </span>
            <span className="font-bold tabular-nums text-slate-950">{totalVol}</span>
          </div>
          {peakItem && (
            <div>
              <span className="text-slate-500">Peak: </span>
              <span className="font-bold tabular-nums text-primary-700">
                {peakItem.count} ({peakItem.month || peakItem.label})
              </span>
            </div>
          )}
        </div>
      )}

      {!monthlyData?.length ? (
        <div className="my-auto rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center">
          <p className="text-sm text-slate-500">Monthly chart appears once applications arrive.</p>
        </div>
      ) : (
        <div className="relative mt-auto pt-4">
          {/* Subtle horizontal guide lines */}
          <div className="pointer-events-none absolute inset-x-0 top-4 bottom-9 flex flex-col justify-between">
            <div className="border-t border-dashed border-slate-200/70" />
            <div className="border-t border-dashed border-slate-200/70" />
            <div className="border-t border-slate-200" />
          </div>

          <div className="relative flex h-52 items-end justify-between gap-2 pb-1">
            {monthlyData.map((item, idx) => {
              const hasValue = item.count > 0;
              const pct = hasValue ? Math.max((item.count / maxCount) * 100, 10) : 0;
              const label = item.month || item.label || `#${idx + 1}`;
              return (
                <div
                  key={label}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      hasValue ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                  <div className="flex w-full flex-1 items-end justify-center">
                    {hasValue ? (
                      <div
                        className="w-9 rounded-t-md bg-primary-600 transition-all duration-500 group-hover:bg-primary-700 sm:w-10"
                        style={{ height: `${pct}%` }}
                      />
                    ) : (
                      <div className="h-[2px] w-9 rounded-full bg-slate-200 sm:w-10" />
                    )}
                  </div>
                  <span className="truncate text-xs font-medium text-slate-500">{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

const CompanyDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const companyName =
    user?.companyName?.trim() ||
    `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim();

  const formattedDate = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        const response = await userService.getCompanyDashboardStats();
        setStats(response?.data || response);
      } catch (error) {
        toast.error(error.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardStats();
  }, []);

  if (loading) return <DashboardSkeleton />;

  const {
    totalJobs = 0,
    activeJobs = 0,
    totalApplications = 0,
    pendingApplications = 0,
    statusBreakdown = {},
    statusDistribution = statusBreakdown,
    recentApplications = [],
    applicationsByMonth = [],
    monthlyApplications = applicationsByMonth,
  } = stats || {};

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            {formattedDate}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Welcome back, {companyName}
          </h1>
        </div>
        <Link
          to="/company/applicants"
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-primary-200 bg-primary-50 px-3.5 py-2 text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-100 sm:self-auto"
        >
          Review {pendingApplications} pending {pendingApplications === 1 ? 'applicant' : 'applicants'}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Ad Access Alert */}
      {!hasValidAdAccess(user) && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-300/70 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-700" />
            <div>
              <p className="text-sm font-semibold text-amber-950">Ad Posting Access Inactive</p>
              <p className="text-xs text-amber-800">
                Complete employer verification/payment with Admin to unlock publishing new local jobs.
              </p>
            </div>
          </div>
          <Link
            to="/company/jobs/create"
            className="shrink-0 rounded-lg bg-amber-700 px-3.5 py-2 text-center text-xs font-semibold text-white hover:bg-amber-800"
          >
            View Activation Steps
          </Link>
        </div>
      )}

      {/* KPI Cards with Clear Focal Hierarchy */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Total Jobs
          </p>
          <p className="mt-2.5 text-4xl font-extrabold tracking-tight tabular-nums text-slate-950">
            {totalJobs}
          </p>
          <p className="mt-2 text-sm text-slate-500">All posted openings</p>
        </div>

        <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Active Listings
          </p>
          <p className="mt-2.5 text-4xl font-extrabold tracking-tight tabular-nums text-slate-950">
            {activeJobs}
          </p>
          <p className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-emerald-700">
            <span
              className={`h-2 w-2 rounded-full ${
                activeJobs > 0 ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            />
            {activeJobs > 0 ? `${activeJobs} live now` : 'None live'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Total Applicants
          </p>
          <p className="mt-2.5 text-4xl font-extrabold tracking-tight tabular-nums text-slate-950">
            {totalApplications}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Across {totalJobs} {totalJobs === 1 ? 'opening' : 'openings'}
          </p>
        </div>

        <Link
          to="/company/applicants"
          className={`group rounded-xl p-5 shadow-xs transition-all sm:p-6 ${
            pendingApplications > 0
              ? 'bg-linear-to-br from-primary-600 to-primary-800 text-white hover:shadow-md'
              : 'border border-slate-200/90 bg-white text-slate-950'
          }`}
        >
          <p
            className={`text-xs font-semibold tracking-wider uppercase ${
              pendingApplications > 0 ? 'text-primary-100' : 'text-slate-500'
            }`}
          >
            Pending Review
          </p>
          <p className="mt-2.5 text-4xl font-extrabold tracking-tight tabular-nums">
            {pendingApplications}
          </p>
          <p
            className={`mt-2 inline-flex items-center gap-1 text-sm font-medium ${
              pendingApplications > 0 ? 'text-primary-100 group-hover:text-white' : 'text-slate-500'
            }`}
          >
            {pendingApplications > 0 ? 'Awaiting your decision' : 'All caught up'}
            {pendingApplications > 0 && <ArrowRight className="h-3.5 w-3.5" />}
          </p>
        </Link>
      </section>

      {/* Pipeline Overview */}
      <ApplicationOverview statusDistribution={statusDistribution} />

      {/* Recent Applications & Monthly Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <RecentApplicationsCard applications={recentApplications} />
        <MonthlyApplicationsChart monthlyData={monthlyApplications} />
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          to="/company/jobs"
          className="group flex items-center justify-between rounded-xl border border-slate-200/90 bg-white px-6 py-5 transition-colors hover:border-primary-300"
        >
          <div className="flex items-center gap-4">
            <Briefcase className="h-5 w-5 shrink-0 text-slate-500 transition-colors group-hover:text-primary-700" />
            <div>
              <p className="text-base font-semibold text-slate-950 group-hover:text-primary-700">
                Manage My Jobs
              </p>
              <p className="text-sm text-slate-500">Edit, pause, or inspect openings</p>
            </div>
          </div>
          <ArrowRight className="h-4.5 w-4.5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-primary-600" />
        </Link>

        <Link
          to="/company/applicants"
          className="group flex items-center justify-between rounded-xl border border-slate-200/90 bg-white px-6 py-5 transition-colors hover:border-primary-300"
        >
          <div className="flex items-center gap-4">
            <Users className="h-5 w-5 shrink-0 text-slate-500 transition-colors group-hover:text-primary-700" />
            <div>
              <p className="text-base font-semibold text-slate-950 group-hover:text-primary-700">
                Review Applicants
              </p>
              <p className="text-sm text-slate-500">Call, shortlist, or schedule interviews</p>
            </div>
          </div>
          <ArrowRight className="h-4.5 w-4.5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-primary-600" />
        </Link>

        <Link
          to="/company/analytics"
          className="group flex items-center justify-between rounded-xl border border-slate-200/90 bg-white px-6 py-5 transition-colors hover:border-primary-300"
        >
          <div className="flex items-center gap-4">
            <BarChart3 className="h-5 w-5 shrink-0 text-slate-500 transition-colors group-hover:text-primary-700" />
            <div>
              <p className="text-base font-semibold text-slate-950 group-hover:text-primary-700">
                Hiring Analytics
              </p>
              <p className="text-sm text-slate-500">Conversion funnel &amp; skills demand</p>
            </div>
          </div>
          <ArrowRight className="h-4.5 w-4.5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-primary-600" />
        </Link>
      </div>
    </div>
  );
};

export default CompanyDashboard;
