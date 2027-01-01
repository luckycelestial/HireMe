import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Eye,
  Star,
  MapPin,
  Phone,
  CheckCircle2,
  XCircle,
  LayoutGrid,
  List,
  Briefcase,
  FileText,
  Clock,
  Users,
  SortAsc,
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as applicationService from '../../api/applicationService';
import * as jobService from '../../api/jobService';
import { triggerBlobDownload, getInitials, resolveMediaUrl } from '../../utils/helpers';
import { APPLICATION_STATUSES, STATUS_TRANSITIONS } from '../../utils/constants';
import { formatRelativeDate } from '../../utils/formatDate';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import ApplicationDetailModal from '../../components/applications/ApplicationDetailModal';

const ITEMS_PER_PAGE = 20;

const PIPELINE_COLUMNS = [
  { key: 'pending', label: 'Applied', dot: 'bg-[#B87442]', headerBg: 'bg-[#B87442] text-white shadow-[inset_0_2px_4px_rgba(255,255,255,0.3),inset_0_-3px_5px_rgba(110,60,24,0.45)]' },
  { key: 'contacted', label: 'Contacted', keys: ['contacted', 'reviewed', 'shortlisted', 'interviewed'], dot: 'bg-[#5C3A28]', headerBg: 'bg-[#5C3A28] text-white shadow-[inset_0_2px_4px_rgba(255,255,255,0.22),inset_0_-3px_5px_rgba(32,16,8,0.5)]' },
  { key: 'hired', label: 'Hired', keys: ['offered', 'hired'], dot: 'bg-[#25643E]', headerBg: 'bg-[#25643E] text-white shadow-[inset_0_2px_4px_rgba(255,255,255,0.28),inset_0_-3px_5px_rgba(13,46,26,0.5)]' },
  { key: 'not_selected', label: 'Not Selected', keys: ['not_selected', 'rejected'], dot: 'bg-[#856B59]', headerBg: 'bg-[#856B59] text-white shadow-[inset_0_2px_4px_rgba(255,255,255,0.25),inset_0_-3px_5px_rgba(68,52,41,0.45)]' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest Applied' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'highest-rated', label: 'Highest Rated' },
];

const PageSkeleton = () => (
  <div className="animate-pulse space-y-6">
    <div className="h-8 w-64 rounded bg-slate-200" />
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-20 clay-card" />
      ))}
    </div>
    <div className="space-y-3">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-28 clay-card" />
      ))}
    </div>
  </div>
);

const CandidatePipelineCard = ({
  application,
  isSelected,
  showCheckbox,
  onSelect,
  onViewDetails,
  onStatusChange,
  compact = false,
}) => {
  const [updating, setUpdating] = useState(false);
  const candidate = application.candidate || {};
  const fullName = `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim() || 'Candidate';
  const allowed = STATUS_TRANSITIONS[application.status] || [];

  const handleQuickAction = async (e, nextStatus) => {
    e.stopPropagation();
    setUpdating(true);
    try {
      const res = await applicationService.updateApplicationStatus(application._id, {
        status: nextStatus,
      });
      toast.success(`Moved to ${nextStatus}`);
      onStatusChange(res.data?.application || { ...application, status: nextStatus });
    } catch (error) {
      toast.error(error.message || 'Status update failed');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border bg-white p-4 shadow-2xs transition-all hover:shadow-md ${
        isSelected ? 'border-blue-400 ring-2 ring-blue-500/20' : 'border-slate-200/80'
      }`}
    >
      <div className="flex items-start gap-3">
        {showCheckbox && (
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onSelect(application._id)}
            aria-label={`Select ${fullName}`}
            className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600"
          />
        )}

        {candidate.avatar ? (
          <img
            src={resolveMediaUrl(candidate.avatar)}
            alt={fullName}
            className="h-10 w-10 shrink-0 rounded-2xl object-cover shadow-xs"
          />
        ) : (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#9E1B24] text-xs font-bold text-white shadow-[0_6px_12px_-4px_rgba(158,27,36,0.45),inset_0_3px_4px_rgba(255,255,255,0.3),inset_0_-4px_6px_rgba(74,9,13,0.5)]">
            {getInitials(candidate.firstName, candidate.lastName)}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-950">{fullName}</p>
              <p className="truncate text-xs font-medium text-slate-500">
                {candidate.title || 'Applicant'}
              </p>
            </div>
            {!compact && <StatusBadge status={application.status} />}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {candidate.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-slate-400" />
                {candidate.location}
              </span>
            )}
            {candidate.experience && (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700 capitalize">
                {candidate.experience}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatRelativeDate(application.createdAt)}
            </span>
            {application.rating > 0 && (
              <span className="inline-flex items-center gap-0.5 font-bold text-amber-600">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {application.rating}
              </span>
            )}
          </div>

          {!compact && candidate.skills?.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {candidate.skills.slice(0, 4).map((skill) => (
                <span
                  key={skill}
                  className="rounded-md bg-[#9E1B24] text-white px-2 py-0.5 text-[11px] font-semibold text-blue-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}

          {/* 1-Click Candidate Actions */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
            {candidate.phone && (
              <a
                href={`tel:${candidate.phone}`}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Phone className="h-3 w-3" />
                Call
              </a>
            )}

            <button
              type="button"
              onClick={() => onViewDetails(application)}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Eye className="h-3 w-3" />
              Review
            </button>

            {allowed.includes('contacted') && (
              <button
                type="button"
                disabled={updating}
                onClick={(e) => handleQuickAction(e, 'contacted')}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg clay-btn-cream px-2.5 text-xs font-bold disabled:opacity-50"
              >
                Mark Contacted
              </button>
            )}

            {allowed.includes('hired') && (
              <button
                type="button"
                disabled={updating}
                onClick={(e) => handleQuickAction(e, 'hired')}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg clay-btn-green px-2.5 text-xs font-bold disabled:opacity-50"
              >
                <CheckCircle2 className="h-3 w-3" />
                Hire
              </button>
            )}

            {allowed.includes('not_selected') && (
              <button
                type="button"
                disabled={updating}
                onClick={(e) => handleQuickAction(e, 'not_selected')}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg clay-btn-espresso px-2.5 text-xs font-bold disabled:opacity-50"
              >
                <XCircle className="h-3 w-3" />
                Not Selected
              </button>
            )}

            {allowed.includes('reviewed') && (
              <button
                type="button"
                disabled={updating}
                onClick={(e) => handleQuickAction(e, 'reviewed')}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg clay-btn-cream px-2.5 text-xs font-bold disabled:opacity-50"
              >
                Mark Reviewed
              </button>
            )}

            {allowed.includes('shortlisted') && (
              <button
                type="button"
                disabled={updating}
                onClick={(e) => handleQuickAction(e, 'shortlisted')}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg clay-btn-primary px-2.5 text-xs font-bold disabled:opacity-50"
              >
                <CheckCircle2 className="h-3 w-3" />
                Shortlist
              </button>
            )}

            {allowed.includes('rejected') && !allowed.includes('not_selected') && (
              <button
                type="button"
                disabled={updating}
                onClick={(e) => handleQuickAction(e, 'rejected')}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg clay-btn-espresso px-2.5 text-xs font-bold disabled:opacity-50"
              >
                <XCircle className="h-3 w-3" />
                Reject
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const JobApplicationsPage = () => {
  const { id: paramJobId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [companyJobs, setCompanyJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState(paramJobId || '');
  const [jobTitle, setJobTitle] = useState(location.state?.jobTitle || '');
  const [jobError, setJobError] = useState(false);

  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('list');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);
  const [detailApp, setDetailApp] = useState(null);

  useEffect(() => {
    if (paramJobId) {
      setSelectedJobId(paramJobId);
    }
  }, [paramJobId]);

  // Load company jobs so /company/applicants has a seamless job switcher
  useEffect(() => {
    jobService
      .getMyJobs({ limit: 50 })
      .then((res) => {
        const list = res?.data || res?.jobs || [];
        setCompanyJobs(list);
        if (!paramJobId && list.length > 0) {
          const prioritized = list.find((j) => (j.applicationCount || 0) > 0) || list[0];
          setSelectedJobId(prioritized._id);
          setJobTitle(prioritized.title);
        } else if (!paramJobId && list.length === 0) {
          setLoading(false);
        }
      })
      .catch(() => {
        if (!paramJobId) setLoading(false);
      });
  }, [paramJobId]);

  useEffect(() => {
    if (!selectedJobId) return;
    const match = companyJobs.find((j) => j._id === selectedJobId);
    if (match) {
      setJobTitle(match.title);
      return;
    }
    if (jobTitle) return;

    jobService
      .getJobBySlug(selectedJobId)
      .then((res) => {
        const found = res?.data?.job || res?.job;
        if (found?.title) setJobTitle(found.title);
        else setJobError(true);
      })
      .catch(() => setJobError(true));
  }, [selectedJobId, companyJobs, jobTitle]);

  const fetchStats = useCallback(async () => {
    if (!selectedJobId) return;
    try {
      const res = await applicationService.getApplicationStats(selectedJobId);
      setStats(res.data?.stats || null);
    } catch {
      /* non-critical */
    }
  }, [selectedJobId]);

  const fetchApplications = useCallback(async () => {
    if (!selectedJobId) return;
    setLoading(true);
    try {
      const params = { page: currentPage, limit: viewMode === 'kanban' ? 50 : ITEMS_PER_PAGE };
      if (statusFilter && viewMode === 'list') params.status = statusFilter;
      if (sortBy === 'oldest') params.sort = 'createdAt';
      if (sortBy === 'highest-rated') params.sort = '-rating';

      const res = await applicationService.getJobApplications(selectedJobId, params);
      setApplications(res.data || []);
      setTotalPages(res.pagination?.totalPages || 1);
      setTotalItems(res.pagination?.total || 0);
    } catch (error) {
      if (error.response?.status === 404 || error.response?.status === 403) {
        setJobError(true);
      } else {
        toast.error(error.message || 'Failed to load applications');
      }
    } finally {
      setLoading(false);
    }
  }, [selectedJobId, currentPage, statusFilter, sortBy, viewMode]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleBulkSubmit = async () => {
    if (!bulkStatus || selectedIds.size === 0) return;
    setBulkLoading(true);
    try {
      const res = await applicationService.bulkUpdateStatus({
        applicationIds: [...selectedIds],
        status: bulkStatus,
      });
      const { updated = 0, skipped = 0 } = res.data || {};
      toast.success(
        `Updated ${updated} applicant(s)${skipped > 0 ? ` (${skipped} skipped)` : ''}`,
      );
      setSelectedIds(new Set());
      setBulkStatus('');
      fetchApplications();
      fetchStats();
    } catch (error) {
      toast.error(error.message || 'Bulk update failed');
    } finally {
      setBulkLoading(false);
    }
  };

  const handleSingleStatusUpdate = (updatedApp) => {
    setApplications((prev) =>
      prev.map((a) => (a._id === updatedApp._id ? { ...a, ...updatedApp } : a)),
    );
    fetchStats();
  };

  const pipelineGroups = useMemo(() => {
    return PIPELINE_COLUMNS.map((col) => ({
      ...col,
      items: applications.filter((a) =>
        col.keys ? col.keys.includes(a.status) : a.status === col.key,
      ),
    }));
  }, [applications]);

  if (!paramJobId && companyJobs.length === 0 && !loading) {
    return (
      <EmptyState
        icon={Users}
        title="No job listings yet"
        description="Post your first local job to start receiving and tracking candidates."
        actionLabel="Post a Job"
        actionHref="/company/jobs/create"
      />
    );
  }

  if (loading && !applications.length && !stats) return <PageSkeleton />;

  if (jobError && !applications.length) {
    return (
      <EmptyState
        icon={Briefcase}
        title="Job not found or inaccessible"
        description="This listing may have been removed or belongs to another account."
        actionLabel="Back to My Jobs"
        actionHref="/company/jobs"
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + View Switcher + Job Switcher */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <Link
            to="/company/jobs"
            className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-blue-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Jobs
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Applicant Pipeline
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-600">
            Reviewing candidates for <span className="font-bold text-slate-950">{jobTitle}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {selectedJobId && (
            <button
              type="button"
              onClick={async () => {
                try {
                  const blob = await jobService.exportJobExcel(selectedJobId);
                  triggerBlobDownload(blob, `ThiranJobs-Applicants-${new Date().toISOString().slice(0, 10)}.xlsx`);
                  toast.success('Applicants Excel downloaded.');
                } catch {
                  toast.error('Failed to export Excel.');
                }
              }}
              className="clay-btn-cream inline-flex h-10 items-center gap-1.5 px-3.5 text-xs font-bold text-[#3D1E10]"
            >
              <Download className="h-3.5 w-3.5" />
              Export Excel (.xlsx)
            </button>
          )}
          {companyJobs.length > 1 && (
            <select
              value={selectedJobId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedJobId(nextId);
                setStatusFilter('');
                setCurrentPage(1);
                setSelectedIds(new Set());
                if (paramJobId) {
                  navigate(`/company/jobs/${nextId}/applications`, { replace: true });
                }
              }}
              aria-label="Switch job pipeline"
              className="h-10 max-w-xs rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 shadow-2xs focus:border-blue-500 focus:outline-none sm:text-sm"
            >
              {companyJobs.map((j) => (
                <option key={j._id} value={j._id}>
                  {j.title} ({j.applicationCount || 0})
                </option>
              ))}
            </select>
          )}

          {/* Kanban / List Toggle */}
          <div className="inline-flex clay-recessed p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                viewMode === 'list' ? 'bg-white text-slate-950 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                viewMode === 'kanban' ? 'bg-white text-slate-950 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Board
            </button>
          </div>
        </div>
      </div>

      {/* Pipeline Stage KPI Bar */}
      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { key: '', label: 'All Applicants', val: stats.total || 0 },
            { key: 'pending', label: 'Applied', val: stats.statusBreakdown?.pending || 0 },
            {
              key: 'contacted',
              label: 'Contacted',
              val:
                (stats.statusBreakdown?.contacted || 0) +
                (stats.statusBreakdown?.reviewed || 0) +
                (stats.statusBreakdown?.shortlisted || 0) +
                (stats.statusBreakdown?.interviewed || 0),
            },
            {
              key: 'hired',
              label: 'Hired',
              val: (stats.statusBreakdown?.hired || 0) + (stats.statusBreakdown?.offered || 0),
            },
            {
              key: 'not_selected',
              label: 'Not Selected',
              val:
                (stats.statusBreakdown?.not_selected || 0) +
                (stats.statusBreakdown?.rejected || 0),
            },
          ].map((item) => {
            const active = statusFilter === item.key && viewMode === 'list';
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setViewMode('list');
                  setStatusFilter(item.key);
                  setCurrentPage(1);
                }}
                className={`rounded-xl border p-3 text-left transition-all ${
                  active
                    ? 'border-blue-600 bg-[#9E1B24] text-white ring-1 ring-blue-200'
                    : 'border-slate-200/80 bg-white hover:border-slate-300'
                }`}
              >
                <p className="text-[11px] font-semibold text-slate-500">{item.label}</p>
                <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-950">
                  {item.val}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Sort & Bulk Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 clay-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          {viewMode === 'list' && applications.length > 0 && (
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={selectedIds.size === applications.length}
                onChange={() =>
                  setSelectedIds(
                    selectedIds.size === applications.length
                      ? new Set()
                      : new Set(applications.map((a) => a._id)),
                  )
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              Select all ({applications.length})
            </label>
          )}

          {selectedIds.size > 0 && viewMode === 'list' && (
            <div className="flex items-center gap-2">
              <select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value)}
                className="h-9 rounded-lg border border-blue-200 bg-blue-50 px-2.5 text-xs font-bold text-blue-900"
              >
                <option value="">Move {selectedIds.size} selected to...</option>
                {APPLICATION_STATUSES.filter((s) => s.value !== 'withdrawn').map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!bulkStatus || bulkLoading}
                onClick={handleBulkSubmit}
                className="h-9 rounded-lg bg-blue-600 px-3 text-xs font-bold text-white disabled:opacity-50"
              >
                {bulkLoading ? 'Updating...' : 'Apply'}
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <SortAsc className="h-4 w-4 text-slate-400" />
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Sort applicants"
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Pipeline Content */}
      {loading ? (
        <PageSkeleton />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={statusFilter ? 'No applicants in this stage' : 'No applicants yet'}
          description={
            statusFilter
              ? `No candidates currently marked as "${statusFilter}".`
              : 'No candidates have applied to this posting yet.'
          }
          actionLabel={statusFilter ? 'Show All Stages' : 'Back to My Jobs'}
          actionHref={statusFilter ? undefined : '/company/jobs'}
          onAction={statusFilter ? () => setStatusFilter('') : undefined}
        />
      ) : viewMode === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {pipelineGroups.map((col) => (
            <div
              key={col.key}
              className="flex w-80 shrink-0 flex-col clay-recessed p-3"
            >
              <div
                className={`mb-3 flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold ${col.headerBg}`}
              >
                <span className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                  {col.label}
                </span>
                <span className="rounded-md bg-[#FFFDF9] px-2 py-0.5 tabular-nums">
                  {col.items.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {col.items.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    No candidates here
                  </p>
                ) : (
                  col.items.map((app) => (
                    <CandidatePipelineCard
                      key={app._id}
                      application={app}
                      compact
                      showCheckbox={false}
                      isSelected={false}
                      onSelect={() => {}}
                      onViewDetails={setDetailApp}
                      onStatusChange={handleSingleStatusUpdate}
                    />
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {applications.map((app) => (
              <CandidatePipelineCard
                key={app._id}
                application={app}
                showCheckbox
                isSelected={selectedIds.has(app._id)}
                onSelect={(id) =>
                  setSelectedIds((prev) => {
                    const next = new Set(prev);
                    if (next.has(id)) next.delete(id);
                    else next.add(id);
                    return next;
                  })
                }
                onViewDetails={setDetailApp}
                onStatusChange={handleSingleStatusUpdate}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              totalItems={totalItems}
              itemsPerPage={ITEMS_PER_PAGE}
            />
          )}
        </>
      )}

      <ApplicationDetailModal
        isOpen={!!detailApp}
        onClose={() => setDetailApp(null)}
        application={detailApp}
        onStatusUpdate={(updated) => {
          handleSingleStatusUpdate(updated);
          setDetailApp(updated);
        }}
      />
    </div>
  );
};

export default JobApplicationsPage;
