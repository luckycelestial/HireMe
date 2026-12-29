import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  FileText,
  Clock,
  PlusCircle,
  ArrowRight,
  AlertTriangle,
  MapPin,
  Phone,
  Users,
  BarChart3,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import * as userService from '../../api/userService';
import StatusBadge from '../../components/common/StatusBadge';
import { getInitials, hasValidAdAccess, resolveMediaUrl } from '../../utils/helpers';
import { EXPERIENCE_LEVELS } from '../../utils/constants';

const STATUS_SEGMENT_STYLE = {
  pending: { bg: 'bg-amber-500', pill: 'bg-amber-50 text-amber-800 border-amber-200', label: 'Pending' },
  reviewed: { bg: 'bg-teal-600', pill: 'bg-teal-50 text-teal-800 border-teal-200', label: 'Reviewed' },
  shortlisted: { bg: 'bg-blue-600', pill: 'bg-blue-50 text-blue-800 border-blue-200', label: 'Shortlisted' },
  interviewed: { bg: 'bg-indigo-600', pill: 'bg-indigo-50 text-indigo-800 border-indigo-200', label: 'Interviewed' },
  offered: { bg: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-800 border-emerald-200', label: 'Offered' },
  hired: { bg: 'bg-emerald-700', pill: 'bg-emerald-50 text-emerald-900 border-emerald-200', label: 'Hired' },
  rejected: { bg: 'bg-rose-400', pill: 'bg-rose-50 text-rose-800 border-rose-200', label: 'Rejected' },
};

const AVATAR_TONES = [
  'bg-blue-100 text-blue-800',
  'bg-teal-100 text-teal-800',
  'bg-amber-100 text-amber-800',
  'bg-indigo-100 text-indigo-800',
  'bg-emerald-100 text-emerald-800',
];

const DashboardSkeleton = () => (
  <div className="animate-pulse space-y-6">
    <div className="space-y-2">
      <div className="h-7 w-72 rounded bg-slate-200" />
      <div className="h-4 w-56 rounded bg-slate-200" />
    </div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-32 rounded-2xl border border-slate-200 bg-white p-5" />
      ))}
    </div>
    <div className="h-40 rounded-2xl border border-slate-200 bg-white p-6" />
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="h-80 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7" />
      <div className="h-80 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5" />
    </div>
  </div>
);

const ApplicationOverview = ({ statusDistribution }) => {
  const total = useMemo(
    () => Object.values(statusDistribution).reduce((sum, val) => sum + val, 0),
    [statusDistribution],
  );

  const segments = Object.entries(STATUS_SEGMENT_STYLE)
    .filter(([status]) => statusDistribution[status] > 0)
    .map(([status, config]) => ({
      status,
      count: statusDistribution[status],
      percentage: total > 0 ? ((statusDistribution[status] / total) * 100).toFixed(1) : '0.0',
      ...config,
    }));

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-950">Application Pipeline Overview</h2>
          <p className="text-xs text-slate-500">Real-time stage distribution across all job listings</p>
        </div>
        <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold tabular-nums text-slate-700">
          {total} total applicants
        </span>
      </div>

      {total === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
          <p className="text-sm font-medium text-slate-600">
            No applications received yet. Publish a job opening to start building your pipeline.
          </p>
        </div>
      ) : (
        <>
          <div className="flex h-4 w-full overflow-hidden rounded-full bg-slate-100 p-0.5">
            {segments.map(({ status, percentage, bg, label }) => (
              <div
                key={status}
                className={`${bg} first:rounded-l-full last:rounded-r-full transition-all duration-500`}
                style={{ width: `${percentage}%` }}
                title={`${label}: ${percentage}%`}
              />
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {segments.map(({ status, count, percentage, bg, pill, label }) => (
              <span
                key={status}
                className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-semibold ${pill}`}
              >
                <span className={`h-2 w-2 rounded-full ${bg}`} />
                <span>{label}</span>
                <span className="tabular-nums opacity-85">
                  {count} ({percentage}%)
                </span>
              </span>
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
    <section className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-7">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-950">Recent Applications</h2>
          <p className="text-xs text-slate-500">Latest candidates who applied to your openings</p>
        </div>
        <Link
          to="/company/applicants"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-blue-700 transition-colors hover:bg-blue-50"
        >
          Manage All
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {!applications?.length ? (
        <div className="my-auto rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center">
          <p className="text-sm font-medium text-slate-600">No applications received yet.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {applications.map((app, idx) => {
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

            return (
              <div
                key={app._id}
                className="flex flex-col justify-between gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {candidate.avatar ? (
                    <img
                      src={resolveMediaUrl(candidate.avatar)}
                      alt={fullName}
                      className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        AVATAR_TONES[idx % AVATAR_TONES.length]
                      }`}
                    >
                      {getInitials(candidate.firstName, candidate.lastName)}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-slate-950">{fullName}</p>
                      <StatusBadge status={app.status} size="sm" />
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-slate-600">
                      {app.job?.title || 'Job Opening'}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2.5 text-[11px] text-slate-500">
                      {jobLoc && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {jobLoc}
                        </span>
                      )}
                      {expLabel && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                          {expLabel}
                        </span>
                      )}
                      <span>
                        {new Date(app.createdAt).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {candidate.phone && (
                    <a
                      href={`tel:${candidate.phone}`}
                      className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-emerald-50 px-2.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                    >
                      <Phone className="h-3 w-3" />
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
                    className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-700 disabled:opacity-50"
                  >
                    Review
                    <ExternalLink className="h-3 w-3" />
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

  return (
    <section className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-5">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-950">Monthly Volume</h2>
          <p className="text-xs text-slate-500">Applications trend across recent months</p>
        </div>
        <Link
          to="/company/analytics"
          className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
        >
          Analytics
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {!monthlyData?.length ? (
        <div className="my-auto rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center">
          <p className="text-sm text-slate-500">Monthly chart appears once applications arrive.</p>
        </div>
      ) : (
        <div className="mt-auto flex h-52 items-end gap-2.5 border-b border-slate-200 pt-6 pb-2">
          {monthlyData.map((item, idx) => {
            const pct = Math.max((item.count / maxCount) * 100, 6);
            const label = item.month || item.label || `#${idx + 1}`;
            return (
              <div
                key={label}
                className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5"
              >
                <span className="text-[11px] font-bold tabular-nums text-slate-600 opacity-85 group-hover:text-blue-700 group-hover:opacity-100">
                  {item.count}
                </span>
                <div className="flex w-full flex-1 items-end rounded-t-lg bg-slate-50/70">
                  <div
                    className="w-full rounded-t-lg bg-linear-to-t from-blue-700 to-blue-500 transition-all duration-500 group-hover:from-blue-800 group-hover:to-blue-600"
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="truncate text-[11px] font-medium text-slate-500">{label}</span>
              </div>
            );
          })}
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
      {/* Header Welcome */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Welcome back, {companyName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {formattedDate} • Local hiring overview for your team
          </p>
        </div>

        <Link
          to="/company/jobs/create"
          className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 sm:self-auto"
        >
          <PlusCircle className="h-4.5 w-4.5" />
          Post a New Job
        </Link>
      </div>

      {/* Ad Access Alert */}
      {!hasValidAdAccess(user) && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-sm font-bold text-amber-950">Ad Posting Access Inactive</p>
              <p className="text-xs text-amber-800">
                Complete employer verification/payment with Admin to unlock publishing new local jobs.
              </p>
            </div>
          </div>
          <Link
            to="/company/jobs/create"
            className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-center text-xs font-bold text-white hover:bg-amber-700"
          >
            View Activation Steps
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-linear-to-br from-white to-blue-50/40 p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">Total Jobs</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-950">{totalJobs}</p>
              <span className="mt-2 inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                All postings
              </span>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
              <Briefcase className="h-5 w-5" />
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-linear-to-br from-white to-emerald-50/40 p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">Active Listings</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-950">{activeJobs}</p>
              <span className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                <span className="relative flex h-2 w-2">
                  {activeJobs > 0 && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  )}
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
                </span>
                {activeJobs > 0 ? `${activeJobs} Live Now` : 'None Live'}
              </span>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-linear-to-br from-white to-teal-50/40 p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                Total Applicants
              </p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-950">
                {totalApplications}
              </p>
              <span className="mt-2 inline-flex items-center rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                Across {totalJobs} jobs
              </span>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
              <FileText className="h-5 w-5" />
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-linear-to-br from-white to-amber-50/50 p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                Pending Review
              </p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-950">
                {pendingApplications}
              </p>
              <span
                className={`mt-2 inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold ${
                  pendingApplications > 0
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {pendingApplications > 0 ? 'Requires action' : 'All caught up'}
              </span>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
              <Clock className="h-5 w-5" />
            </span>
          </div>
        </div>
      </div>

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
          className="group flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <Briefcase className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-950 group-hover:text-blue-700">
              Manage My Jobs
            </p>
            <p className="text-xs text-slate-500">Edit, pause, or inspect openings</p>
          </div>
        </Link>

        <Link
          to="/company/applicants"
          className="group flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all hover:border-teal-300 hover:shadow-md"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Users className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-950 group-hover:text-teal-700">
              Review Applicants
            </p>
            <p className="text-xs text-slate-500">Call, shortlist, or schedule interviews</p>
          </div>
        </Link>

        <Link
          to="/company/analytics"
          className="group flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <BarChart3 className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-950 group-hover:text-indigo-700">
              Hiring Analytics
            </p>
            <p className="text-xs text-slate-500">Conversion funnel &amp; skills demand</p>
          </div>
        </Link>
      </div>
    </div>
  );
};

export default CompanyDashboard;
