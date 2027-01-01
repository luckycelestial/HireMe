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
    <div className="pointer-events-none fixed inset-0 z-50 flex justify-end">
      <div className="pointer-events-auto flex-1" onClick={onClose} />
      <div className="clay-card pointer-events-auto flex h-full w-full max-w-lg flex-col rounded-none rounded-l-3xl shadow-[-12px_0_32px_-8px_rgba(61,30,16,0.18)]">
        <div className="flex items-center justify-between border-b border-[#EFE6D8] px-6 py-4">
          <h3 className="text-base font-bold text-[#3D1E10]">Job Moderation Inspector</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-[#9A7B68] transition-colors hover:bg-[#EFE6D8] hover:text-[#523324]"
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
                    : 'bg-[#EFE6D8] text-[#664939]'
                }`}
              >
                {job.isActive ? 'Live Listing' : 'Paused / Closed'}
              </span>
            </div>

            <h4 className="mt-2.5 text-lg font-bold text-[#3D1E10]">{job.title}</h4>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-[#664939]">
              <span>{companyName}</span>
              {job.company?.verificationStatus === 'verified' && (
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#E5DACA] bg-[#FAF5EC] p-3.5">
              <p className="text-[11px] font-semibold text-[#7D5E4C] uppercase">Compensation</p>
              <p className="tabular-nums mt-1 text-sm font-bold text-[#3D1E10]">
                {formatSalary(job.salary)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5DACA] bg-[#FAF5EC] p-3.5">
              <p className="text-[11px] font-semibold text-[#7D5E4C] uppercase">Applicants</p>
              <p className="tabular-nums mt-1 text-xl font-bold text-[#3D1E10]">
                {job.applicationCount ?? 0}
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#EFE6D8] rounded-xl border border-[#E5DACA] text-xs text-[#664939]">
            <div className="flex items-center gap-2.5 px-4 py-3">
              <MapPin className="h-4 w-4 text-[#9A7B68]" />
              <span>{job.location || [job.city, job.district].filter(Boolean).join(', ') || 'Tamil Nadu'}</span>
            </div>
            {job.hrPhone && (
              <div className="flex items-center gap-2.5 px-4 py-3">
                <Phone className="h-4 w-4 text-[#9A7B68]" />
                <span className="tabular-nums font-medium text-[#3D1E10]">{job.hrPhone}</span>
              </div>
            )}
            <div className="flex items-center gap-2.5 px-4 py-3">
              <Clock className="h-4 w-4 text-[#9A7B68]" />
              <span>Posted {formatDate(job.createdAt)}</span>
            </div>
          </div>

          {job.description && (
            <div>
              <h5 className="text-xs font-bold tracking-wider text-[#9A7B68] uppercase">
                Job Description
              </h5>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#664939]">
                {job.description}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-[#EFE6D8] bg-[#FAF5EC] px-6 py-4">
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
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E5DACA] bg-[#FFFDF9] px-3 py-2 text-xs font-semibold text-[#523324] hover:bg-[#FAF5EC]"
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
                : 'border-[#E5DACA] bg-[#FFFDF9] text-[#523324] hover:bg-[#FAF5EC]'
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
          <h1 className="text-xl font-bold tracking-tight text-[#3D1E10] sm:text-2xl">
            Jobs Management
          </h1>
          <p className="mt-0.5 text-sm text-[#7D5E4C]">
            Moderate all employer postings across Tamil Nadu districts.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchJobs}
          className="inline-flex items-center gap-1.5 clay-btn-cream px-3.5 py-2 text-xs font-bold"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#7D5E4C]" />
          Refresh
        </button>
      </div>

      {/* Tabs & Filters */}
      <div className="clay-card p-4 shadow-sm">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#EFE6D8]/80 p-1">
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
                    ? 'bg-[#FFFDF9] text-[#3D1E10] shadow-2xs'
                    : 'text-[#664939] hover:text-[#3D1E10]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9A7B68]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search title or company..."
                className="w-full rounded-lg border border-[#E5DACA] bg-[#FAF5EC] py-1.5 pr-3 pl-9 text-xs text-[#3D1E10] placeholder:text-[#9A7B68] focus:border-[#9E1B24] focus:bg-[#FFFDF9] focus:outline-none sm:text-sm"
              />
            </div>

            <div className="relative">
              <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9A7B68]" />
              <input
                type="search"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="Filter city or district..."
                className="w-full rounded-lg border border-[#E5DACA] bg-[#FAF5EC] py-1.5 pr-3 pl-9 text-xs text-[#3D1E10] placeholder:text-[#9A7B68] focus:border-[#9E1B24] focus:bg-[#FFFDF9] focus:outline-none sm:text-sm"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by job type"
              className="rounded-lg border border-[#E5DACA] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#523324] focus:border-[#9E1B24] focus:outline-none sm:text-sm"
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
              className="rounded-lg border border-[#E5DACA] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#523324] focus:border-[#9E1B24] focus:outline-none sm:text-sm"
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
      <div className="overflow-hidden clay-card shadow-sm">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-[#EFE6D8]" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="p-12 text-center">
            <Briefcase className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-bold text-[#3D1E10]">No jobs match your filters</h3>
            <p className="mt-1 text-xs text-[#7D5E4C]">
              Try changing the active tab or clearing search terms.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#EFE6D8] bg-[#FAF5EC] text-[11px] font-bold tracking-wider text-[#7D5E4C] uppercase">
                    <th className="px-5 py-3">Job & Location</th>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Type & Salary</th>
                    <th className="px-4 py-3">Applicants</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Posted</th>
                    <th className="px-5 py-3 text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE6D8] text-sm">
                  {jobs.map((job) => (
                    <tr key={job._id} className="group transition-colors hover:bg-[#FAF5EC]/90">
                      <td className="px-5 py-3.5">
                        <div className="flex items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => setInspectJob(job)}
                            className="min-w-0 text-left"
                          >
                            <p className="flex items-center gap-1.5 font-semibold text-[#3D1E10] hover:text-[#9E1B24]">
                              <span className="truncate">{job.title}</span>
                              {job.isFeatured && (
                                <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500" />
                              )}
                              {job.isFlagged && (
                                <Flag className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                              )}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-[#7D5E4C]">
                              <MapPin className="h-3 w-3 text-[#9A7B68]" />
                              <span className="truncate">
                                {job.district || job.location || 'Tamil Nadu'}
                              </span>
                            </p>
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-[#523324]">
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
                        <span className="text-xs font-semibold capitalize text-[#523324]">
                          {job.type?.replace(/-/g, ' ') || 'Full-Time'}
                        </span>
                        <p className="tabular-nums mt-0.5 text-xs font-bold text-[#3D1E10]">
                          {formatSalary(job.salary)}
                        </p>
                      </td>

                      <td className="tabular-nums px-4 py-3.5 text-xs font-semibold text-[#523324]">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-[#9A7B68]" />
                          {job.applicationCount ?? 0}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-xs font-semibold">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {job.isActive ? (
                            <span className="text-[#25643E]">Active</span>
                          ) : (
                            <span className="text-[#7D5E4C]">Paused</span>
                          )}
                          {job.approvalStatus === 'pending' && (
                            <span className="text-[#8A5A19]">· Pending</span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-[#7D5E4C]">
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
                            className="rounded-lg border border-[#E5DACA] px-2.5 py-1 text-xs font-semibold text-[#523324] hover:bg-[#EFE6D8]"
                          >
                            {job.isActive ? 'Pause' : 'Resume'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setInspectJob(job)}
                            title="Inspect job"
                            className="rounded-lg p-1.5 text-[#7D5E4C] hover:bg-[#EFE6D8] hover:text-[#3D1E10]"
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
            <div className="divide-y divide-[#EFE6D8] lg:hidden">
              {jobs.map((job) => (
                <div key={job._id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <button
                        type="button"
                        onClick={() => setInspectJob(job)}
                        className="text-left text-sm font-bold text-[#3D1E10] hover:text-[#9E1B24]"
                      >
                        {job.title}
                      </button>
                      <p className="text-xs text-[#7D5E4C]">
                        {job.company?.companyName || 'Employer'} • {job.district || job.location}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                        job.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-[#EFE6D8] text-[#664939]'
                      }`}
                    >
                      {job.isActive ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="tabular-nums font-semibold text-[#3D1E10]">
                      {formatSalary(job.salary)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInspectJob(job)}
                        className="rounded-lg border border-[#E5DACA] px-2.5 py-1 font-semibold text-[#523324]"
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(job)}
                        className="rounded-lg border border-[#E5DACA] px-2.5 py-1 font-semibold text-[#523324]"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#EFE6D8] p-4">
          <div className="w-full max-w-sm clay-card p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-[#3D1E10]">Remove Job Listing</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#664939]">
                  Permanently delete &ldquo;{deleteTarget.title}&rdquo;? Existing applications for
                  this posting will also be removed.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="clay-btn-cream px-3.5 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDelete}
                disabled={actionLoading}
                className="clay-btn-primary px-4 py-2 text-xs font-bold disabled:opacity-50"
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
