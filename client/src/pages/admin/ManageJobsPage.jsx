import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Briefcase,
  MapPin,
  Users,
  Star,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Trash2,
  Flag,
  Clock,
  Eye,
  X,
  Phone,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as adminService from '../../api/adminService';
import Pagination from '../../components/common/Pagination';
import { formatDate, formatSalary } from '../../utils/helpers';

const JOB_TABS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'pending', label: 'Pending Approval' },
  { key: 'expired', label: 'Expired / Closed' },
  { key: 'flagged', label: 'Flagged' },
];

const JOB_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'full-time', label: 'Full-Time' },
  { value: 'part-time', label: 'Part-Time' },
  { value: 'contract', label: 'Contract' },
  { value: 'internship', label: 'Internship' },
  { value: 'walk-in', label: 'Walk-in' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'name-asc', label: 'Title (A-Z)' },
  { value: 'name-desc', label: 'Title (Z-A)' },
];

const JobDetailDrawer = ({ job, onClose, onApprove, onToggleActive, onToggleFeatured, onDelete }) => {
  if (!job) return null;

  const companyName = job.company?.companyName || 'Employer';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-2xs">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-base font-bold text-slate-950">Job Moderation Inspector</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              {job.isFlagged && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-rose-200">
                  <Flag className="h-3 w-3" />
                  Reported
                </span>
              )}
              {job.approvalStatus === 'pending' && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200">
                  <Clock className="h-3 w-3" />
                  Pending Approval
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${
                  job.isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {job.isActive ? 'Live Listing' : 'Paused / Closed'}
              </span>
            </div>

            <h4 className="mt-2.5 text-lg font-bold text-slate-950">{job.title}</h4>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-slate-600">
              <span>{companyName}</span>
              {job.company?.verificationStatus === 'verified' && (
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Compensation</p>
              <p className="tabular-nums mt-1 text-sm font-bold text-slate-950">
                {formatSalary(job.salary)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Applicants</p>
              <p className="tabular-nums mt-1 text-xl font-bold text-slate-950">
                {job.applicationCount ?? 0}
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 text-xs text-slate-600">
            <div className="flex items-center gap-2.5 px-4 py-3">
              <MapPin className="h-4 w-4 text-slate-400" />
              <span>{job.location || [job.city, job.district].filter(Boolean).join(', ') || 'Tamil Nadu'}</span>
            </div>
            {job.hrPhone && (
              <div className="flex items-center gap-2.5 px-4 py-3">
                <Phone className="h-4 w-4 text-slate-400" />
                <span className="tabular-nums font-medium text-slate-900">{job.hrPhone}</span>
              </div>
            )}
            <div className="flex items-center gap-2.5 px-4 py-3">
              <Clock className="h-4 w-4 text-slate-400" />
              <span>Posted {formatDate(job.createdAt)}</span>
            </div>
          </div>

          {job.description && (
            <div>
              <h5 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                Job Description
              </h5>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {job.description}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
          {job.approvalStatus !== 'approved' && (
            <button
              type="button"
              onClick={() => onApprove(job)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Approve
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleActive(job)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {job.isActive ? <PauseCircle className="h-3.5 w-3.5" /> : <PlayCircle className="h-3.5 w-3.5" />}
            {job.isActive ? 'Pause' : 'Activate'}
          </button>
          <button
            type="button"
            onClick={() => onToggleFeatured(job)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
              job.isFeatured
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${job.isFeatured ? 'fill-amber-400 text-amber-500' : ''}`} />
            {job.isFeatured ? 'Featured' : 'Feature'}
          </button>
          <button
            type="button"
            onClick={() => onDelete(job)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </button>
        </div>
      </div>
    </div>
  );
};

const ManageJobsPage = () => {
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [activeTab, setActiveTab] = useState('all');
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [locationFilter, setLocationFilter] = useState('');
  const [debouncedLocation, setDebouncedLocation] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [sortOption, setSortOption] = useState('newest');
  const [page, setPage] = useState(1);

  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inspectJob, setInspectJob] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) {
      setSearchInput(q);
      setDebouncedSearch(q);
      setPage(1);
    }
  }, [searchParams]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setDebouncedLocation(locationFilter.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput, locationFilter]);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20, sort: sortOption };
      if (activeTab === 'active') params.isActive = 'true';
      else if (activeTab === 'pending') params.approvalStatus = 'pending';
      else if (activeTab === 'expired') params.expired = 'true';
      else if (activeTab === 'flagged') params.flagged = 'true';

      if (typeFilter) params.type = typeFilter;
      if (debouncedLocation) params.location = debouncedLocation;
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await adminService.getAllJobsAdmin(params);
      const list = res.data || res.jobs || [];
      setJobs(Array.isArray(list) ? list : []);
      setPagination(res.pagination || null);
    } catch {
      toast.error('Failed to load job listings.');
    } finally {
      setLoading(false);
    }
  }, [page, sortOption, activeTab, typeFilter, debouncedLocation, debouncedSearch]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleApprove = async (job) => {
    try {
      await adminService.reviewJobApproval(job._id, { approvalStatus: 'approved' });
      toast.success(`"${job.title}" approved.`);
      setInspectJob(null);
      fetchJobs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve job.');
    }
  };

  const handleToggleActive = async (job) => {
    try {
      await adminService.toggleJobActive(job._id);
      toast.success(job.isActive ? 'Listing paused.' : 'Listing activated.');
      setInspectJob(null);
      fetchJobs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update job status.');
    }
  };

  const handleToggleFeatured = async (job) => {
    try {
      await adminService.toggleJobFeatured(job._id);
      toast.success(job.isFeatured ? 'Removed featured badge.' : 'Marked as featured.');
      setInspectJob(null);
      fetchJobs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to toggle featured state.');
    }
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    setActionLoading(true);
    try {
      await adminService.deleteJobAdmin(deleteTarget._id);
      toast.success('Job listing removed.');
      setDeleteTarget(null);
      setInspectJob(null);
      fetchJobs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove job.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
            Jobs Management
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Moderate all employer postings across Tamil Nadu districts.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchJobs}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
          Refresh
        </button>
      </div>

      {/* Tabs & Filters */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100/80 p-1">
            {JOB_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  activeTab === tab.key
                    ? 'bg-white text-slate-950 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search title or company..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none sm:text-sm"
              />
            </div>

            <div className="relative">
              <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="Filter city or district..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none sm:text-sm"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by job type"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none sm:text-sm"
            >
              {JOB_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>

            <select
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value);
                setPage(1);
              }}
              aria-label="Sort jobs"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none sm:text-sm"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="p-12 text-center">
            <Briefcase className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">No jobs match your filters</h3>
            <p className="mt-1 text-xs text-slate-500">
              Try changing the active tab or clearing search terms.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    <th className="px-5 py-3">Job & Location</th>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Type & Salary</th>
                    <th className="px-4 py-3">Applicants</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Posted</th>
                    <th className="px-5 py-3 text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {jobs.map((job) => (
                    <tr key={job._id} className="group transition-colors hover:bg-slate-50/90">
                      <td className="px-5 py-3.5">
                        <div className="flex items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => setInspectJob(job)}
                            className="min-w-0 text-left"
                          >
                            <p className="flex items-center gap-1.5 font-semibold text-slate-900 hover:text-blue-700">
                              <span className="truncate">{job.title}</span>
                              {job.isFeatured && (
                                <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500" />
                              )}
                              {job.isFlagged && (
                                <Flag className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                              )}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                              <MapPin className="h-3 w-3 text-slate-400" />
                              <span className="truncate">
                                {job.district || job.location || 'Tamil Nadu'}
                              </span>
                            </p>
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                          <span className="truncate">
                            {job.company?.companyName || 'Employer'}
                          </span>
                          {job.company?.verificationStatus === 'verified' && (
                            <ShieldCheck
                              title="Verified employer"
                              className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                            />
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-700">
                          {job.type?.replace(/-/g, ' ') || 'Full-Time'}
                        </span>
                        <p className="tabular-nums mt-1 text-xs font-semibold text-slate-900">
                          {formatSalary(job.salary)}
                        </p>
                      </td>

                      <td className="tabular-nums px-4 py-3.5 text-xs font-semibold text-slate-700">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-slate-400" />
                          {job.applicationCount ?? 0}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1">
                          {job.isActive ? (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                              Paused
                            </span>
                          )}
                          {job.approvalStatus === 'pending' && (
                            <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              Pending
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(job.createdAt)}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {job.approvalStatus === 'pending' && (
                            <button
                              type="button"
                              onClick={() => handleApprove(job)}
                              title="Approve job"
                              className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              Approve
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleActive(job)}
                            title={job.isActive ? 'Pause job' : 'Activate job'}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            {job.isActive ? 'Pause' : 'Resume'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setInspectJob(job)}
                            title="Inspect job"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(job)}
                            title="Remove job"
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile/Tablet Cards */}
            <div className="divide-y divide-slate-100 lg:hidden">
              {jobs.map((job) => (
                <div key={job._id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <button
                        type="button"
                        onClick={() => setInspectJob(job)}
                        className="text-left text-sm font-bold text-slate-900 hover:text-blue-700"
                      >
                        {job.title}
                      </button>
                      <p className="text-xs text-slate-500">
                        {job.company?.companyName || 'Employer'} • {job.district || job.location}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                        job.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {job.isActive ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="tabular-nums font-semibold text-slate-800">
                      {formatSalary(job.salary)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInspectJob(job)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700"
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(job)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700"
                      >
                        {job.isActive ? 'Pause' : 'Resume'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {pagination && pagination.totalPages > 1 && (
        <Pagination
          currentPage={pagination.page || page}
          totalPages={pagination.totalPages}
          totalItems={pagination.total ?? jobs.length}
          itemsPerPage={pagination.limit || 20}
          onPageChange={setPage}
        />
      )}

      <JobDetailDrawer
        job={inspectJob}
        onClose={() => setInspectJob(null)}
        onApprove={handleApprove}
        onToggleActive={handleToggleActive}
        onToggleFeatured={handleToggleFeatured}
        onDelete={setDeleteTarget}
      />

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-950">Remove Job Listing</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Permanently delete &ldquo;{deleteTarget.title}&rdquo;? Existing applications for
                  this posting will also be removed.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDelete}
                disabled={actionLoading}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                Remove Job
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageJobsPage;
