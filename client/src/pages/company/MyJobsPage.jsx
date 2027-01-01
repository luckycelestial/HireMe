import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Eye,
  Pencil,
  Trash2,
  Users,
  ExternalLink,
  Briefcase,
  MapPin,
  Search,
  X,
  Flame,
  Download,
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as jobService from '../../api/jobService';
import useDebounce from '../../hooks/useDebounce';
import { JOB_TYPES, TN_JOB_CATEGORIES } from '../../utils/constants';
import { formatSalary, triggerBlobDownload } from '../../utils/helpers';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import Pagination from '../../components/common/Pagination';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmptyState from '../../components/common/EmptyState';
import SkeletonTable from '../../components/common/SkeletonTable';

const ITEMS_PER_PAGE = 10;

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'inactive', label: 'Paused / Closed' },
];

const MyJobsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(searchQuery, 350);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const debouncedLocation = useDebounce(locationFilter, 350);
  const [urgencyOnly, setUrgencyOnly] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [tabCounts, setTabCounts] = useState({ all: 0, active: 0, inactive: 0 });
  const [togglingId, setTogglingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const activeTab = searchParams.get('status') || 'all';
  const urlSearch = searchParams.get('search') || '';

  useEffect(() => {
    setSearchQuery(urlSearch);
  }, [urlSearch]);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: currentPage, limit: ITEMS_PER_PAGE };
      if (activeTab !== 'all') params.status = activeTab;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (categoryFilter) params.category = categoryFilter;
      if (debouncedLocation.trim()) params.location = debouncedLocation.trim();
      if (urgencyOnly) params.urgent = 'true';

      const data = await jobService.getMyJobs(params);
      const jobList = data.jobs || data.data || [];
      setJobs(jobList);
      setTotalPages(data.pagination?.totalPages || data.totalPages || 1);
      setTotalItems(data.pagination?.total || data.total || data.totalJobs || 0);

      if (data.totalJobs !== undefined || data.activeJobs !== undefined) {
        const all = data.totalJobs ?? jobList.length;
        const active = data.activeJobs ?? jobList.filter((j) => j.isActive).length;
        const inactive = data.inactiveJobs ?? Math.max(0, all - active);
        setTabCounts({ all, active, inactive });
      }
    } catch (error) {
      toast.error(error.message || 'Failed to load job listings');
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    activeTab,
    debouncedSearch,
    categoryFilter,
    debouncedLocation,
    urgencyOnly,
  ]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleTabChange = (tab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'all') next.delete('status');
    else next.set('status', tab);
    setSearchParams(next);
    setCurrentPage(1);
  };

  const handleToggle = async (id) => {
    setTogglingId(id);
    const original = [...jobs];
    const target = jobs.find((j) => j._id === id);
    setJobs((prev) =>
      prev.map((j) => (j._id === id ? { ...j, isActive: !j.isActive } : j)),
    );

    try {
      await jobService.toggleJobStatus(id);
      setTabCounts((prev) => {
        if (!target) return prev;
        const delta = target.isActive ? -1 : 1;
        return {
          ...prev,
          active: Math.max(0, prev.active + delta),
          inactive: Math.max(0, prev.inactive - delta),
        };
      });
      toast.success(target?.isActive ? 'Listing paused' : 'Listing is now active');
    } catch (error) {
      setJobs(original);
      toast.error(error.message || 'Failed to update status');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await jobService.deleteJob(deleteTarget._id);
      toast.success(`"${deleteTarget.title}" deleted`);
      setDeleteTarget(null);
      fetchJobs();
    } catch (error) {
      toast.error(error.message || 'Failed to delete job');
    } finally {
      setDeleting(false);
    }
  };

  const handleEdit = (job) => {
    navigate(`/company/jobs/${job._id}/edit`, {
      state: { jobTitle: job.title, from: `${location.pathname}${location.search}` },
    });
  };

  const handleViewApplications = (job) => {
    navigate(`/company/jobs/${job._id}/applications`, {
      state: { jobTitle: job.title, from: `${location.pathname}${location.search}` },
    });
  };

  const hasFilters = Boolean(
    searchQuery || categoryFilter || locationFilter || urgencyOnly || activeTab !== 'all',
  );

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('');
    setLocationFilter('');
    setUrgencyOnly(false);
    setSearchParams({});
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            My Job Listings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage open local positions, pause filled roles, and inspect incoming applicants.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={async () => {
              try {
                const blob = await jobService.exportMyJobsExcel();
                triggerBlobDownload(blob, `ThiranJobs-My-Jobs-${new Date().toISOString().slice(0, 10)}.xlsx`);
                toast.success('Jobs & applicants Excel downloaded.');
              } catch {
                toast.error('Failed to export Excel.');
              }
            }}
            className="clay-btn-cream inline-flex min-h-11 items-center gap-2 px-4 text-xs font-bold text-[#3D1E10] sm:text-sm"
          >
            <Download className="h-4 w-4" />
            Export Excel (.xlsx)
          </button>
          <Link
            to="/company/jobs/create"
            className="inline-flex min-h-11 items-center justify-center gap-2 clay-btn-primary px-5 text-sm font-bold"
          >
            <Plus className="h-4.5 w-4.5" />
            Post New Job
          </Link>
        </div>
      </div>

      {/* Status Tabs & Filters Toolbar */}
      <div className="space-y-3 clay-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 clay-recessed p-1">
            {STATUS_TABS.map(({ key, label }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleTabChange(key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-all sm:text-sm ${
                    active
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${
                      active ? 'bg-[#9E1B24] text-white' : 'text-slate-500'
                    }`}
                  >
                    {tabCounts[key] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-bold text-blue-600 hover:text-blue-700"
            >
              Reset all filters
            </button>
          )}
        </div>

        {/* Search + Filter Dropdowns */}
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search title, department, or area..."
              aria-label="Search my jobs"
              className="h-10 w-full rounded-xl border border-slate-200 bg-[#EFE6D8] pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-0.5 text-slate-500 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="relative md:col-span-3">
            <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={locationFilter}
              onChange={(e) => {
                setLocationFilter(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Filter location..."
              aria-label="Filter by location"
              className="h-10 w-full rounded-xl border border-slate-200 bg-[#EFE6D8] pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by category"
              className="h-10 w-full rounded-xl border border-slate-200 bg-[#EFE6D8] px-3 text-sm font-medium text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
            >
              <option value="">All Sectors</option>
              {TN_JOB_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setUrgencyOnly((u) => !u);
              setCurrentPage(1);
            }}
            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors md:col-span-2 ${
              urgencyOnly
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-[#EFE6D8] text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Flame className={`h-3.5 w-3.5 ${urgencyOnly ? 'text-amber-600' : 'text-slate-400'}`} />
            Urgent Only
          </button>
        </div>
      </div>

      {/* Listings */}
      {loading ? (
        <SkeletonTable rows={5} columns={6} />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={hasFilters ? 'No matching job listings' : 'No job listings yet'}
          description={
            hasFilters
              ? 'Try clearing your search or status filter to view all postings.'
              : 'Post your first Tamil Nadu job listing to start receiving direct applicants.'
          }
          actionLabel={hasFilters ? 'Clear Filters' : 'Post Your First Job'}
          actionHref={hasFilters ? undefined : '/company/jobs/create'}
          onAction={hasFilters ? resetFilters : undefined}
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden clay-card overflow-hidden lg:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#EFE6D8] text-xs font-bold tracking-wider text-slate-500 uppercase">
                  <th className="px-5 py-3.5">Job &amp; Wage</th>
                  <th className="px-4 py-3.5">Location</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Views</th>
                  <th className="px-4 py-3.5">Applicants</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((job) => {
                  const jobType = JOB_TYPES.find((t) => t.value === job.type);
                  const categoryLabel =
                    TN_JOB_CATEGORIES.find((c) => c.value === job.category)?.label ||
                    job.department;
                  const displayLocation =
                    job.city && job.district
                      ? `${job.city}, ${job.district}`
                      : job.district || job.location || 'Tamil Nadu';

                  return (
                    <tr key={job._id} className="transition-colors hover:bg-[#FAF5EC]">
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/jobs/${job.slug}`}
                            className="font-bold text-slate-950 hover:text-blue-700"
                          >
                            {job.title}
                          </Link>
                          {job.isUrgent && (
                            <span className="rounded bg-[#B87442] px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                              Urgent
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-bold text-emerald-700 tabular-nums">
                            {formatSalary(job.salary)}
                          </span>
                          <span>•</span>
                          <span>{jobType?.label || job.type}</span>
                          {categoryLabel && (
                            <>
                              <span>•</span>
                              <span className="truncate">{categoryLabel}</span>
                            </>
                          )}
                          <span>•</span>
                          <span>Posted {new Date(job.createdAt).toLocaleDateString('en-IN')}</span>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-xs font-medium text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          {displayLocation}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                              job.isActive
                                ? 'bg-[#25643E] text-white shadow-[0_4px_10px_-3px_rgba(37,100,62,0.4),inset_0_2px_3px_rgba(255,255,255,0.28),inset_0_-3px_5px_rgba(13,46,26,0.45)]'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                job.isActive ? 'bg-emerald-600' : 'bg-slate-400'
                              }`}
                            />
                            {job.isActive ? 'Live' : 'Paused'}
                          </span>
                          <ToggleSwitch
                            checked={job.isActive}
                            onChange={() => handleToggle(job._id)}
                            disabled={togglingId === job._id}
                          />
                        </div>
                      </td>

                      <td className="px-4 py-4 text-xs font-semibold tabular-nums text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5 text-slate-400" />
                          {job.views || 0}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <Link
                          to={`/company/jobs/${job._id}/applications`}
                          className="inline-flex items-center gap-1.5 rounded-lg clay-btn-cream px-2.5 py-1 text-xs font-bold tabular-nums"
                        >
                          <Users className="h-3.5 w-3.5" />
                          {job.applicationCount || 0}
                        </Link>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleViewApplications(job)}
                            className="rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-blue-700"
                          >
                            View Applicants
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEdit(job)}
                            title="Edit Post"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <Link
                            to={`/jobs/${job.slug}`}
                            title="Public Listing"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(job)}
                            title="Delete"
                            className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:border-rose-200 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 lg:hidden">
            {jobs.map((job) => {
              const displayLocation =
                job.city && job.district
                  ? `${job.city}, ${job.district}`
                  : job.district || job.location || 'Tamil Nadu';
              return (
                <article
                  key={job._id}
                  className="clay-card p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                            job.isActive
                              ? 'bg-[#25643E] text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              job.isActive ? 'bg-emerald-600' : 'bg-slate-400'
                            }`}
                          />
                          {job.isActive ? 'Live' : 'Paused'}
                        </span>
                        {job.isUrgent && (
                          <span className="rounded bg-[#B87442] px-2 py-0.5 text-[10px] font-bold text-white">
                            URGENT
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/jobs/${job.slug}`}
                        className="mt-1.5 block text-base font-bold text-slate-950"
                      >
                        {job.title}
                      </Link>
                      <p className="mt-0.5 text-sm font-extrabold text-emerald-700">
                        {formatSalary(job.salary)}
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={job.isActive}
                      onChange={() => handleToggle(job._id)}
                      disabled={togglingId === job._id}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {displayLocation}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {job.views || 0} views
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-blue-700">
                      <Users className="h-3.5 w-3.5" />
                      {job.applicationCount || 0} applicants
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => handleViewApplications(job)}
                      className="min-h-9 flex-1 rounded-xl bg-slate-950 px-3 text-xs font-bold text-white"
                    >
                      View Applicants
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(job)}
                      className="min-h-9 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(job)}
                      aria-label="Delete job"
                      className="min-h-9 rounded-xl border border-rose-200 px-3 text-xs font-bold text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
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

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`Delete "${deleteTarget?.title}"?`}
        message={`This permanently removes the job posting and ${deleteTarget?.applicationCount || 0} application(s).`}
        confirmText="Delete Job"
        variant="danger"
        isLoading={deleting}
      />
    </div>
  );
};

export default MyJobsPage;
