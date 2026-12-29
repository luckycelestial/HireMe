import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  BarChart3,
  Clock,
  Percent,
  Eye,
  ArrowUpRight,
  Award,
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as userService from '../../api/userService';

const FUNNEL_COLORS = [
  { bar: 'bg-blue-600', text: 'text-blue-700' },
  { bar: 'bg-teal-600', text: 'text-teal-700' },
  { bar: 'bg-indigo-600', text: 'text-indigo-700' },
  { bar: 'bg-amber-500', text: 'text-amber-700' },
  { bar: 'bg-emerald-500', text: 'text-emerald-700' },
  { bar: 'bg-emerald-700', text: 'text-emerald-800' },
];

const FUNNEL_LABELS = ['Applied', 'Reviewed', 'Shortlisted', 'Interviewed', 'Offered', 'Hired'];

const AnalyticsSkeleton = () => (
  <div className="animate-pulse space-y-6">
    <div className="space-y-2">
      <div className="h-7 w-56 rounded bg-slate-200" />
      <div className="h-4 w-40 rounded bg-slate-200" />
    </div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-32 rounded-2xl border border-slate-200 bg-white p-5" />
      ))}
    </div>
    <div className="h-72 rounded-2xl border border-slate-200 bg-white p-6" />
    <div className="h-64 rounded-2xl border border-slate-200 bg-white p-6" />
  </div>
);

const HiringFunnel = ({ hiringFunnel, totalApplications }) => {
  const funnelData = useMemo(() => {
    const countMap = {};
    for (const stage of hiringFunnel) {
      countMap[stage.stage] = stage.count;
    }
    const stages = ['pending', 'reviewed', 'shortlisted', 'interviewed', 'offered', 'hired'];
    const counts = stages.map((s) => countMap[s] || 0);

    return stages.map((stage, index) => {
      const cumulativeCount =
        index === 0 ? totalApplications : counts.slice(index).reduce((sum, c) => sum + c, 0);
      const prevCount =
        index <= 1 ? totalApplications : counts.slice(index - 1).reduce((sum, c) => sum + c, 0);
      const conversionRate = prevCount > 0 ? Math.round((cumulativeCount / prevCount) * 100) : 0;
      const widthPercent =
        totalApplications > 0 ? Math.max((cumulativeCount / totalApplications) * 100, 4) : 4;

      return {
        stage,
        label: FUNNEL_LABELS[index],
        count: cumulativeCount,
        conversionRate: index === 0 ? 100 : conversionRate,
        widthPercent,
        colors: FUNNEL_COLORS[index],
      };
    });
  }, [hiringFunnel, totalApplications]);

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-950">Hiring Conversion Funnel</h2>
          <p className="text-xs text-slate-500">Stage-by-stage progression across all applications</p>
        </div>
        <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold tabular-nums text-slate-700">
          {totalApplications} total
        </span>
      </div>

      {totalApplications === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
          <p className="text-sm text-slate-500">
            Funnel metrics appear once candidates begin applying to your job listings.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {funnelData.map(({ stage, label, count, conversionRate, widthPercent, colors }, index) => (
            <div key={stage} className="flex items-center gap-3">
              <span className="w-24 shrink-0 text-xs font-bold text-slate-700 sm:text-sm">
                {label}
              </span>
              <div className="relative h-9 flex-1 overflow-hidden rounded-lg bg-slate-100">
                <div
                  className={`h-full rounded-lg transition-all duration-700 ${colors.bar}`}
                  style={{ width: `${widthPercent}%` }}
                />
                <span className="absolute inset-y-0 left-3 flex items-center text-xs font-bold text-white drop-shadow-xs tabular-nums">
                  {count}
                </span>
              </div>
              <span className={`w-14 shrink-0 text-right text-xs font-bold tabular-nums sm:text-sm ${colors.text}`}>
                {index === 0 ? '100%' : `${conversionRate}%`}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

const ApplicationTrend = ({ weeklyData }) => {
  const maxCount = weeklyData?.length ? Math.max(...weeklyData.map((w) => w.count), 1) : 1;

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-950">Applications Trend</h2>
          <p className="text-xs text-slate-500">Weekly volume over the last 12 weeks</p>
        </div>
        <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
          Weekly
        </span>
      </div>

      {!weeklyData?.length ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
          <p className="text-sm text-slate-500">No weekly timeline data recorded yet.</p>
        </div>
      ) : (
        <div className="flex h-52 items-end gap-2 border-b border-slate-200 pt-8 pb-2">
          {weeklyData.map((week) => {
            const heightPercent = Math.max((week.count / maxCount) * 100, 5);
            return (
              <div
                key={week.week}
                className="group relative flex h-full flex-1 flex-col items-center justify-end"
              >
                <div className="pointer-events-none absolute -top-7 left-1/2 z-10 hidden -translate-x-1/2 rounded-md bg-slate-950 px-2 py-0.5 text-[11px] font-bold text-white shadow-md group-hover:block tabular-nums">
                  {week.count}
                </div>
                <div className="flex w-full flex-1 items-end rounded-t-md bg-slate-50">
                  <div
                    className="w-full rounded-t-md bg-linear-to-t from-blue-700 to-teal-500 transition-all duration-500 group-hover:from-blue-800 group-hover:to-teal-600"
                    style={{ height: `${heightPercent}%` }}
                  />
                </div>
                <span className="mt-2 w-full truncate text-center text-[10px] font-medium text-slate-500">
                  {week.week}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

const CompanyAnalyticsPage = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const dateRange = useMemo(() => {
    const now = new Date();
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    const fmt = (d) =>
      d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
    return `${fmt(threeMonthsAgo)} – ${fmt(now)}`;
  }, []);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await userService.getCompanyAnalytics();
        setAnalytics(response.data || response);
      } catch (error) {
        toast.error(error.message || 'Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) return <AnalyticsSkeleton />;

  const {
    totalApplications = 0,
    totalJobs = 0,
    hiringFunnel = [],
    topPerformingJobs = [],
    weeklyTimeline = [],
    avgTimeToHire = { averageDays: 0, totalHired: 0 },
    skillsDemand = [],
  } = analytics || {};

  const avgAppsPerJob = totalJobs > 0 ? (totalApplications / totalJobs).toFixed(1) : '0';
  const hiredCount = hiringFunnel.find((s) => s.stage === 'hired')?.count || 0;
  const hiringRate =
    totalApplications > 0 ? ((hiredCount / totalApplications) * 100).toFixed(1) : '0';

  const maxSkillCount = skillsDemand.length
    ? Math.max(...skillsDemand.map((s) => s.count), 1)
    : 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Analytics &amp; Insights
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Performance metrics for your local openings ({dateRange})
          </p>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Total Applications</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-950">
                {totalApplications}
              </p>
              <p className="mt-1 text-xs text-slate-500">Across all listings</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <FileText className="h-5 w-5" />
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Avg. per Job</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-950">
                {avgAppsPerJob}
              </p>
              <p className="mt-1 text-xs text-slate-500">{totalJobs} jobs tracked</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <BarChart3 className="h-5 w-5" />
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Hiring Rate</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-950">
                {hiringRate}%
              </p>
              <p className="mt-1 text-xs text-emerald-700 font-semibold">{hiredCount} hired</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Percent className="h-5 w-5" />
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Avg. Time to Hire</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-950">
                {avgTimeToHire.averageDays}d
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {avgTimeToHire.totalHired > 0
                  ? `From ${avgTimeToHire.totalHired} hire(s)`
                  : 'No completed hires yet'}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Clock className="h-5 w-5" />
            </span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <HiringFunnel hiringFunnel={hiringFunnel} totalApplications={totalApplications} />
        <ApplicationTrend weeklyData={weeklyTimeline} />
      </div>

      {/* Top Performing Listings */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-950">Top Performing Job Listings</h2>
            <p className="text-xs text-slate-500">Highest applicant response and view conversion</p>
          </div>
          <Award className="h-5 w-5 text-amber-500" />
        </div>

        {!topPerformingJobs.length ? (
          <p className="text-sm text-slate-500">No job performance data available yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold tracking-wider text-slate-500 uppercase">
                  <th className="py-3 pr-4">Listing</th>
                  <th className="px-4 py-3 text-center">Applications</th>
                  <th className="px-4 py-3 text-center">Views</th>
                  <th className="px-4 py-3 text-right">Conversion</th>
                  <th className="py-3 pl-4 text-right">Pipeline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topPerformingJobs.map((job, idx) => {
                  const conversionRate =
                    job.views > 0
                      ? ((job.applicationCount / job.views) * 100).toFixed(1)
                      : '0.0';
                  return (
                    <tr key={job._id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-xs font-bold text-blue-700">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-950">{job.title}</p>
                            <span
                              className={`text-[11px] font-semibold ${
                                job.isActive ? 'text-emerald-700' : 'text-slate-400'
                              }`}
                            >
                              {job.isActive ? 'Live Listing' : 'Paused'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center font-bold tabular-nums text-slate-800">
                        {job.applicationCount}
                      </td>
                      <td className="px-4 py-3.5 text-center text-slate-600 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5 text-slate-400" />
                          {job.views}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold tabular-nums text-blue-700">
                        {conversionRate}%
                      </td>
                      <td className="py-3.5 pl-4 text-right">
                        <Link
                          to={`/company/jobs/${job._id}/applications`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
                        >
                          Applicants
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Skills Demand */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-950">Skills Requested Across Your Jobs</h2>
        <p className="mt-1 mb-5 text-xs text-slate-500">
          Most frequently listed local trade and workplace skills
        </p>

        {!skillsDemand.length ? (
          <p className="text-sm text-slate-500">
            Add skill tags to your job posts to visualize workforce skill demand.
          </p>
        ) : (
          <div className="space-y-3">
            {skillsDemand.map((item) => {
              const widthPct = Math.max((item.count / maxSkillCount) * 100, 8);
              return (
                <div key={item.skill} className="flex items-center gap-3">
                  <span className="w-32 shrink-0 truncate text-xs font-bold text-slate-700 sm:text-sm">
                    {item.skill}
                  </span>
                  <div className="h-7 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="flex h-full items-center rounded-full bg-linear-to-r from-blue-600 to-teal-500 px-3"
                      style={{ width: `${widthPct}%` }}
                    >
                      <span className="text-xs font-bold text-white tabular-nums">
                        {item.count}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default CompanyAnalyticsPage;
