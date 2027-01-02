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
import * as workerRequestService from '../../api/workerRequestService';
import { getInitials, hasValidAdAccess, resolveMediaUrl } from '../../utils/helpers';
import { EXPERIENCE_LEVELS } from '../../utils/constants';
import { TN_ALL_DISTRICTS } from '../../utils/locationAliases';

const STATUS_STAGE = {
  pending: {
    bar: 'bg-[#B87442] shadow-[inset_0_2px_4px_rgba(255,255,255,0.32),inset_0_-3px_5px_rgba(110,60,24,0.45)]',
    swatch:
      'bg-[#B87442] shadow-[inset_0_2px_3px_rgba(255,255,255,0.32),inset_0_-2px_4px_rgba(110,60,24,0.45)]',
    badge:
      'bg-[#B87442] text-white shadow-[0_4px_10px_-3px_rgba(184,116,66,0.4),inset_0_2px_3px_rgba(255,255,255,0.3),inset_0_-3px_5px_rgba(110,60,24,0.45)]',
    avatar:
      'bg-[#B87442] text-white shadow-[0_6px_12px_-4px_rgba(184,116,66,0.4),inset_0_3px_4px_rgba(255,255,255,0.3),inset_0_-4px_6px_rgba(110,60,24,0.45)]',
    label: 'Applied',
  },
  contacted: {
    bar: 'bg-[#5C3A28] shadow-[inset_0_2px_4px_rgba(255,255,255,0.22),inset_0_-3px_5px_rgba(32,16,8,0.5)]',
    swatch:
      'bg-[#5C3A28] shadow-[inset_0_2px_3px_rgba(255,255,255,0.22),inset_0_-2px_4px_rgba(32,16,8,0.5)]',
    badge:
      'bg-[#5C3A28] text-white shadow-[0_4px_10px_-3px_rgba(92,58,40,0.4),inset_0_2px_3px_rgba(255,255,255,0.22),inset_0_-3px_5px_rgba(32,16,8,0.5)]',
    avatar:
      'bg-[#5C3A28] text-white shadow-[0_6px_12px_-4px_rgba(92,58,40,0.4),inset_0_3px_4px_rgba(255,255,255,0.22),inset_0_-4px_6px_rgba(32,16,8,0.5)]',
    label: 'Contacted',
  },
  not_selected: {
    bar: 'bg-[#9E8B7B] shadow-[inset_0_2px_4px_rgba(255,255,255,0.28),inset_0_-3px_5px_rgba(95,78,64,0.4)]',
    swatch:
      'bg-[#9E8B7B] shadow-[inset_0_2px_3px_rgba(255,255,255,0.28),inset_0_-2px_4px_rgba(95,78,64,0.4)]',
    badge:
      'bg-[#9E8B7B] text-white shadow-[0_4px_10px_-3px_rgba(158,139,123,0.4),inset_0_2px_3px_rgba(255,255,255,0.25),inset_0_-3px_5px_rgba(95,78,64,0.4)]',
    avatar:
      'bg-[#9E8B7B] text-white shadow-[0_6px_12px_-4px_rgba(158,139,123,0.4),inset_0_3px_4px_rgba(255,255,255,0.25),inset_0_-4px_6px_rgba(95,78,64,0.4)]',
    label: 'Not Selected',
  },
  reviewed: {
    bar: 'bg-[#5C3A28] shadow-[inset_0_2px_4px_rgba(255,255,255,0.22),inset_0_-3px_5px_rgba(32,16,8,0.5)]',
    swatch:
      'bg-[#5C3A28] shadow-[inset_0_2px_3px_rgba(255,255,255,0.22),inset_0_-2px_4px_rgba(32,16,8,0.5)]',
    badge:
      'bg-[#5C3A28] text-white shadow-[0_4px_10px_-3px_rgba(92,58,40,0.4),inset_0_2px_3px_rgba(255,255,255,0.22),inset_0_-3px_5px_rgba(32,16,8,0.5)]',
    avatar:
      'bg-[#5C3A28] text-white shadow-[0_6px_12px_-4px_rgba(92,58,40,0.4),inset_0_3px_4px_rgba(255,255,255,0.22),inset_0_-4px_6px_rgba(32,16,8,0.5)]',
    label: 'Reviewed',
  },
  shortlisted: {
    bar: 'bg-[#9E1B24] shadow-[inset_0_2px_4px_rgba(255,255,255,0.32),inset_0_-3px_5px_rgba(74,9,13,0.5)]',
    swatch:
      'bg-[#9E1B24] shadow-[inset_0_2px_3px_rgba(255,255,255,0.32),inset_0_-2px_4px_rgba(74,9,13,0.5)]',
    badge:
      'bg-[#9E1B24] text-white shadow-[0_4px_10px_-3px_rgba(158,27,36,0.45),inset_0_2px_3px_rgba(255,255,255,0.3),inset_0_-3px_5px_rgba(74,9,13,0.5)]',
    avatar:
      'bg-[#9E1B24] text-white shadow-[0_6px_12px_-4px_rgba(158,27,36,0.45),inset_0_3px_4px_rgba(255,255,255,0.3),inset_0_-4px_6px_rgba(74,9,13,0.5)]',
    label: 'Shortlisted',
  },
  interviewed: {
    bar: 'bg-[#3D1E10] shadow-[inset_0_2px_4px_rgba(255,255,255,0.2),inset_0_-3px_5px_rgba(15,6,2,0.55)]',
    swatch:
      'bg-[#3D1E10] shadow-[inset_0_2px_3px_rgba(255,255,255,0.2),inset_0_-2px_4px_rgba(15,6,2,0.55)]',
    badge:
      'bg-[#3D1E10] text-white shadow-[0_4px_10px_-3px_rgba(61,30,16,0.4),inset_0_2px_3px_rgba(255,255,255,0.2),inset_0_-3px_5px_rgba(15,6,2,0.55)]',
    avatar:
      'bg-[#3D1E10] text-white shadow-[0_6px_12px_-4px_rgba(61,30,16,0.4),inset_0_3px_4px_rgba(255,255,255,0.2),inset_0_-4px_6px_rgba(15,6,2,0.55)]',
    label: 'Interviewed',
  },
  offered: {
    bar: 'bg-[#7B1219] shadow-[inset_0_2px_4px_rgba(255,255,255,0.28),inset_0_-3px_5px_rgba(52,6,9,0.5)]',
    swatch:
      'bg-[#7B1219] shadow-[inset_0_2px_3px_rgba(255,255,255,0.28),inset_0_-2px_4px_rgba(52,6,9,0.5)]',
    badge:
      'bg-[#7B1219] text-white shadow-[0_4px_10px_-3px_rgba(123,18,25,0.45),inset_0_2px_3px_rgba(255,255,255,0.28),inset_0_-3px_5px_rgba(52,6,9,0.5)]',
    avatar:
      'bg-[#7B1219] text-white shadow-[0_6px_12px_-4px_rgba(123,18,25,0.45),inset_0_3px_4px_rgba(255,255,255,0.28),inset_0_-4px_6px_rgba(52,6,9,0.5)]',
    label: 'Offered',
  },
  hired: {
    bar: 'bg-[#5E0D13] shadow-[inset_0_2px_4px_rgba(255,255,255,0.28),inset_0_-3px_5px_rgba(38,4,6,0.55)]',
    swatch:
      'bg-[#5E0D13] shadow-[inset_0_2px_3px_rgba(255,255,255,0.28),inset_0_-2px_4px_rgba(38,4,6,0.55)]',
    badge:
      'bg-[#5E0D13] text-white shadow-[0_4px_10px_-3px_rgba(94,13,19,0.45),inset_0_2px_3px_rgba(255,255,255,0.28),inset_0_-3px_5px_rgba(38,4,6,0.55)]',
    avatar:
      'bg-[#5E0D13] text-white shadow-[0_6px_12px_-4px_rgba(94,13,19,0.45),inset_0_3px_4px_rgba(255,255,255,0.28),inset_0_-4px_6px_rgba(38,4,6,0.55)]',
    label: 'Hired',
  },
  rejected: {
    bar: 'bg-[#9E8B7B] shadow-[inset_0_2px_4px_rgba(255,255,255,0.28),inset_0_-3px_5px_rgba(95,78,64,0.4)]',
    swatch:
      'bg-[#9E8B7B] shadow-[inset_0_2px_3px_rgba(255,255,255,0.28),inset_0_-2px_4px_rgba(95,78,64,0.4)]',
    badge:
      'bg-[#9E8B7B] text-white shadow-[0_4px_10px_-3px_rgba(158,139,123,0.4),inset_0_2px_3px_rgba(255,255,255,0.25),inset_0_-3px_5px_rgba(95,78,64,0.4)]',
    avatar:
      'bg-[#9E8B7B] text-white shadow-[0_6px_12px_-4px_rgba(158,139,123,0.4),inset_0_3px_4px_rgba(255,255,255,0.25),inset_0_-4px_6px_rgba(95,78,64,0.4)]',
    label: 'Rejected',
  },
};

const CLAY_CARD =
  'rounded-3xl bg-[#FFFDF9] shadow-[0_12px_26px_-8px_rgba(61,30,16,0.1),inset_0_4px_8px_#FFFFFF,inset_0_-5px_10px_rgba(210,194,170,0.28)]';

const CLAY_RECESSED =
  'rounded-2xl bg-[#EFE6D8] shadow-[inset_0_3px_7px_rgba(61,30,16,0.12),inset_0_-2px_4px_#FFFFFF]';

const DashboardSkeleton = () => (
  <div className="animate-pulse space-y-6">
    <div className="space-y-2">
      <div className="h-8 w-80 rounded-2xl bg-[#E4D8C3]" />
      <div className="h-4 w-56 rounded-xl bg-[#E4D8C3]" />
    </div>
    <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className={`h-36 ${CLAY_CARD}`} />
      ))}
    </div>
    <div className={`h-36 ${CLAY_CARD}`} />
    <div className="grid gap-6 lg:grid-cols-12">
      <div className={`h-80 ${CLAY_CARD} lg:col-span-7`} />
      <div className={`h-80 ${CLAY_CARD} lg:col-span-5`} />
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
    <section className={`${CLAY_CARD} p-6 sm:p-7`}>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#3D1E10]">
            Application Pipeline
          </h2>
          <p className="mt-0.5 text-sm text-[#664939]">
            Stage distribution across all active openings
          </p>
        </div>
        <span className="rounded-xl bg-[#F3ECE0] px-3.5 py-1.5 text-sm font-bold tabular-nums text-[#3D1E10] shadow-[inset_0_2px_4px_#FFFFFF,inset_0_-3px_6px_rgba(186,168,140,0.3)]">
          {total} {total === 1 ? 'applicant' : 'applicants'}
        </span>
      </div>

      {total === 0 ? (
        <div className={`${CLAY_RECESSED} p-6 text-center`}>
          <p className="text-sm font-medium text-[#664939]">
            No applications received yet. Publish a job opening to start building your pipeline.
          </p>
        </div>
      ) : (
        <>
          <div className={`flex h-6 w-full gap-1 overflow-hidden p-1.5 ${CLAY_RECESSED}`}>
            {segments.map(({ status, percentage, bar, label }) => (
              <div
                key={status}
                className={`${bar} rounded-xl transition-all duration-500`}
                style={{ width: `${percentage}%` }}
                title={`${label}: ${percentage}%`}
              />
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-2.5">
            {segments.map(({ status, count, percentage, swatch, label }) => (
              <div key={status} className="inline-flex items-center gap-2.5 text-sm">
                <span className={`h-3.5 w-3.5 rounded-md ${swatch}`} />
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
    <section className={`flex flex-col ${CLAY_CARD} lg:col-span-7`}>
      <div className="flex items-center justify-between gap-2 px-7 pt-6 pb-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#3D1E10]">
            Recent Applications
          </h2>
          <p className="mt-0.5 text-sm text-[#664939]">Latest candidates for your openings</p>
        </div>
        <Link
          to="/company/applicants"
          className="inline-flex items-center gap-1.5 rounded-2xl bg-[#FAF5EC] px-4 py-2 text-sm font-bold text-[#3D1E10] shadow-[0_6px_14px_-4px_rgba(61,30,16,0.14),inset_0_3px_5px_#FFFFFF,inset_0_-4px_8px_rgba(186,168,140,0.35)] transition-all hover:bg-[#F3ECE0] active:scale-[0.98]"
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
        <div className="space-y-2.5 px-5 pb-6">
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
              badge:
                'bg-[#856B59] text-white shadow-[0_4px_10px_-3px_rgba(133,107,89,0.4),inset_0_2px_3px_rgba(255,255,255,0.25),inset_0_-3px_5px_rgba(68,52,41,0.45)]',
              avatar:
                'bg-[#856B59] text-white shadow-[0_6px_12px_-4px_rgba(133,107,89,0.4),inset_0_3px_4px_rgba(255,255,255,0.25),inset_0_-4px_6px_rgba(68,52,41,0.45)]',
              label: app.status || 'Pending',
            };
            const appliedDate = new Date(app.createdAt).toLocaleDateString('en-IN', {
              month: 'short',
              day: 'numeric',
            });

            return (
              <div
                key={app._id}
                className="flex flex-col justify-between gap-3 rounded-2xl bg-[#F5EFE4] px-4 py-3.5 shadow-[inset_0_3px_6px_#FFFFFF,inset_0_-4px_8px_rgba(186,168,140,0.28)] transition-all hover:bg-[#EFE6D5] sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-4">
                  {candidate.avatar ? (
                    <img
                      src={resolveMediaUrl(candidate.avatar)}
                      alt={fullName}
                      className="h-11 w-11 shrink-0 rounded-2xl object-cover shadow-[0_6px_12px_-4px_rgba(61,30,16,0.25)]"
                    />
                  ) : (
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${stage.avatar}`}
                    >
                      {getInitials(candidate.firstName, candidate.lastName)}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="truncate text-[15px] font-bold text-[#3D1E10]">{fullName}</p>
                      <span
                        className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-[11px] font-bold tracking-wide uppercase ${stage.badge}`}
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

                <div className="flex shrink-0 items-center gap-2.5">
                  {candidate.phone && (
                    <a
                      href={`tel:${candidate.phone}`}
                      title={`Call ${candidate.phone}`}
                      onClick={() => {
                        if (navigator.clipboard?.writeText) {
                          navigator.clipboard.writeText(candidate.phone).catch(() => {});
                          toast.success(`Phone copied: ${candidate.phone}`);
                        }
                      }}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#25643E] px-3.5 text-sm font-bold text-white shadow-[0_6px_14px_-4px_rgba(37,100,62,0.45),inset_0_2px_4px_rgba(255,255,255,0.28),inset_0_-3px_6px_rgba(13,46,26,0.45)] transition-all hover:bg-[#1D5232] active:scale-[0.98]"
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
                    className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-[#9E1B24] px-3.5 text-sm font-bold text-white shadow-[0_6px_14px_-4px_rgba(158,27,36,0.42),inset_0_2px_4px_rgba(255,255,255,0.28),inset_0_-3px_6px_rgba(74,9,13,0.45)] transition-all hover:bg-[#8A161E] active:scale-[0.98] disabled:opacity-50"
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
    <section className={`flex flex-col ${CLAY_CARD} p-6 sm:p-7 lg:col-span-5`}>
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
        <div className={`mb-4 flex items-center justify-between px-4 py-3 text-xs ${CLAY_RECESSED}`}>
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
        <div className={`${CLAY_RECESSED} flex flex-1 items-center justify-center p-8 text-center`}>
          <p className="text-sm font-medium text-[#664939]">
            Monthly chart appears once applications arrive.
          </p>
        </div>
      ) : (
        <div className={`relative flex flex-1 flex-col justify-end px-4 pt-6 pb-4 ${CLAY_RECESSED}`}>
          <div className="relative flex h-full min-h-56 items-end justify-between gap-2">
            {monthlyData.map((item, idx) => {
              const hasValue = item.count > 0;
              const pct = hasValue ? Math.max((item.count / maxCount) * 100, 14) : 0;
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
                  <div className="flex w-full flex-1 items-end justify-center">
                    {hasValue ? (
                      <div
                        className="w-9 rounded-2xl bg-[#9E1B24] shadow-[0_6px_14px_-4px_rgba(158,27,36,0.45),inset_0_3px_6px_rgba(255,255,255,0.34),inset_0_-5px_8px_rgba(74,9,13,0.48)] transition-all duration-500 group-hover:bg-[#8A161E] sm:w-10"
                        style={{ height: `${pct}%` }}
                      />
                    ) : (
                      <div className="h-2 w-9 rounded-xl bg-[#D4C4AA] shadow-[inset_0_1px_2px_#FFFFFF] sm:w-10" />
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
  const [workerRequests, setWorkerRequests] = useState([]);
  const [showWorkerForm, setShowWorkerForm] = useState(false);
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqForm, setReqForm] = useState({
    jobTitle: '',
    workerCount: 5,
    district: user?.district || 'Chennai',
    city: '',
    salaryOffered: '',
    accommodationProvided: true,
    foodProvided: false,
    contactPhone: user?.phone || '',
    notes: '',
  });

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
        const [statsRes, reqRes] = await Promise.all([
          userService.getCompanyDashboardStats(),
          workerRequestService.getMyWorkerRequests().catch(() => ({ data: { requests: [] } })),
        ]);
        setStats(statsRes?.data || statsRes);
        setWorkerRequests(reqRes?.data?.requests || []);
      } catch (error) {
        toast.error(error.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardStats();
  }, []);

  const handleWorkerRequestSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReq(true);
    try {
      const res = await workerRequestService.createWorkerRequest(reqForm);
      const created = res?.data?.request;
      if (created) {
        setWorkerRequests((prev) => [created, ...prev]);
      }
      toast.success('North Indian (Hindi) worker request sent to Admin!');
      setShowWorkerForm(false);
      setReqForm((prev) => ({
        ...prev,
        jobTitle: '',
        workerCount: 5,
        city: '',
        salaryOffered: '',
        notes: '',
      }));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not submit request');
    } finally {
      setSubmittingReq(false);
    }
  };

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
      <div>
        <p className="text-xs font-bold tracking-wider text-[#856B59] uppercase">
          {formattedDate}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#3D1E10] sm:text-3xl">
          Welcome back, {companyName}
        </h1>
      </div>

      {/* Ad Access Alert */}
      {!hasValidAdAccess(user) && (
        <div className="flex flex-col justify-between gap-3 rounded-3xl bg-[#FAF0DC] p-5 shadow-[0_10px_22px_-8px_rgba(184,110,26,0.22),inset_0_4px_8px_#FFFFFF,inset_0_-5px_10px_rgba(212,175,112,0.35)] sm:flex-row sm:items-center">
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
            className="shrink-0 rounded-2xl bg-[#C4761C] px-4 py-2.5 text-center text-xs font-bold text-white shadow-[0_6px_14px_-4px_rgba(196,118,28,0.45),inset_0_2px_4px_rgba(255,255,255,0.32),inset_0_-3px_6px_rgba(110,60,8,0.45)] hover:bg-[#A66113] active:scale-[0.98]"
          >
            View Activation Steps
          </Link>
        </div>
      )}

      {/* Claymorphic KPI Cards */}
      <section className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        <Link
          to="/company/jobs"
          className={`${CLAY_CARD} p-6 transition-all hover:-translate-y-0.5 hover:bg-[#FAF5EC] active:scale-[0.99]`}
        >
          <p className="text-xs font-bold tracking-wider text-[#664939] uppercase">
            Total Jobs
          </p>
          <p className="mt-2.5 text-4xl font-extrabold tracking-tight tabular-nums text-[#3D1E10]">
            {totalJobs}
          </p>
          <p className="mt-2 text-sm font-medium text-[#856B59]">All posted openings</p>
        </Link>

        <Link
          to="/company/jobs"
          className={`${CLAY_CARD} p-6 transition-all hover:-translate-y-0.5 hover:bg-[#FAF5EC] active:scale-[0.99]`}
        >
          <p className="text-xs font-bold tracking-wider text-[#664939] uppercase">
            Active Listings
          </p>
          <p className="mt-2.5 text-4xl font-extrabold tracking-tight tabular-nums text-[#3D1E10]">
            {activeJobs}
          </p>
          <p className="mt-2 inline-flex items-center gap-2 text-sm font-bold text-[#9E1B24]">
            <span
              className={`h-3 w-3 rounded-md ${
                activeJobs > 0
                  ? 'bg-[#9E1B24] shadow-[inset_0_2px_3px_rgba(255,255,255,0.35),inset_0_-2px_3px_rgba(74,9,13,0.5)]'
                  : 'bg-[#C9BBA3]'
              }`}
            />
            {activeJobs > 0 ? `${activeJobs} live now` : 'None live'}
          </p>
        </Link>

        <Link
          to="/company/applicants"
          className={`${CLAY_CARD} p-6 transition-all hover:-translate-y-0.5 hover:bg-[#FAF5EC] active:scale-[0.99]`}
        >
          <p className="text-xs font-bold tracking-wider text-[#664939] uppercase">
            Total Applicants
          </p>
          <p className="mt-2.5 text-4xl font-extrabold tracking-tight tabular-nums text-[#3D1E10]">
            {totalApplications}
          </p>
          <p className="mt-2 text-sm font-medium text-[#856B59]">
            Across {totalJobs} {totalJobs === 1 ? 'opening' : 'openings'}
          </p>
        </Link>

        <Link
          to="/company/applicants"
          className={`group rounded-3xl p-6 transition-all ${
            pendingApplications > 0
              ? 'bg-[#9E1B24] text-white shadow-[0_16px_30px_-8px_rgba(158,27,36,0.45),inset_0_4px_8px_rgba(255,255,255,0.32),inset_0_-6px_12px_rgba(74,9,13,0.48)] hover:bg-[#8A161E] active:scale-[0.98]'
              : `${CLAY_CARD} text-[#3D1E10]`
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
      <div className="grid gap-5 sm:grid-cols-3">
        <Link
          to="/company/jobs"
          className={`group flex items-center justify-between ${CLAY_CARD} px-6 py-5 transition-all hover:bg-[#F5EFE4] active:scale-[0.99]`}
        >
          <div className="flex items-center gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#9E1B24] text-white shadow-[0_6px_14px_-4px_rgba(158,27,36,0.45),inset_0_3px_5px_rgba(255,255,255,0.32),inset_0_-4px_6px_rgba(74,9,13,0.45)]">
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
          className={`group flex items-center justify-between ${CLAY_CARD} px-6 py-5 transition-all hover:bg-[#F5EFE4] active:scale-[0.99]`}
        >
          <div className="flex items-center gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#B87442] text-white shadow-[0_6px_14px_-4px_rgba(184,116,66,0.45),inset_0_3px_5px_rgba(255,255,255,0.3),inset_0_-4px_6px_rgba(110,60,24,0.45)]">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <p className="text-base font-bold text-[#3D1E10] group-hover:text-[#9E1B24]">
                Review Applicants
              </p>
              <p className="text-sm font-medium text-[#664939]">
                Call, shortlist, or schedule interviews
              </p>
            </div>
          </div>
          <ArrowRight className="h-4.5 w-4.5 text-[#856B59] transition-transform group-hover:translate-x-0.5 group-hover:text-[#9E1B24]" />
        </Link>

        <Link
          to="/company/analytics"
          className={`group flex items-center justify-between ${CLAY_CARD} px-6 py-5 transition-all hover:bg-[#F5EFE4] active:scale-[0.99]`}
        >
          <div className="flex items-center gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#3D1E10] text-white shadow-[0_6px_14px_-4px_rgba(61,30,16,0.4),inset_0_3px_5px_rgba(255,255,255,0.22),inset_0_-4px_6px_rgba(15,6,2,0.5)]">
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

      {/* Request North Indian (Hindi) Workers */}
      <section className={`${CLAY_CARD} p-6 sm:p-7`}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-extrabold text-[#3D1E10]">
              Request North Indian (Hindi) Workers
            </h2>
            <p className="mt-0.5 text-sm text-[#664939]">
              Need Hindi-speaking staff (helpers, loaders, cooks, operators)? Submit a request directly to the ThiranJobs Admin team.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowWorkerForm((prev) => !prev)}
            className="clay-btn-primary shrink-0 px-5 py-2.5 text-sm font-bold"
          >
            {showWorkerForm ? 'Close Form' : '+ Request Hindi Workers'}
          </button>
        </div>

        {showWorkerForm && (
          <form
            onSubmit={handleWorkerRequestSubmit}
            className="clay-recessed mt-5 space-y-4 rounded-2xl p-5"
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-[#523324]">
                  Job Role Needed *
                </label>
                <input
                  type="text"
                  required
                  value={reqForm.jobTitle}
                  onChange={(e) => setReqForm((p) => ({ ...p, jobTitle: e.target.value }))}
                  placeholder="e.g. Factory Helper / Loader / Cook"
                  className="mt-1.5 w-full rounded-xl bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-semibold text-[#3D1E10] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#523324]">
                  Number of Workers *
                </label>
                <input
                  type="number"
                  min="1"
                  max="5000"
                  required
                  value={reqForm.workerCount}
                  onChange={(e) => setReqForm((p) => ({ ...p, workerCount: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-semibold text-[#3D1E10] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#523324]">
                  District *
                </label>
                <select
                  value={reqForm.district}
                  onChange={(e) => setReqForm((p) => ({ ...p, district: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-semibold text-[#3D1E10] outline-none"
                >
                  {TN_ALL_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#523324]">
                  City / Industrial Area
                </label>
                <input
                  type="text"
                  value={reqForm.city}
                  onChange={(e) => setReqForm((p) => ({ ...p, city: e.target.value }))}
                  placeholder="e.g. Ambattur, Peelamedu, Hosur"
                  className="mt-1.5 w-full rounded-xl bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-[#3D1E10] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#523324]">
                  Salary Offered
                </label>
                <input
                  type="text"
                  value={reqForm.salaryOffered}
                  onChange={(e) => setReqForm((p) => ({ ...p, salaryOffered: e.target.value }))}
                  placeholder="e.g. ₹15,000 - ₹18,000 / month"
                  className="mt-1.5 w-full rounded-xl bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-[#3D1E10] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#523324]">
                  Contact Phone
                </label>
                <input
                  type="text"
                  value={reqForm.contactPhone}
                  onChange={(e) => setReqForm((p) => ({ ...p, contactPhone: e.target.value }))}
                  placeholder="+91..."
                  className="mt-1.5 w-full rounded-xl bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-[#3D1E10] outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#FFFDF9] px-4 py-2 text-xs font-bold text-[#3D1E10]">
                <input
                  type="checkbox"
                  checked={reqForm.accommodationProvided}
                  onChange={(e) =>
                    setReqForm((p) => ({ ...p, accommodationProvided: e.target.checked }))
                  }
                  className="h-4 w-4 rounded text-[#9E1B24]"
                />
                Room / Accommodation Provided
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#FFFDF9] px-4 py-2 text-xs font-bold text-[#3D1E10]">
                <input
                  type="checkbox"
                  checked={reqForm.foodProvided}
                  onChange={(e) => setReqForm((p) => ({ ...p, foodProvided: e.target.checked }))}
                  className="h-4 w-4 rounded text-[#9E1B24]"
                />
                Food Provided
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#523324]">
                Additional Notes (shift, work details)
              </label>
              <textarea
                rows={2}
                value={reqForm.notes}
                onChange={(e) => setReqForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Any shift timings, experience, or stay details..."
                className="mt-1.5 w-full rounded-xl bg-[#FFFDF9] px-3.5 py-2 text-sm text-[#3D1E10] outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowWorkerForm(false)}
                className="clay-btn-cream px-4 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReq}
                className="clay-btn-primary px-5 py-2 text-xs font-bold disabled:opacity-60"
              >
                {submittingReq ? 'Sending...' : 'Send Request to Admin'}
              </button>
            </div>
          </form>
        )}

        {workerRequests.length > 0 && (
          <div className="mt-5 space-y-2.5">
            <p className="text-xs font-bold tracking-wide text-[#7D5E4C] uppercase">
              Your Submitted Requests
            </p>
            {workerRequests.map((wr) => (
              <div
                key={wr._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F5EFE4] px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-bold text-[#3D1E10]">
                    {wr.workerCount} × {wr.jobTitle}
                  </span>
                  <span className="text-[#664939]">
                    {' '}
                    · {wr.city ? `${wr.city}, ` : ''}
                    {wr.district}
                    {wr.salaryOffered ? ` · ${wr.salaryOffered}` : ''}
                    {wr.accommodationProvided ? ' · Room Included' : ''}
                    {wr.foodProvided ? ' · Food Included' : ''}
                  </span>
                </div>
                <span
                  className={`font-bold capitalize ${
                    wr.status === 'fulfilled'
                      ? 'text-[#25643E]'
                      : wr.status === 'contacted'
                        ? 'text-[#8A5A19]'
                        : wr.status === 'closed'
                          ? 'text-[#7D5E4C]'
                          : 'text-[#9E1B24]'
                  }`}
                >
                  {wr.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default CompanyDashboard;
