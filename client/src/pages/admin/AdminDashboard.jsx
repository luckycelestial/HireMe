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
  Phone,
  MapPin,
  Calendar,
  AlertCircle,
  RefreshCw,
  Download,
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as adminService from '../../api/adminService';
import { formatDate, getInitials, triggerBlobDownload } from '../../utils/helpers';

const ROLE_BADGE_MAP = {
  admin: 'bg-rose-50 text-rose-700 ring-rose-200/70',
  company: 'bg-[#F4E3E4] text-[#9E1B24] ring-[#E8C5C7]',
  candidate: 'bg-teal-50 text-teal-700 ring-teal-200/70',
};

const ROLE_LABEL_MAP = {
  admin: 'Admin',
  company: 'Company',
  candidate: 'Candidate',
};

const AVATAR_TONES = [
  'bg-[#EFE6D8] text-[#3D1E10]',
  'bg-[#F4E3E4] text-[#9E1B24]',
  'bg-[#E3F1E8] text-[#25643E]',
  'bg-[#F8ECD9] text-[#8A5A19]',
];

const PIPELINE_SEGMENTS = [
  { key: 'pending', label: 'Pending', bar: 'bg-[#C48A3A]', dot: 'bg-[#C48A3A]', pill: 'clay-recessed text-[#523324] hover:bg-[#E5DACA]' },
  { key: 'reviewed', label: 'Reviewed', bar: 'bg-[#7D5E4C]', dot: 'bg-[#7D5E4C]', pill: 'clay-recessed text-[#523324] hover:bg-[#E5DACA]' },
  { key: 'shortlisted', label: 'Shortlisted', bar: 'bg-[#9E1B24]', dot: 'bg-[#9E1B24]', pill: 'clay-recessed text-[#9E1B24] hover:bg-[#E5DACA]' },
  { key: 'hired', label: 'Hired', bar: 'bg-[#25643E]', dot: 'bg-[#25643E]', pill: 'clay-recessed text-[#25643E] hover:bg-[#E5DACA]' },
  { key: 'rejected', label: 'Rejected', bar: 'bg-[#3D1E10]', dot: 'bg-[#3D1E10]', pill: 'clay-recessed text-[#3D1E10] hover:bg-[#E5DACA]' },
];

const formatJobType = (type) => {
  if (!type) return 'General';
  return type.replace(/-/g, ' ');
};

const formatContact = (u) => {
  if (u?.phone) return u.phone;
  if (u?.district) return u.district;
  return 'Mobile not set';
};

const GrowthBadge = ({ value, suffix = 'vs last 30d' }) => {
  const num = typeof value === 'number' ? value : 0;
  const positive = num > 0;
  const negative = num < 0;

  return (
    <span
      className={`tabular-nums inline-flex items-center gap-1 text-xs font-semibold ${
        positive
          ? 'text-[#25643E]'
          : negative
            ? 'text-[#9E1B24]'
            : 'text-[#7D5E4C]'
      }`}
    >
      {positive ? (
        <TrendingUp className="h-3.5 w-3.5" />
      ) : negative ? (
        <TrendingDown className="h-3.5 w-3.5" />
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
  badge,
  ratioBar,
}) => (
  <div className="clay-card p-5">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-bold tracking-wide text-[#7D5E4C] uppercase">
          {title}
        </p>
        <p className="tabular-nums mt-2 text-3xl font-extrabold tracking-tight text-[#3D1E10]">
          {(value ?? 0).toLocaleString()}
        </p>
      </div>
      <span className="clay-recessed flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#3D1E10]">
        <Icon className="h-5 w-5" />
      </span>
    </div>

    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs font-medium text-[#7D5E4C]">{subtext}</span>
      {badge}
    </div>

    {typeof ratioBar === 'number' && (
      <div className="clay-recessed mt-2.5 h-2 w-full overflow-hidden rounded-md">
        <div
          className="h-full rounded-md bg-[#25643E] transition-all duration-500"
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
    <div className="pointer-events-none fixed inset-0 z-50 flex justify-end">
      <div className="pointer-events-auto flex-1" onClick={onClose} />
      <div className="clay-card pointer-events-auto flex h-full w-full max-w-md flex-col rounded-none rounded-l-3xl shadow-[-12px_0_32px_-8px_rgba(61,30,16,0.18)]">
        <div className="flex items-center justify-between border-b border-[#EFE6D8] px-6 py-4">
          <h3 className="text-base font-bold text-[#3D1E10]">User Snapshot</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-[#9A7B68] transition-colors hover:bg-[#EFE6D8] hover:text-[#523324]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 animate-pulse rounded-lg bg-[#E5DACA]" />
                <div className="space-y-2">
                  <div className="h-4 w-36 animate-pulse rounded bg-[#E5DACA]" />
                  <div className="h-3 w-48 animate-pulse rounded bg-[#EFE6D8]" />
                </div>
              </div>
              <div className="h-28 animate-pulse rounded-xl bg-[#EFE6D8]" />
            </div>
          ) : !user ? (
            <div className="rounded-xl border border-[#E5DACA] bg-[#FAF5EC] p-6 text-center text-sm text-[#7D5E4C]">
              Unable to load user details.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#F4E3E4] text-sm font-bold text-[#9E1B24]">
                  {getInitials(user.firstName, user.lastName)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold text-[#3D1E10]">
                    {user.role === 'company' && user.companyName
                      ? user.companyName
                      : `${user.firstName || ''} ${user.lastName || ''}`.trim()}
                  </p>
                  <p className="truncate text-xs text-[#7D5E4C]">{formatContact(user)}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span className={ROLE_BADGE_MAP[user.role] ? 'text-[#523324]' : 'text-[#523324]'}>
                      {ROLE_LABEL_MAP[user.role] || user.role}
                    </span>
                    <span className="text-[#9A7B68]">·</span>
                    <span className={user.isActive !== false ? 'text-[#25643E]' : 'text-[#9E1B24]'}>
                      {user.isActive !== false ? 'Active' : 'Suspended'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="clay-recessed divide-y divide-[#E2D4C0] rounded-2xl">
                <div className="flex items-center gap-2.5 px-4 py-3 text-xs font-semibold text-[#523324]">
                  <Phone className="h-4 w-4 text-[#7D5E4C]" />
                  <span className="truncate">{formatContact(user)}</span>
                </div>
                {(user.district || user.city || user.companyLocation) && (
                  <div className="flex items-center gap-2.5 px-4 py-3 text-xs text-[#664939]">
                    <MapPin className="h-4 w-4 text-[#9A7B68]" />
                    <span>{user.companyLocation || [user.city, user.district].filter(Boolean).join(', ')}</span>
                  </div>
                )}
                <div className="flex items-center gap-2.5 px-4 py-3 text-xs text-[#664939]">
                  <Calendar className="h-4 w-4 text-[#9A7B68]" />
                  <span>Joined {formatDate(user.createdAt)}</span>
                </div>
              </div>

              {user.role === 'company' && user.companyDescription && (
                <div>
                  <h4 className="text-xs font-bold tracking-wider text-[#9A7B68] uppercase">
                    About Company
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#664939]">
                    {user.companyDescription}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-[#EFE6D8] px-6 py-4">
          <Link
            to="/admin/users"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#9E1B24] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#8A161E]"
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
              className="h-32 animate-pulse rounded-2xl border border-[#E5DACA] bg-[#FFFDF9] p-5"
            />
          ))}
        </div>
        <div className="h-24 animate-pulse rounded-2xl border border-[#E5DACA] bg-[#FFFDF9]" />
        <div className="h-36 animate-pulse rounded-2xl border border-[#E5DACA] bg-[#FFFDF9]" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl border border-[#E5DACA] bg-[#FFFDF9]" />
          <div className="h-80 animate-pulse rounded-2xl border border-[#E5DACA] bg-[#FFFDF9]" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-[#FFFDF9] p-8 text-center shadow-sm">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-base font-bold text-[#3D1E10]">Dashboard unavailable</h2>
        <p className="mt-1 text-sm text-[#7D5E4C]">{error || 'Unable to load dashboard data.'}</p>
        <button
          type="button"
          onClick={fetchDashboard}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#9E1B24] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8A161E]"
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
          <h1 className="text-xl font-bold tracking-tight text-[#3D1E10] sm:text-2xl">
            Platform Operations Overview
          </h1>
          <p className="mt-0.5 text-sm text-[#7D5E4C]">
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
            onClick={async () => {
              try {
                const blob = await adminService.exportAllDataExcel();
                triggerBlobDownload(blob, `ThiranJobs-All-Data-${new Date().toISOString().slice(0, 10)}.xlsx`);
                toast.success('Excel workbook downloaded.');
              } catch {
                toast.error('Failed to export Excel.');
              }
            }}
            className="clay-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
          >
            <Download className="h-3.5 w-3.5" />
            Export All (.xlsx)
          </button>
          <button
            type="button"
            onClick={fetchDashboard}
            className="clay-btn-cream inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#7D5E4C]" />
            Refresh
          </button>
        </div>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard
          title="Total Users"
          value={data.totalUsers}
          subtext={`${data.activeUsers ?? 0} active • ${data.inactiveUsers ?? 0} suspended`}
          icon={Users}
          badge={<GrowthBadge value={data.growthRate?.users} />}
        />

        <KpiCard
          title="Candidates"
          value={data.totalCandidates}
          subtext={`${candidateSharePct}% of registered accounts`}
          icon={UserCheck}
          badge={
            <Link
              to="/admin/users?role=candidate"
              className="text-xs font-bold text-[#9E1B24] hover:underline"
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
          badge={
            (data.pendingVerifications || 0) > 0 ? (
              <Link
                to="/admin/moderation?tab=verifications"
                className="tabular-nums text-xs font-bold text-[#9E1B24] hover:underline"
              >
                {data.pendingVerifications} pending verification
              </Link>
            ) : (
              <span className="text-xs font-semibold text-[#25643E]">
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
          badge={<GrowthBadge value={data.growthRate?.jobs} />}
        />

        <KpiCard
          title="Active Jobs"
          value={data.activeJobs}
          subtext={`${data.activeJobs ?? 0} / ${data.totalJobs ?? 0} live openings (${activeJobsPct}%)`}
          icon={CheckCircle2}
          ratioBar={activeJobsPct}
          badge={
            <span className="tabular-nums text-xs font-semibold text-[#7D5E4C]">
              {data.inactiveJobs ?? 0} paused
            </span>
          }
        />

        <KpiCard
          title="Total Applications"
          value={data.totalApplications}
          subtext="Candidate submissions across roles"
          icon={FileText}
          badge={<GrowthBadge value={data.growthRate?.applications} />}
        />
      </div>

      {/* Today — Platform Activity */}
      <div className="clay-card p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#3D1E10]">
              Today — Platform activity
            </h2>
            <p className="text-xs text-[#7D5E4C]">
              Activity recorded since midnight server time
            </p>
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
                  className="clay-recessed rounded-xl px-4 py-2.5 transition-colors hover:bg-[#E5DACA]"
                >
                  <p className="text-[11px] font-semibold text-[#7D5E4C]">{label}</p>
                  <p
                    className={`tabular-nums mt-0.5 text-xl font-bold ${
                      isActive ? 'text-[#9E1B24]' : 'text-[#523324]'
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
      <div className="clay-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#3D1E10]">
              Application Status Distribution
            </h2>
            <p className="text-xs text-[#7D5E4C]">
              Click any stage below to filter the global applications pipeline
            </p>
          </div>
          <span className="tabular-nums text-xs font-semibold text-[#7D5E4C]">
            {totalPipelineApps.toLocaleString()} total applications
          </span>
        </div>

        {/* Segmented pill bar */}
        <div className="relative mt-4">
          {totalPipelineApps === 0 ? (
            <div className="flex h-4 w-full items-center justify-center rounded-lg bg-[#EFE6D8] text-[10px] font-medium text-[#9A7B68]">
              No application activity yet
            </div>
          ) : (
            <div className="flex h-4 w-full gap-1 overflow-hidden rounded-lg bg-[#EFE6D8] p-0.5">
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
                    className={`h-full rounded-lg transition-opacity hover:opacity-85 ${seg.bar}`}
                    aria-label={`${seg.label}: ${count} applications`}
                  />
                );
              })}
            </div>
          )}

          {hoveredStage && (
            <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-[#E5DACA] bg-[#3D1E10] px-2.5 py-1 text-xs font-medium text-white shadow-sm">
              <span className={`h-2 w-2 rounded-lg ${hoveredStage.dot}`} />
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
                <span className={`h-2 w-2 rounded-lg ${seg.dot}`} />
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
        <section className="overflow-hidden clay-card shadow-sm">
          <div className="flex items-center justify-between border-b border-[#EFE6D8] px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-[#3D1E10]">Recent Users</h2>
              <p className="text-xs text-[#7D5E4C]">Latest registrations across Tamil Nadu</p>
            </div>
            <Link
              to="/admin/users"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#9E1B24] hover:text-[#9E1B24]"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {!data.recentUsers?.length ? (
            <div className="p-8 text-center">
              <Users className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-[#7D5E4C]">No recent users found</p>
            </div>
          ) : (
            <div className="divide-y divide-[#EFE6D8]">
              {data.recentUsers.map((u, idx) => {
                const displayName =
                  u.role === 'company' && u.companyName
                    ? u.companyName
                    : `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'User';
                return (
                  <div
                    key={u._id}
                    className="group flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#FAF5EC]/90"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          AVATAR_TONES[idx % AVATAR_TONES.length]
                        }`}
                      >
                        {getInitials(u.firstName, u.lastName)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#3D1E10]">
                          {displayName}
                        </p>
                        <p className="truncate text-xs text-[#7D5E4C]">{formatContact(u)}</p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="text-xs font-semibold text-[#523324]">
                        {ROLE_LABEL_MAP[u.role] || u.role}
                      </span>
                      <span className="hidden text-[11px] text-[#9A7B68] sm:inline">
                        {formatDate(u.createdAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedUserId(u._id)}
                        className="clay-btn-cream inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold"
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
        <section className="overflow-hidden clay-card shadow-sm">
          <div className="flex items-center justify-between border-b border-[#EFE6D8] px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-[#3D1E10]">Recent Jobs</h2>
              <p className="text-xs text-[#7D5E4C]">Newest openings published on ThiranJobs</p>
            </div>
            <Link
              to="/admin/jobs"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#9E1B24] hover:text-[#9E1B24]"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {!data.recentJobs?.length ? (
            <div className="p-8 text-center">
              <Briefcase className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-[#7D5E4C]">No recent job postings</p>
            </div>
          ) : (
            <div className="divide-y divide-[#EFE6D8]">
              {data.recentJobs.map((job) => (
                <Link
                  key={job._id}
                  to={`/admin/jobs?search=${encodeURIComponent(job.title || '')}`}
                  className="group flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#FAF5EC]/90"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="clay-recessed flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#9E1B24]">
                      <Briefcase className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#3D1E10] group-hover:text-[#9E1B24]">
                        {job.title}
                      </p>
                      <p className="truncate text-xs text-[#7D5E4C]">
                        {job.company?.companyName || 'Employer'}
                        {job.district || job.location ? ` • ${job.district || job.location}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="text-xs font-medium capitalize text-[#664939]">
                      {formatJobType(job.type)}
                    </span>
                    <span className="hidden text-[11px] text-[#9A7B68] sm:inline">
                      {formatDate(job.createdAt)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* North Indian (Hindi) Worker Requests */}
      <section className="overflow-hidden clay-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE6D8] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[#3D1E10]">
              North Indian (Hindi) Worker Requests
            </h2>
            <p className="text-xs text-[#7D5E4C]">
              Direct manpower requests submitted by companies
            </p>
          </div>
          <span className="text-xs font-bold text-[#9E1B24]">
            {data.pendingWorkerRequests ?? 0} pending
          </span>
        </div>

        {!data.recentWorkerRequests?.length ? (
          <div className="p-8 text-center">
            <Users className="mx-auto h-8 w-8 text-[#9A7B68]" />
            <p className="mt-2 text-sm font-medium text-[#7D5E4C]">
              No North Indian worker requests yet
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EFE6D8]">
            {data.recentWorkerRequests.map((wr) => {
              const compName =
                wr.company?.companyName ||
                `${wr.company?.firstName || ''} ${wr.company?.lastName || ''}`.trim() ||
                'Company';
              const updateReq = async (nextStatus) => {
                try {
                  await adminService.updateWorkerRequestStatus(wr._id, { status: nextStatus });
                  toast.success(`Marked as ${nextStatus}`);
                  fetchDashboard();
                } catch {
                  toast.error('Failed to update request');
                }
              };

              return (
                <div
                  key={wr._id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-[#3D1E10]">
                        {wr.workerCount} × {wr.jobTitle}
                      </span>
                      <span className="text-xs font-semibold text-[#664939]">
                        by {compName}
                      </span>
                      <span
                        className={`text-xs font-bold capitalize ${
                          wr.status === 'fulfilled'
                            ? 'text-[#25643E]'
                            : wr.status === 'contacted'
                              ? 'text-[#8A5A19]'
                              : wr.status === 'closed'
                                ? 'text-[#7D5E4C]'
                                : 'text-[#9E1B24]'
                        }`}
                      >
                        · {wr.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#664939]">
                      {wr.city ? `${wr.city}, ` : ''}
                      {wr.district}
                      {wr.contactPhone || wr.company?.phone
                        ? ` · ${wr.contactPhone || wr.company?.phone}`
                        : ''}
                      {wr.salaryOffered ? ` · ${wr.salaryOffered}` : ''}
                      {wr.accommodationProvided ? ' · Room Provided' : ''}
                      {wr.foodProvided ? ' · Food Provided' : ''}
                      {' · '}
                      {formatDate(wr.createdAt)}
                    </p>
                    {wr.notes && (
                      <p className="text-xs italic text-[#7D5E4C]">"{wr.notes}"</p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {wr.status !== 'contacted' && wr.status !== 'fulfilled' && (
                      <button
                        type="button"
                        onClick={() => updateReq('contacted')}
                        className="clay-btn-cream px-3 py-1.5 text-xs font-bold"
                      >
                        Mark Contacted
                      </button>
                    )}
                    {wr.status !== 'fulfilled' && (
                      <button
                        type="button"
                        onClick={() => updateReq('fulfilled')}
                        className="clay-btn-green px-3 py-1.5 text-xs font-bold"
                      >
                        Fulfilled
                      </button>
                    )}
                    {wr.status !== 'closed' && (
                      <button
                        type="button"
                        onClick={() => updateReq('closed')}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#7D5E4C] hover:bg-[#EFE6D8]"
                      >
                        Close
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* User Snapshot Drawer */}
      <UserQuickDrawer userId={selectedUserId} onClose={() => setSelectedUserId(null)} />
    </div>
  );
};

export default AdminDashboard;
