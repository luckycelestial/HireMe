import { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp,
  Briefcase,
  Building2,
  MapPin,
  BarChart3,
  Award,
  RefreshCw,
  Users,
  AlertCircle,
} from 'lucide-react';
import * as adminService from '../../api/adminService';

const BAR_COLORS = [
  'bg-blue-600',
  'bg-emerald-500',
  'bg-teal-500',
  'bg-amber-500',
  'bg-indigo-500',
  'bg-slate-600',
];

const AdminAnalyticsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getPlatformAnalytics();
      setData(res?.data || res);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load platform analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-slate-200/70 bg-white" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-2xl border border-slate-200/70 bg-white" />
          <div className="h-72 animate-pulse rounded-2xl border border-slate-200/70 bg-white" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-base font-bold text-slate-950">Analytics unavailable</h2>
        <p className="mt-1 text-sm text-slate-500">{error}</p>
        <button
          type="button"
          onClick={fetchAnalytics}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  const userGrowth = data.userGrowth || [];
  const jobTrends = data.jobTrends || [];
  const applicationTrends = data.applicationTrends || [];
  const categories = data.categoryDistribution || [];
  const locations = data.geographicDistribution || [];
  const topCompanies = data.topCompanies || [];
  const topSkills = data.topSkills || [];

  const totalSignups = userGrowth.reduce((s, d) => s + (d.count || 0), 0);
  const totalPeriodJobs = jobTrends.reduce((s, d) => s + (d.count || 0), 0);
  const totalPeriodApps = applicationTrends.reduce((s, d) => s + (d.count || 0), 0);

  // Align weekly user growth by role (candidates vs companies)
  const signupWeekMap = new Map();
  userGrowth.forEach((item) => {
    const week = item._id?.week ?? 0;
    const year = item._id?.year ?? 0;
    const role = item._id?.role || 'candidate';
    const key = `${year}-W${String(week).padStart(2, '0')}`;
    const entry = signupWeekMap.get(key) || {
      key,
      label: `W${week}`,
      candidate: 0,
      company: 0,
      total: 0,
    };
    if (role === 'company') entry.company += item.count || 0;
    else if (role === 'candidate') entry.candidate += item.count || 0;
    entry.total += item.count || 0;
    signupWeekMap.set(key, entry);
  });
  const weeklySignups = Array.from(signupWeekMap.values()).slice(-10);
  const maxUserGrowth = Math.max(
    ...weeklySignups.map((w) => Math.max(w.candidate, w.company, 1)),
    1
  );

  // Align weekly job & application trends by year-week label
  const weekMap = new Map();
  jobTrends.forEach((j) => {
    const key = `${j._id.year}-W${String(j._id.week).padStart(2, '0')}`;
    weekMap.set(key, { key, label: `W${j._id.week}`, jobs: j.count || 0, apps: 0 });
  });
  applicationTrends.forEach((a) => {
    const key = `${a._id.year}-W${String(a._id.week).padStart(2, '0')}`;
    const existing = weekMap.get(key) || { key, label: `W${a._id.week}`, jobs: 0, apps: 0 };
    existing.apps = a.count || 0;
    weekMap.set(key, existing);
  });
  const combinedWeekly = Array.from(weekMap.values()).slice(-10);
  const maxWeeklyVal = Math.max(
    ...combinedWeekly.map((w) => Math.max(w.jobs, w.apps)),
    1
  );

  const maxCategoryCount = Math.max(...categories.map((c) => c.count || 0), 1);
  const maxLocationCount = Math.max(...locations.map((l) => l.count || 0), 1);
  const maxCompanyCount = Math.max(...topCompanies.map((c) => c.jobCount || 0), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
            Platform Analytics
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Growth velocity, category distribution, and district demand across Tamil Nadu.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchAnalytics}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
          Refresh Data
        </button>
      </div>

      {/* Headline Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Hiring Success Rate',
            value: `${data.hiringSuccessRate ?? 0}%`,
            sub: 'Hired vs total applications',
            icon: Award,
            tone: 'bg-emerald-50 text-emerald-600',
          },
          {
            label: 'Avg Applications / Job',
            value: data.averageApplicationsPerJob ?? 0,
            sub: 'Across active job postings',
            icon: BarChart3,
            tone: 'bg-blue-50 text-blue-600',
          },
          {
            label: 'Recent Signups',
            value: totalSignups.toLocaleString(),
            sub: 'Last 12 months window',
            icon: Users,
            tone: 'bg-teal-50 text-teal-600',
          },
          {
            label: 'Recent Activity Ratio',
            value: `${totalPeriodJobs} / ${totalPeriodApps}`,
            sub: 'Jobs posted / Applications (12w)',
            icon: TrendingUp,
            tone: 'bg-amber-50 text-amber-600',
          },
        ].map(({ label, value, sub, icon: Icon, tone }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase">{label}</p>
                <p className="tabular-nums mt-2 text-2xl font-bold text-slate-950">{value}</p>
              </div>
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
                <Icon className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-500">{sub}</p>
          </div>
        ))}
      </div>

      {/* Growth & Funnel Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Weekly User Growth: Candidates vs Companies */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-950">User Growth Over Time</h2>
              <p className="text-xs text-slate-500">Weekly signups: Candidates vs. Companies</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-teal-500" />
                Candidates
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-blue-600" />
                Companies
              </span>
            </div>
          </div>

          {weeklySignups.length === 0 ? (
            <div className="flex h-52 items-center justify-center text-xs text-slate-400">
              No registration trend data recorded yet
            </div>
          ) : (
            <div className="mt-6 flex h-52 items-end gap-2 sm:gap-3">
              {weeklySignups.map((item) => {
                const candH = Math.max(
                  item.candidate > 0 ? 10 : 4,
                  Math.round((item.candidate / maxUserGrowth) * 100)
                );
                const compH = Math.max(
                  item.company > 0 ? 10 : 4,
                  Math.round((item.company / maxUserGrowth) * 100)
                );
                return (
                  <div key={item.key} className="flex flex-1 flex-col items-center gap-2">
                    <span className="tabular-nums text-[10px] font-semibold text-slate-500">
                      {item.candidate}/{item.company}
                    </span>
                    <div className="flex h-36 w-full items-end justify-center gap-1 rounded-lg bg-slate-50 p-1">
                      <div
                        style={{ height: `${candH}%` }}
                        title={`Candidates: ${item.candidate}`}
                        className="w-1/2 rounded-sm bg-teal-500"
                      />
                      <div
                        style={{ height: `${compH}%` }}
                        title={`Companies: ${item.company}`}
                        className="w-1/2 rounded-sm bg-blue-600"
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">{item.label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Jobs Posted vs Applications Funnel */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-950">Jobs vs. Applications</h2>
              <p className="text-xs text-slate-500">Weekly supply and demand cadence</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-blue-600" />
                Jobs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                Applications
              </span>
            </div>
          </div>

          {combinedWeekly.length === 0 ? (
            <div className="flex h-52 items-center justify-center text-xs text-slate-400">
              No weekly funnel activity recorded yet
            </div>
          ) : (
            <div className="mt-6 flex h-52 items-end gap-2 sm:gap-3">
              {combinedWeekly.map((w) => {
                const jobsH = Math.max(w.jobs > 0 ? 10 : 4, Math.round((w.jobs / maxWeeklyVal) * 100));
                const appsH = Math.max(w.apps > 0 ? 10 : 4, Math.round((w.apps / maxWeeklyVal) * 100));
                return (
                  <div key={w.key} className="flex flex-1 flex-col items-center gap-2">
                    <span className="tabular-nums text-[10px] font-semibold text-slate-500">
                      {w.jobs}/{w.apps}
                    </span>
                    <div className="flex h-36 w-full items-end justify-center gap-1 rounded-lg bg-slate-50 p-1">
                      <div
                        style={{ height: `${jobsH}%` }}
                        title={`Jobs: ${w.jobs}`}
                        className="w-1/2 rounded-sm bg-blue-600"
                      />
                      <div
                        style={{ height: `${appsH}%` }}
                        title={`Applications: ${w.apps}`}
                        className="w-1/2 rounded-sm bg-emerald-500"
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">{w.label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Category & Geographic Breakdown */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Top Hiring Categories */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-950">Top Hiring Local Categories</h2>
              <p className="text-xs text-slate-500">Distribution across industry sectors</p>
            </div>
            <Briefcase className="h-4.5 w-4.5 text-slate-400" />
          </div>

          {categories.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No category data available</p>
          ) : (
            <div className="space-y-3.5">
              {categories.map((cat, idx) => {
                const pct = Math.round((cat.count / maxCategoryCount) * 100);
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold capitalize text-slate-800">
                        {String(cat.category || 'Uncategorized').replace(/-/g, ' ')}
                      </span>
                      <span className="tabular-nums text-slate-500">
                        <strong className="text-slate-900">{cat.count}</strong> jobs ({cat.activeCount} live)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Geographic / District Breakdown */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-950">Geographic & Area Breakdown</h2>
              <p className="text-xs text-slate-500">Active job demand by Tamil Nadu location</p>
            </div>
            <MapPin className="h-4.5 w-4.5 text-slate-400" />
          </div>

          {locations.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No location data available</p>
          ) : (
            <div className="space-y-3.5">
              {locations.map((loc) => {
                const pct = Math.round((loc.count / maxLocationCount) * 100);
                return (
                  <div key={loc.location} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        {loc.location || 'Tamil Nadu'}
                      </span>
                      <span className="tabular-nums font-bold text-slate-900">
                        {loc.count} active
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-teal-500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Bottom: Top Companies & Top Skills */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-950">Top Hiring Employers</h2>
              <p className="text-xs text-slate-500">Employers by published listings</p>
            </div>
            <Building2 className="h-4.5 w-4.5 text-slate-400" />
          </div>

          {topCompanies.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No company activity yet</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {topCompanies.map((comp, idx) => {
                const pct = Math.round((comp.jobCount / maxCompanyCount) * 100);
                return (
                  <div key={comp._id || idx} className="flex items-center gap-3 py-2.5">
                    <span className="tabular-nums w-5 text-xs font-bold text-slate-400">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate font-semibold text-slate-900">
                          {comp.companyName || 'Employer'}
                        </span>
                        <span className="tabular-nums font-bold text-blue-700">
                          {comp.jobCount} jobs
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-blue-600"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-950">In-Demand Skills</h2>
              <p className="text-xs text-slate-500">Most frequently listed requirements</p>
            </div>
          </div>

          {topSkills.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No skill tags found</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {topSkills.map((s) => (
                <span
                  key={s.skill}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-1.5 text-xs font-semibold text-slate-800"
                >
                  <span>{s.skill}</span>
                  <span className="tabular-nums rounded-md bg-white px-1.5 py-0.5 text-[11px] font-bold text-blue-700 ring-1 ring-slate-200/80">
                    {s.count}
                  </span>
                </span>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default AdminAnalyticsPage;
