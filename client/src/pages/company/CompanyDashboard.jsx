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
    bar: 'bg-[#B86E1A] border-t border-[#DDA056]',
    swatch: 'bg-[#B86E1A] border-[#8A4E0B]',
    badge: 'bg-[#B86E1A] border-[#8A4E0B] text-white',
    avatar: 'bg-[#B86E1A] border-[#8A4E0B] text-white',
    label: 'Pending',
  },
  reviewed: {
    bar: 'bg-[#3D6B58] border-t border-[#6A9B87]',
    swatch: 'bg-[#3D6B58] border-[#264739]',
    badge: 'bg-[#3D6B58] border-[#264739] text-white',
    avatar: 'bg-[#3D6B58] border-[#264739] text-white',
    label: 'Reviewed',
  },
  shortlisted: {
    bar: 'bg-[#9E1B24] border-t border-[#C94A53]',
    swatch: 'bg-[#9E1B24] border-[#660F15]',
    badge: 'bg-[#9E1B24] border-[#660F15] text-white',
    avatar: 'bg-[#9E1B24] border-[#660F15] text-white',
    label: 'Shortlisted',
  },
  interviewed: {
    bar: 'bg-[#3D1E10] border-t border-[#6B3F2B]',
    swatch: 'bg-[#3D1E10] border-[#1E0D06]',
    badge: 'bg-[#3D1E10] border-[#1E0D06] text-white',
    avatar: 'bg-[#3D1E10] border-[#1E0D06] text-white',
    label: 'Interviewed',
  },
  offered: {
    bar: 'bg-[#25643E] border-t border-[#4B9367]',
    swatch: 'bg-[#25643E] border-[#153F26]',
    badge: 'bg-[#25643E] border-[#153F26] text-white',
    avatar: 'bg-[#25643E] border-[#153F26] text-white',
    label: 'Offered',
  },
  hired: {
    bar: 'bg-[#1C5232] border-t border-[#3E8058]',
    swatch: 'bg-[#1C5232] border-[#0F311D]',
    badge: 'bg-[#1C5232] border-[#0F311D] text-white',
    avatar: 'bg-[#1C5232] border-[#0F311D] text-white',
    label: 'Hired',
  },
  rejected: {
    bar: 'bg-[#856B59] border-t border-[#A88F7D]',
    swatch: 'bg-[#856B59] border-[#594538]',
    badge: 'bg-[#856B59] border-[#594538] text-white',
    avatar: 'bg-[#856B59] border-[#594538] text-white',
    label: 'Rejected',
  },
};

const CARD_SURFACE =
  'rounded-xl border border-[#D4C4AA] border-b-[3px] border-b-[#BCAE95] bg-[#FCF9F3] shadow-[inset_0_1px_0_#FFFFFF,0_4px_10px_rgba(61,30,16,0.06)]';

const DashboardSkeleton = () => (
  <div className="animate-pulse space-y-6">
    <div className="space-y-2">
      <div className="h-8 w-80 rounded-lg bg-[#E4D8C3]" />
      <div className="h-4 w-56 rounded bg-[#E4D8C3]" />
    </div>
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className={`h-32 ${CARD_SURFACE}`} />
      ))}
    </div>
    <div className={`h-32 ${CARD_SURFACE}`} />
    <div className="grid gap-6 lg:grid-cols-12">
      <div className={`h-80 ${CARD_SURFACE} lg:col-span-7`} />
      <div className={`h-80 ${CARD_SURFACE} lg:col-span-5`} />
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
    <section className={`${CARD_SURFACE} p-6 sm:p-7`}>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#3D1E10]">
            Application Pipeline
          </h2>
          <p className="mt-0.5 text-sm text-[#664939]">
            Stage distribution across all active openings
          </p>
        </div>
        <span className="rounded-md border border-[#C9BBA3] bg-[#F3ECE0] px-3 py-1 text-sm font-bold tabular-nums text-[#3D1E10] shadow-[inset_0_1px_2px_rgba(61,30,16,0.08)]">
          {total} {total === 1 ? 'applicant' : 'applicants'}
        </span>
      </div>

      {total === 0 ? (
        <div className="rounded-lg border border-[#D4C4AA] bg-[#F3ECE0] p-6 text-center shadow-[inset_0_2px_4px_rgba(61,30,16,0.06)]">
          <p className="text-sm font-medium text-[#664939]">
            No applications received yet. Publish a job opening to start building your pipeline.
          </p>
        </div>
      ) : (
        <>
          {/* Recessed skeuomorphic meter track */}
          <div className="flex h-5 w-full overflow-hidden rounded-lg border border-[#C7B69C] bg-[#E8DEC9] p-1 shadow-[inset_0_2px_4px_rgba(61,30,16,0.18)]">
            {segments.map(({ status, percentage, bar, label }) => (
              <div
                key={status}
                className={`${bar} first:rounded-l-sm last:rounded-r-sm transition-all duration-500`}
                style={{ width: `${percentage}%` }}
                title={`${label}: ${percentage}%`}
              />
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-2.5">
            {segments.map(({ status, count, percentage, swatch, label }) => (
              <div key={status} className="inline-flex items-center gap-2 text-sm">
                <span className={`h-3 w-3 rounded-xs border ${swatch} shadow-xs`} />
                <span className="font-semibold text-[#523324]">{label}</span>
                <span className="font-bold tabular-nums text-[#3D1E10]">{count}</span>
                <span className="tabular-nums text-[#856B59]">({percentage}%)</span>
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
    <section className={`flex flex-col ${CARD_SURFACE} lg:col-span-7`}>
      <div className="flex items-center justify-between gap-2 border-b border-[#D4C4AA] px-6 py-5">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#3D1E10]">
            Recent Applications
          </h2>
          <p className="mt-0.5 text-sm text-[#664939]">Latest candidates for your openings</p>
        </div>
        <Link
          to="/company/applicants"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9BBA3] border-b-[3px] border-b-[#B09F84] bg-[#F5EFE4] px-3.5 py-2 text-sm font-bold text-[#3D1E10] shadow-[inset_0_1px_0_#FFFFFF] transition-all hover:bg-[#EDE4D3] active:translate-y-px active:border-b-2"
        >
          Manage all
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {!applications?.length ? (
        <div className="my-auto p-10 text-center">
          <p className="text-sm font-medium text-[#664939]">No applications received yet.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#E4D8C3]">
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
              badge: 'bg-[#856B59] border-[#594538] text-white',
              avatar: 'bg-[#856B59] border-[#594538] text-white',
              label: app.status || 'Pending',
            };
            const appliedDate = new Date(app.createdAt).toLocaleDateString('en-IN', {
              month: 'short',
              day: 'numeric',
            });

            return (
              <div
                key={app._id}
                className="flex flex-col justify-between gap-3 px-6 py-4 transition-colors hover:bg-[#F5EFE4] sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-4">
                  {candidate.avatar ? (
                    <img
                      src={resolveMediaUrl(candidate.avatar)}
                      alt={fullName}
                      className="h-11 w-11 shrink-0 rounded-lg border-2 border-[#C9BBA3] object-cover shadow-xs"
                    />
                  ) : (
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-b-2 text-sm font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] ${stage.avatar}`}
                    >
                      {getInitials(candidate.firstName, candidate.lastName)}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="truncate text-[15px] font-bold text-[#3D1E10]">{fullName}</p>
                      <span
                        className={`inline-flex items-center rounded-md border border-b-2 px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] ${stage.badge}`}
                      >
                        {stage.label}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-sm font-semibold text-[#523324]">
                      {app.job?.title || 'Job Opening'}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#856B59]">
                      {jobLoc && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#856B59]" />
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
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#153F26] border-b-[3px] bg-[#25643E] px-3.5 text-sm font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_3px_rgba(61,30,16,0.16)] transition-all hover:bg-[#1D5232] active:translate-y-px active:border-b-2"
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
                    className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#1E0D06] border-b-[3px] bg-[#3D1E10] px-3.5 text-sm font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_2px_3px_rgba(61,30,16,0.18)] transition-all hover:bg-[#2B140A] active:translate-y-px active:border-b-2 disabled:opacity-50"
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
    <section className={`flex flex-col ${CARD_SURFACE} p-6 sm:p-7 lg:col-span-5`}>
      <div className="mb-4 flex items-baseline justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#3D1E10]">Monthly Volume</h2>
          <p className="mt-0.5 text-sm text-[#664939]">Applications across recent months</p>
        </div>
        <Link
          to="/company/analytics"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#9E1B24] hover:text-[#6E1017]"
        >
          Analytics
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {monthlyData?.length > 0 && (
        <div className="mb-4 flex items-center justify-between rounded-lg border border-[#C9BBA3] bg-[#F3ECE0] px-4 py-2.5 text-xs shadow-[inset_0_1px_3px_rgba(61,30,16,0.1)]">
          <div>
            <span className="font-medium text-[#664939]">6-month total: </span>
            <span className="font-bold tabular-nums text-[#3D1E10]">{totalVol}</span>
          </div>
          {peakItem && (
            <div>
              <span className="font-medium text-[#664939]">Peak: </span>
              <span className="font-bold tabular-nums text-[#9E1B24]">
                {peakItem.count} ({peakItem.month || peakItem.label})
              </span>
            </div>
          )}
        </div>
      )}

      {!monthlyData?.length ? (
        <div className="my-auto rounded-lg border border-[#D4C4AA] bg-[#F3ECE0] p-8 text-center shadow-[inset_0_2px_4px_rgba(61,30,16,0.06)]">
          <p className="text-sm font-medium text-[#664939]">
            Monthly chart appears once applications arrive.
          </p>
        </div>
      ) : (
        <div className="relative mt-auto rounded-lg border border-[#C9BBA3] bg-[#EFE6D5] px-4 pt-6 pb-3 shadow-[inset_0_2px_5px_rgba(61,30,16,0.12)]">
          <div className="relative flex h-48 items-end justify-between gap-2">
            {monthlyData.map((item, idx) => {
              const hasValue = item.count > 0;
              const pct = hasValue ? Math.max((item.count / maxCount) * 100, 12) : 0;
              const label = item.month || item.label || `#${idx + 1}`;
              return (
                <div
                  key={label}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      hasValue ? 'text-[#3D1E10]' : 'text-[#856B59]'
                    }`}
                  >
                    {item.count}
                  </span>
                  <div className="flex w-full flex-1 items-end justify-center border-b-2 border-[#C9BBA3]">
                    {hasValue ? (
                      <div
                        className="w-9 rounded-t-md border border-[#660F15] border-t-[#C94A53] bg-[#9E1B24] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),2px_0_0_rgba(61,30,16,0.12)] transition-all duration-500 group-hover:bg-[#7B1219] sm:w-10"
                        style={{ height: `${pct}%` }}
                      />
                    ) : (
                      <div className="h-[3px] w-9 bg-[#C9BBA3] sm:w-10" />
                    )}
                  </div>
                  <span className="truncate text-xs font-bold text-[#523324]">{label}</span>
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
          <p className="text-xs font-bold tracking-wider text-[#856B59] uppercase">
            {formattedDate}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#3D1E10] sm:text-3xl">
            Welcome back, {companyName}
          </h1>
        </div>
        <Link
          to="/company/applicants"
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#6E1017] border-b-[3px] bg-[#9E1B24] px-4 py-2.5 text-sm font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_2px_4px_rgba(61,30,16,0.18)] transition-all hover:bg-[#7B1219] active:translate-y-px active:border-b-2 sm:self-auto"
        >
          Review {pendingApplications} pending {pendingApplications === 1 ? 'applicant' : 'applicants'}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Ad Access Alert */}
      {!hasValidAdAccess(user) && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#B86E1A] border-b-[3px] bg-[#FAF0DC] p-4 shadow-[inset_0_1px_0_#FFFFFF] sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#995C0C]" />
            <div>
              <p className="text-sm font-bold text-[#3D1E10]">Ad Posting Access Inactive</p>
              <p className="text-xs font-medium text-[#664939]">
                Complete employer verification/payment with Admin to unlock publishing new local jobs.
              </p>
            </div>
          </div>
          <Link
            to="/company/jobs/create"
            className="shrink-0 rounded-lg border border-[#7A4708] border-b-[3px] bg-[#B86E1A] px-4 py-2 text-center text-xs font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] hover:bg-[#995C0C] active:translate-y-px active:border-b-2"
          >
            View Activation Steps
          </Link>
        </div>
      )}

      {/* Skeuomorphic KPI Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className={`${CARD_SURFACE} p-5 sm:p-6`}>
          <p className="text-xs font-bold tracking-wider text-[#664939] uppercase">
            Total Jobs
          </p>
          <p className="mt-2.5 text-4xl font-extrabold tracking-tight tabular-nums text-[#3D1E10]">
            {totalJobs}
          </p>
          <p className="mt-2 text-sm font-medium text-[#856B59]">All posted openings</p>
        </div>

        <div className={`${CARD_SURFACE} p-5 sm:p-6`}>
          <p className="text-xs font-bold tracking-wider text-[#664939] uppercase">
            Active Listings
          </p>
          <p className="mt-2.5 text-4xl font-extrabold tracking-tight tabular-nums text-[#3D1E10]">
            {activeJobs}
          </p>
          <p className="mt-2 inline-flex items-center gap-2 text-sm font-bold text-[#25643E]">
            <span
              className={`h-2.5 w-2.5 rounded-xs border ${
                activeJobs > 0
                  ? 'border-[#153F26] bg-[#25643E]'
                  : 'border-[#856B59] bg-[#C9BBA3]'
              }`}
            />
            {activeJobs > 0 ? `${activeJobs} live now` : 'None live'}
          </p>
        </div>

        <div className={`${CARD_SURFACE} p-5 sm:p-6`}>
          <p className="text-xs font-bold tracking-wider text-[#664939] uppercase">
            Total Applicants
          </p>
          <p className="mt-2.5 text-4xl font-extrabold tracking-tight tabular-nums text-[#3D1E10]">
            {totalApplications}
          </p>
          <p className="mt-2 text-sm font-medium text-[#856B59]">
            Across {totalJobs} {totalJobs === 1 ? 'opening' : 'openings'}
          </p>
        </div>

        <Link
          to="/company/applicants"
          className={`group rounded-xl p-5 transition-all sm:p-6 ${
            pendingApplications > 0
              ? 'border border-[#660F15] border-b-[4px] border-b-[#3D060A] bg-[#8C1820] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_4px_10px_rgba(61,30,16,0.2)] hover:bg-[#7B1219] active:translate-y-px active:border-b-[3px]'
              : `${CARD_SURFACE} text-[#3D1E10]`
          }`}
        >
          <p
            className={`text-xs font-bold tracking-wider uppercase ${
              pendingApplications > 0 ? 'text-[#F3D2D5]' : 'text-[#664939]'
            }`}
          >
            Pending Review
          </p>
          <p className="mt-2.5 text-4xl font-extrabold tracking-tight tabular-nums">
            {pendingApplications}
          </p>
          <p
            className={`mt-2 inline-flex items-center gap-1 text-sm font-bold ${
              pendingApplications > 0 ? 'text-[#F3D2D5] group-hover:text-white' : 'text-[#856B59]'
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
          className={`group flex items-center justify-between ${CARD_SURFACE} px-6 py-5 transition-all hover:bg-[#F5EFE4] active:translate-y-px`}
        >
          <div className="flex items-center gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#6E1017] border-b-2 bg-[#9E1B24] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]">
              <Briefcase className="h-5 w-5" />
            </span>
            <div>
              <p className="text-base font-bold text-[#3D1E10] group-hover:text-[#9E1B24]">
                Manage My Jobs
              </p>
              <p className="text-sm font-medium text-[#664939]">Edit, pause, or inspect openings</p>
            </div>
          </div>
          <ArrowRight className="h-4.5 w-4.5 text-[#856B59] transition-transform group-hover:translate-x-0.5 group-hover:text-[#9E1B24]" />
        </Link>

        <Link
          to="/company/applicants"
          className={`group flex items-center justify-between ${CARD_SURFACE} px-6 py-5 transition-all hover:bg-[#F5EFE4] active:translate-y-px`}
        >
          <div className="flex items-center gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#153F26] border-b-2 bg-[#25643E] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <p className="text-base font-bold text-[#3D1E10] group-hover:text-[#25643E]">
                Review Applicants
              </p>
              <p className="text-sm font-medium text-[#664939]">
                Call, shortlist, or schedule interviews
              </p>
            </div>
          </div>
          <ArrowRight className="h-4.5 w-4.5 text-[#856B59] transition-transform group-hover:translate-x-0.5 group-hover:text-[#25643E]" />
        </Link>

        <Link
          to="/company/analytics"
          className={`group flex items-center justify-between ${CARD_SURFACE} px-6 py-5 transition-all hover:bg-[#F5EFE4] active:translate-y-px`}
        >
          <div className="flex items-center gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#1E0D06] border-b-2 bg-[#3D1E10] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
              <BarChart3 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-base font-bold text-[#3D1E10]">Hiring Analytics</p>
              <p className="text-sm font-medium text-[#664939]">
                Conversion funnel &amp; skills demand
              </p>
            </div>
          </div>
          <ArrowRight className="h-4.5 w-4.5 text-[#856B59] transition-transform group-hover:translate-x-0.5 group-hover:text-[#3D1E10]" />
        </Link>
      </div>
    </div>
  );
};

export default CompanyDashboard;
