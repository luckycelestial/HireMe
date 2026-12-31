import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Briefcase,
  Building2,
  UserCheck,
  FileText,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  ShieldAlert,
  Eye,
  X,
  Mail,
  MapPin,
  Calendar,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import * as adminService from '../../api/adminService';
import { formatDate, getInitials } from '../../utils/helpers';

const ROLE_BADGE_MAP = {
  admin: 'bg-rose-50 text-rose-700 ring-rose-200/70',
  company: 'bg-blue-50 text-blue-700 ring-blue-200/70',
  candidate: 'bg-teal-50 text-teal-700 ring-teal-200/70',
};

const ROLE_LABEL_MAP = {
  admin: 'Admin',
  company: 'Company',
  candidate: 'Candidate',
};

const AVATAR_TONES = [
  'bg-blue-100 text-blue-700',
  'bg-teal-100 text-teal-700',
  'bg-indigo-100 text-indigo-700',
  'bg-amber-100 text-amber-800',
  'bg-emerald-100 text-emerald-700',
];

const PIPELINE_SEGMENTS = [
  { key: 'pending', label: 'Pending', bar: 'bg-amber-500', dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-800 border-amber-200/80 hover:bg-amber-100/70' },
  { key: 'reviewed', label: 'Reviewed', bar: 'bg-teal-500', dot: 'bg-teal-500', pill: 'bg-teal-50 text-teal-800 border-teal-200/80 hover:bg-teal-100/70' },
  { key: 'shortlisted', label: 'Shortlisted', bar: 'bg-blue-600', dot: 'bg-blue-600', pill: 'bg-blue-50 text-blue-800 border-blue-200/80 hover:bg-blue-100/70' },
  { key: 'hired', label: 'Hired', bar: 'bg-emerald-600', dot: 'bg-emerald-600', pill: 'bg-emerald-50 text-emerald-800 border-emerald-200/80 hover:bg-emerald-100/70' },
  { key: 'rejected', label: 'Rejected', bar: 'bg-rose-500', dot: 'bg-rose-500', pill: 'bg-rose-50 text-rose-700 border-rose-200/80 hover:bg-rose-100/70' },
];

const formatJobType = (type) => {
  if (!type) return 'General';
  return type.replace(/-/g, ' ');
};

const GrowthBadge = ({ value, suffix = 'vs last 30d' }) => {
  const num = typeof value === 'number' ? value : 0;
  const positive = num > 0;
  const negative = num < 0;

  return (
    <span
      className={`tabular-nums inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        positive
          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70'
          : negative
            ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/70'
            : 'bg-slate-100 text-slate-600'
      }`}
    >
      {positive ? (
        <TrendingUp className="h-3 w-3" />
      ) : negative ? (
        <TrendingDown className="h-3 w-3" />
      ) : null}
      {positive ? `+${num}%` : `${num}%`} {suffix}
    </span>
  );
};

const KpiCard = ({
  title,
  value,
  subtext,
  icon: Icon,
  iconBg,
  iconText,
  accentClass,
  badge,
  ratioBar,
}) => (
  <div
    className={`relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all hover:border-slate-300/80 hover:shadow-md`}
  >
    <div className={`absolute top-0 right-0 left-0 h-1 ${accentClass}`} />
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          {title}
        </p>
        <p className="tabular-nums mt-2 text-3xl font-bold tracking-tight text-slate-950">
          {(value ?? 0).toLocaleString()}
        </p>
      </div>
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg} ${iconText}`}
      >
        <Icon className="h-5 w-5" />
      </span>
    </div>

    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs font-medium text-slate-500">{subtext}</span>
      {badge}
    </div>

    {typeof ratioBar === 'number' && (
      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-emerald-500 transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(0, ratioBar))}%` }}
        />
      </div>
    )}
  </div>
);

const UserQuickDrawer = ({ userId, onClose }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await adminService.getUserById(userId);
        const data = res?.data || res;
        if (mounted) setUser(data.user || data);
      } catch {
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [userId]);

  if (!userId) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-2xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-base font-bold text-slate-950">User Snapshot</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 animate-pulse rounded-full bg-slate-200" />
                <div className="space-y-2">
                  <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-48 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
              <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : !user ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
              Unable to load user details.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                  {getInitials(user.firstName, user.lastName)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold text-slate-950">
                    {user.role === 'company' && user.companyName
                      ? user.companyName
                      : `${user.firstName || ''} ${user.lastName || ''}`.trim()}
                  </p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                        ROLE_BADGE_MAP[user.role] || 'bg-slate-100 text-slate-700 ring-slate-200'
                      }`}
                    >
                      {ROLE_LABEL_MAP[user.role] || user.role}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        user.isActive !== false
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {user.isActive !== false ? 'Active' : 'Suspended'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/50">
                <div className="flex items-center gap-2.5 px-4 py-3 text-xs text-slate-600">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <span className="truncate">{user.email}</span>
                </div>
                {(user.district || user.city || user.companyLocation) && (
                  <div className="flex items-center gap-2.5 px-4 py-3 text-xs text-slate-600">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    <span>{user.companyLocation || [user.city, user.district].filter(Boolean).join(', ')}</span>
                  </div>
                )}
                <div className="flex items-center gap-2.5 px-4 py-3 text-xs text-slate-600">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span>Joined {formatDate(user.createdAt)}</span>
                </div>
              </div>

              {user.role === 'company' && user.companyDescription && (
                <div>
                  <h4 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                    About Company
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {user.companyDescription}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 px-6 py-4">
          <Link
            to="/admin/users"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            Manage in Users Console
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [hoveredStage, setHoveredStage] = useState(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getAdminDashboard();
      setData(res?.data || res);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load platform overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl border border-slate-200/70 bg-white p-5"
            />
          ))}
        </div>
        <div className="h-24 animate-pulse rounded-2xl border border-slate-200/70 bg-white" />
        <div className="h-36 animate-pulse rounded-2xl border border-slate-200/70 bg-white" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl border border-slate-200/70 bg-white" />
          <div className="h-80 animate-pulse rounded-2xl border border-slate-200/70 bg-white" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-base font-bold text-slate-950">Dashboard unavailable</h2>
        <p className="mt-1 text-sm text-slate-500">{error || 'Unable to load dashboard data.'}</p>
        <button
          type="button"
          onClick={fetchDashboard}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  const activeJobsPct =
    data.totalJobs > 0 ? Math.round((data.activeJobs / data.totalJobs) * 100) : 0;
  const candidateSharePct =
    data.totalUsers > 0 ? Math.round((data.totalCandidates / data.totalUsers) * 100) : 0;

  const statusMap = data.applicationsByStatus || {};
  const totalPipelineApps = PIPELINE_SEGMENTS.reduce(
    (sum, s) => sum + (statusMap[s.key] || 0),
    0
  );

  const todayUsers = data.todayStats?.users ?? 0;
  const todayJobs = data.todayStats?.jobs ?? 0;
  const todayApps = data.todayStats?.applications ?? 0;
  const moderationPending = data.moderationPending ?? 0;

  return (
    <div className="space-y-6">
      {/* Page Subheader */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
            Platform Operations Overview
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Live metrics across Tamil Nadu employers, candidates, jobs, and moderation.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {moderationPending > 0 && (
            <Link
              to="/admin/moderation"
              className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100"
            >
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              <span className="tabular-nums">{moderationPending}</span> pending moderation
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={fetchDashboard}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
            Refresh
          </button>
        </div>
      </div>

      {/* Top KPI Grid — 6 Elevated Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard
          title="Total Users"
          value={data.totalUsers}
          subtext={`${data.activeUsers ?? 0} active • ${data.inactiveUsers ?? 0} suspended`}
          icon={Users}
          iconBg="bg-blue-50"
          iconText="text-blue-600"
          accentClass="bg-gradient-to-r from-blue-600 to-blue-400"
          badge={<GrowthBadge value={data.growthRate?.users} />}
        />

        <KpiCard
          title="Candidates"
          value={data.totalCandidates}
          subtext={`${candidateSharePct}% of registered accounts`}
          icon={UserCheck}
          iconBg="bg-teal-50"
          iconText="text-teal-600"
          accentClass="bg-gradient-to-r from-teal-600 to-cyan-400"
          badge={
            <Link
              to="/admin/users?role=candidate"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View candidates →
            </Link>
          }
        />

        <KpiCard
          title="Companies"
          value={data.totalCompanies}
          subtext="Registered local employers"
          icon={Building2}
          iconBg="bg-indigo-50"
          iconText="text-indigo-600"
          accentClass="bg-gradient-to-r from-indigo-600 to-blue-500"
          badge={
            (data.pendingVerifications || 0) > 0 ? (
              <Link
                to="/admin/moderation?tab=verifications"
                className="tabular-nums rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200/80 hover:bg-amber-100"
              >
                {data.pendingVerifications} pending verification
              </Link>
            ) : (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                Queue clear
              </span>
            )
          }
        />

        <KpiCard
          title="Total Jobs"
          value={data.totalJobs}
          subtext={`${data.featuredJobs ?? 0} featured listings`}
          icon={Briefcase}
          iconBg="bg-slate-100"
          iconText="text-slate-700"
          accentClass="bg-gradient-to-r from-slate-700 to-slate-500"
          badge={<GrowthBadge value={data.growthRate?.jobs} />}
        />

        <KpiCard
          title="Active Jobs"
          value={data.activeJobs}
          subtext={`${data.activeJobs ?? 0} / ${data.totalJobs ?? 0} live openings (${activeJobsPct}%)`}
          icon={CheckCircle2}
          iconBg="bg-emerald-50"
          iconText="text-emerald-600"
          accentClass="bg-gradient-to-r from-emerald-600 to-emerald-400"
          ratioBar={activeJobsPct}
          badge={
            <span className="tabular-nums rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              {data.inactiveJobs ?? 0} paused
            </span>
          }
        />

        <KpiCard
          title="Total Applications"
          value={data.totalApplications}
          subtext="Candidate submissions across roles"
          icon={FileText}
          iconBg="bg-amber-50"
          iconText="text-amber-600"
          accentClass="bg-gradient-to-r from-amber-500 to-orange-400"
          badge={<GrowthBadge value={data.growthRate?.applications} />}
        />
      </div>

      {/* Today — Real-time platform activity banner */}
      <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-r from-slate-50 via-white to-blue-50/40 p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold tracking-wide text-emerald-700 uppercase">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              LIVE
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-950">
                Today — Real-time platform activity
              </h2>
              <p className="text-xs text-slate-500">
                Activity recorded since midnight server time
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {[
              { label: 'New Users', count: todayUsers, to: '/admin/users' },
              { label: 'Jobs Posted', count: todayJobs, to: '/admin/jobs' },
              { label: 'Applications', count: todayApps, to: '/admin/applications' },
            ].map(({ label, count, to }) => {
              const isActive = count > 0;
              return (
                <Link
                  key={label}
                  to={to}
                  className={`rounded-xl border px-4 py-2.5 transition-all ${
                    isActive
                      ? 'border-blue-200 bg-white shadow-2xs hover:border-blue-300'
                      : 'border-slate-200/70 bg-white/70 hover:bg-white'
                  }`}
                >
                  <p className="text-[11px] font-semibold text-slate-500">{label}</p>
                  <p
                    className={`tabular-nums mt-0.5 text-xl font-bold ${
                      isActive ? 'text-blue-700' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Application Status Distribution */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-950">
              Application Status Distribution
            </h2>
            <p className="text-xs text-slate-500">
              Click any stage below to filter the global applications pipeline
            </p>
          </div>
          <span className="tabular-nums text-xs font-semibold text-slate-500">
            {totalPipelineApps.toLocaleString()} total applications
          </span>
        </div>

        {/* Segmented pill bar */}
        <div className="relative mt-4">
          {totalPipelineApps === 0 ? (
            <div className="flex h-4 w-full items-center justify-center rounded-full bg-slate-100 text-[10px] font-medium text-slate-400">
              No application activity yet
            </div>
          ) : (
            <div className="flex h-4 w-full gap-1 overflow-hidden rounded-full bg-slate-100 p-0.5">
              {PIPELINE_SEGMENTS.map((seg) => {
                const count = statusMap[seg.key] || 0;
                if (count === 0) return null;
                const pct = (count / totalPipelineApps) * 100;
                return (
                  <Link
                    key={seg.key}
                    to={`/admin/applications?status=${seg.key}`}
                    onMouseEnter={() => setHoveredStage({ ...seg, count, pct })}
                    onMouseLeave={() => setHoveredStage(null)}
                    style={{ width: `${Math.max(pct, 3)}%` }}
                    className={`h-full rounded-full transition-opacity hover:opacity-85 ${seg.bar}`}
                    aria-label={`${seg.label}: ${count} applications`}
                  />
                );
              })}
            </div>
          )}

          {hoveredStage && (
            <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-900 px-2.5 py-1 text-xs font-medium text-white shadow-sm">
              <span className={`h-2 w-2 rounded-full ${hoveredStage.dot}`} />
              <span>{hoveredStage.label}:</span>
              <span className="tabular-nums font-bold">
                {hoveredStage.count} ({hoveredStage.pct.toFixed(1)}%)
              </span>
            </div>
          )}
        </div>

        {/* Clickable legend chips */}
        <div className="mt-4 flex flex-wrap gap-2">
          {PIPELINE_SEGMENTS.map((seg) => {
            const count = statusMap[seg.key] || 0;
            const pct = totalPipelineApps > 0 ? Math.round((count / totalPipelineApps) * 100) : 0;
            return (
              <Link
                key={seg.key}
                to={`/admin/applications?status=${seg.key}`}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${seg.pill}`}
              >
                <span className={`h-2 w-2 rounded-full ${seg.dot}`} />
                <span>{seg.label}</span>
                <span className="tabular-nums font-bold">{count}</span>
                <span className="tabular-nums opacity-70">({pct}%)</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Bottom Split Grid: Recent Users & Recent Jobs */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Recent Users */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-950">Recent Users</h2>
              <p className="text-xs text-slate-500">Latest registrations across Tamil Nadu</p>
            </div>
            <Link
              to="/admin/users"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {!data.recentUsers?.length ? (
            <div className="p-8 text-center">
              <Users className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-500">No recent users found</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentUsers.map((u, idx) => {
                const displayName =
                  u.role === 'company' && u.companyName
                    ? u.companyName
                    : `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'User';
                return (
                  <div
                    key={u._id}
                    className="group flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/90"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          AVATAR_TONES[idx % AVATAR_TONES.length]
                        }`}
                      >
                        {getInitials(u.firstName, u.lastName)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {displayName}
                        </p>
                        <p className="truncate text-xs text-slate-500">{u.email}</p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span
                        className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                          ROLE_BADGE_MAP[u.role] || 'bg-slate-100 text-slate-700 ring-slate-200'
                        }`}
                      >
                        {ROLE_LABEL_MAP[u.role] || u.role}
                      </span>
                      <span className="hidden text-[11px] text-slate-400 sm:inline">
                        {formatDate(u.createdAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedUserId(u._id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 opacity-90 transition-all hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 lg:opacity-0 lg:group-hover:opacity-100"
                      >
                        <Eye className="h-3 w-3" />
                        View
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Jobs */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-950">Recent Jobs</h2>
              <p className="text-xs text-slate-500">Newest openings published on ThiranJobs</p>
            </div>
            <Link
              to="/admin/jobs"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {!data.recentJobs?.length ? (
            <div className="p-8 text-center">
              <Briefcase className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-500">No recent job postings</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentJobs.map((job) => (
                <Link
                  key={job._id}
                  to={`/admin/jobs?search=${encodeURIComponent(job.title || '')}`}
                  className="group flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/90"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
                      <Briefcase className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                        {job.title}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {job.company?.companyName || 'Employer'}
                        {job.district || job.location ? ` • ${job.district || job.location}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-700">
                      {formatJobType(job.type)}
                    </span>
                    <span
                      title={job.isActive ? 'Active' : 'Paused'}
                      className={`h-2 w-2 rounded-full ${
                        job.isActive ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    />
                    <span className="hidden text-[11px] text-slate-400 sm:inline">
                      {formatDate(job.createdAt)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* User Snapshot Drawer */}
      <UserQuickDrawer userId={selectedUserId} onClose={() => setSelectedUserId(null)} />
    </div>
  );
};

export default AdminDashboard;
