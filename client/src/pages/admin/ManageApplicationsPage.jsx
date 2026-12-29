import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  FileText,
  Eye,
  X,
  Calendar,
  Briefcase,
  Building2,
  ExternalLink,
  Mail,
  Phone,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as adminService from '../../api/adminService';
import { openSignedCv } from '../../api/uploadService';
import Pagination from '../../components/common/Pagination';
import { formatDate, getInitials } from '../../utils/helpers';

const STATUS_FILTERS = [
  { value: '', label: 'All Stages' },
  { value: 'pending', label: 'Pending' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'hired', label: 'Hired' },
  { value: 'rejected', label: 'Rejected' },
];

const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-800 ring-amber-200/80',
  reviewed: 'bg-teal-50 text-teal-800 ring-teal-200/80',
  shortlisted: 'bg-blue-50 text-blue-800 ring-blue-200/80',
  hired: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200/80',
};

const ApplicationDetailDrawer = ({ application, onClose }) => {
  const [openingCv, setOpeningCv] = useState(false);

  if (!application) return null;

  const candidate = application.candidate || {};
  const candidateName =
    `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim() || 'Candidate';
  const companyName =
    application.company?.companyName || application.job?.company?.companyName || 'Employer';
  const resumeRef = application.resumeSnapshot || candidate.resume;

  const handleOpenCv = async () => {
    if (!resumeRef) return;
    setOpeningCv(true);
    try {
      await openSignedCv(resumeRef);
    } catch {
      toast.error('Unable to open resume file.');
    } finally {
      setOpeningCv(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-2xs">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-base font-bold text-slate-950">Application Details</h3>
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
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-50 text-sm font-bold text-teal-700 ring-1 ring-teal-200/70">
                {getInitials(candidate.firstName, candidate.lastName)}
              </div>
              <div className="min-w-0">
                <h4 className="truncate text-base font-bold text-slate-950">{candidateName}</h4>
                <p className="truncate text-xs text-slate-500">{candidate.email || '—'}</p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ring-1 ${
                STATUS_STYLES[application.status] || 'bg-slate-100 text-slate-700 ring-slate-200'
              }`}
            >
              {application.status}
            </span>
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/50 text-xs text-slate-700">
            <div className="flex items-center gap-2.5 px-4 py-3">
              <Briefcase className="h-4 w-4 text-slate-400" />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-400">Applied Position</p>
                <p className="truncate font-semibold text-slate-900">
                  {application.job?.title || 'Job unavailable'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 px-4 py-3">
              <Building2 className="h-4 w-4 text-slate-400" />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-400">Employer</p>
                <p className="truncate font-semibold text-slate-900">{companyName}</p>
              </div>
            </div>
            {candidate.phone && (
              <div className="flex items-center gap-2.5 px-4 py-3">
                <Phone className="h-4 w-4 text-slate-400" />
                <span className="tabular-nums font-medium">{candidate.phone}</span>
              </div>
            )}
            {candidate.email && (
              <div className="flex items-center gap-2.5 px-4 py-3">
                <Mail className="h-4 w-4 text-slate-400" />
                <span className="truncate">{candidate.email}</span>
              </div>
            )}
            <div className="flex items-center gap-2.5 px-4 py-3">
              <Calendar className="h-4 w-4 text-slate-400" />
              <span>Applied {formatDate(application.createdAt)}</span>
            </div>
          </div>

          {application.coverLetter && (
            <div>
              <h5 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                Applicant Note / Cover Letter
              </h5>
              <p className="mt-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {application.coverLetter}
              </p>
            </div>
          )}

          {application.employerNotes && (
            <div>
              <h5 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                Employer Note
              </h5>
              <p className="mt-1.5 rounded-xl border border-blue-100 bg-blue-50/50 p-4 text-sm text-slate-700">
                {application.employerNotes}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
          {resumeRef ? (
            <button
              type="button"
              onClick={handleOpenCv}
              disabled={openingCv}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {openingCv ? 'Opening CV...' : 'View Attached Resume'}
            </button>
          ) : (
            <span className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-center text-xs font-medium text-slate-400">
              No resume attached (direct local apply)
            </span>
          )}
          {application.job?._id && (
            <Link
              to={`/admin/jobs?search=${encodeURIComponent(application.job.title || '')}`}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              View Job
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

const ManageApplicationsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || '';
  const initialSearch = searchParams.get('search') || '';

  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [page, setPage] = useState(1);

  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState(null);

  useEffect(() => {
    const s = searchParams.get('status') || '';
    const q = searchParams.get('search');
    setStatusFilter(s);
    if (q !== null) {
      setSearchInput(q);
      setDebouncedSearch(q);
    }
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (statusFilter) params.status = statusFilter;
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await adminService.getAllApplicationsAdmin(params);
      const list = res.data || res.applications || [];
      setApplications(Array.isArray(list) ? list : []);
      setPagination(res.pagination || null);
    } catch {
      toast.error('Failed to load platform applications.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleStatusChange = (val) => {
    setStatusFilter(val);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (val) next.set('status', val);
    else next.delete('status');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
            Applications Overview
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Real-time visibility into candidate submissions across all Tamil Nadu employers.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchApplications}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100/80 p-1">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value || 'all'}
                type="button"
                onClick={() => handleStatusChange(f.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  statusFilter === f.value
                    ? 'bg-white text-slate-950 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-60">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search candidate, job, or company..."
              aria-label="Search applications"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none sm:text-sm"
            />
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
        ) : applications.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">
              No applications match these filters
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Try selecting &ldquo;All Stages&rdquo; or clearing your search input.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    <th className="px-5 py-3">Candidate</th>
                    <th className="px-4 py-3">Applied Job</th>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Applied Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Quick View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {applications.map((app) => {
                    const candidate = app.candidate || {};
                    const name =
                      `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim() ||
                      'Candidate';

                    return (
                      <tr key={app._id} className="group transition-colors hover:bg-slate-50/90">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-bold text-teal-700 ring-1 ring-teal-100">
                              {getInitials(candidate.firstName, candidate.lastName)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">{name}</p>
                              <p className="truncate text-xs text-slate-500">
                                {candidate.email || candidate.phone || '—'}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 font-medium text-slate-800">
                          <span className="line-clamp-1">
                            {app.job?.title || 'Job unavailable'}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-xs font-medium text-slate-600">
                          {app.company?.companyName || app.job?.company?.companyName || 'Employer'}
                        </td>

                        <td className="px-4 py-3.5 text-xs text-slate-500">
                          {formatDate(app.createdAt)}
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${
                              STATUS_STYLES[app.status] ||
                              'bg-slate-100 text-slate-700 ring-slate-200'
                            }`}
                          >
                            {app.status}
                          </span>
                        </td>

                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedApp(app)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Inspect
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {applications.map((app) => {
                const candidate = app.candidate || {};
                const name =
                  `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim() || 'Candidate';
                return (
                  <div key={app._id} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{name}</p>
                        <p className="text-xs font-medium text-slate-700">
                          {app.job?.title || 'Job unavailable'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {app.company?.companyName || app.job?.company?.companyName || 'Employer'} • {formatDate(app.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ${
                          STATUS_STYLES[app.status] || 'bg-slate-100 text-slate-700 ring-slate-200'
                        }`}
                      >
                        {app.status}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedApp(app)}
                      className="w-full rounded-lg border border-slate-200 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Inspect Application
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {pagination && pagination.totalPages > 1 && (
        <Pagination
          currentPage={pagination.page || page}
          totalPages={pagination.totalPages}
          totalItems={pagination.total ?? applications.length}
          itemsPerPage={pagination.limit || 20}
          onPageChange={setPage}
        />
      )}

      <ApplicationDetailDrawer
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
      />
    </div>
  );
};

export default ManageApplicationsPage;
