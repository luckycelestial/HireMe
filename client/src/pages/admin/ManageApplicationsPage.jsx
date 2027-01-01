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
  pending: 'text-[#8A5A19]',
  reviewed: 'text-[#523324]',
  shortlisted: 'text-[#9E1B24]',
  hired: 'text-[#25643E]',
  rejected: 'text-[#9E1B24]',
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
    <div className="pointer-events-none fixed inset-0 z-50 flex justify-end">
      <div className="pointer-events-auto flex-1" onClick={onClose} />
      <div className="clay-card pointer-events-auto flex h-full w-full max-w-lg flex-col rounded-none rounded-l-3xl shadow-[-12px_0_32px_-8px_rgba(61,30,16,0.18)]">
        <div className="flex items-center justify-between border-b border-[#EFE6D8] px-6 py-4">
          <h3 className="text-base font-bold text-[#3D1E10]">Application Details</h3>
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
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-sm font-bold text-teal-700 ring-1 ring-teal-200/70">
                {getInitials(candidate.firstName, candidate.lastName)}
              </div>
              <div className="min-w-0">
                <h4 className="truncate text-base font-bold text-[#3D1E10]">{candidateName}</h4>
                <p className="truncate text-xs text-[#7D5E4C]">{candidate.email || '—'}</p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ring-1 ${
                STATUS_STYLES[application.status] || 'bg-[#EFE6D8] text-[#523324] ring-[#E5DACA]'
              }`}
            >
              {application.status}
            </span>
          </div>

          <div className="divide-y divide-[#EFE6D8] rounded-xl border border-[#E5DACA] bg-[#FAF5EC]/50 text-xs text-[#523324]">
            <div className="flex items-center gap-2.5 px-4 py-3">
              <Briefcase className="h-4 w-4 text-[#9A7B68]" />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#9A7B68]">Applied Position</p>
                <p className="truncate font-semibold text-[#3D1E10]">
                  {application.job?.title || 'Job unavailable'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 px-4 py-3">
              <Building2 className="h-4 w-4 text-[#9A7B68]" />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#9A7B68]">Employer</p>
                <p className="truncate font-semibold text-[#3D1E10]">{companyName}</p>
              </div>
            </div>
            {candidate.phone && (
              <div className="flex items-center gap-2.5 px-4 py-3">
                <Phone className="h-4 w-4 text-[#9A7B68]" />
                <span className="tabular-nums font-medium">{candidate.phone}</span>
              </div>
            )}
            {candidate.email && (
              <div className="flex items-center gap-2.5 px-4 py-3">
                <Mail className="h-4 w-4 text-[#9A7B68]" />
                <span className="truncate">{candidate.email}</span>
              </div>
            )}
            <div className="flex items-center gap-2.5 px-4 py-3">
              <Calendar className="h-4 w-4 text-[#9A7B68]" />
              <span>Applied {formatDate(application.createdAt)}</span>
            </div>
          </div>

          {application.employerNotes && (
            <div>
              <h5 className="text-xs font-bold tracking-wider text-[#9A7B68] uppercase">
                Employer Note
              </h5>
              <p className="mt-1.5 rounded-xl border border-[#E8C5C7] bg-[#FAF5EC] p-4 text-sm text-[#523324]">
                {application.employerNotes}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-[#EFE6D8] bg-[#FAF5EC] px-6 py-4">
          {resumeRef ? (
            <button
              type="button"
              onClick={handleOpenCv}
              disabled={openingCv}
              className="inline-flex flex-1 items-center justify-center gap-1.5 clay-btn-primary px-4 py-2.5 text-xs font-bold disabled:opacity-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {openingCv ? 'Opening CV...' : 'View Attached Resume'}
            </button>
          ) : (
            <span className="flex-1 rounded-xl border border-[#E5DACA] bg-[#FFFDF9] px-4 py-2.5 text-center text-xs font-medium text-[#9A7B68]">
              No resume attached (direct local apply)
            </span>
          )}
          {application.job?._id && (
            <Link
              to={`/admin/jobs?search=${encodeURIComponent(application.job.title || '')}`}
              className="inline-flex items-center justify-center rounded-xl border border-[#E5DACA] bg-[#FFFDF9] px-4 py-2.5 text-xs font-semibold text-[#523324] hover:bg-[#FAF5EC]"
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
          <h1 className="text-xl font-bold tracking-tight text-[#3D1E10] sm:text-2xl">
            Applications Overview
          </h1>
          <p className="mt-0.5 text-sm text-[#7D5E4C]">
            Real-time visibility into candidate submissions across all Tamil Nadu employers.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchApplications}
          className="inline-flex items-center gap-1.5 clay-btn-cream px-3.5 py-2 text-xs font-bold"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#7D5E4C]" />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="clay-card p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#EFE6D8]/80 p-1">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value || 'all'}
                type="button"
                onClick={() => handleStatusChange(f.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  statusFilter === f.value
                    ? 'bg-[#FFFDF9] text-[#3D1E10] shadow-2xs'
                    : 'text-[#664939] hover:text-[#3D1E10]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-60">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9A7B68]" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search candidate, job, or company..."
              aria-label="Search applications"
              className="w-full rounded-lg border border-[#E5DACA] bg-[#FAF5EC] py-1.5 pr-3 pl-9 text-xs text-[#3D1E10] placeholder:text-[#9A7B68] focus:border-[#9E1B24] focus:bg-[#FFFDF9] focus:outline-none sm:text-sm"
            />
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
        ) : applications.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-bold text-[#3D1E10]">
              No applications match these filters
            </h3>
            <p className="mt-1 text-xs text-[#7D5E4C]">
              Try selecting &ldquo;All Stages&rdquo; or clearing your search input.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#EFE6D8] bg-[#FAF5EC] text-[11px] font-bold tracking-wider text-[#7D5E4C] uppercase">
                    <th className="px-5 py-3">Candidate</th>
                    <th className="px-4 py-3">Applied Job</th>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Applied Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Quick View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE6D8] text-sm">
                  {applications.map((app) => {
                    const candidate = app.candidate || {};
                    const name =
                      `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim() ||
                      'Candidate';

                    return (
                      <tr key={app._id} className="group transition-colors hover:bg-[#FAF5EC]/90">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-xs font-bold text-teal-700 ring-1 ring-teal-100">
                              {getInitials(candidate.firstName, candidate.lastName)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#3D1E10]">{name}</p>
                              <p className="truncate text-xs text-[#7D5E4C]">
                                {candidate.email || candidate.phone || '—'}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 font-medium text-[#3D1E10]">
                          <span className="line-clamp-1">
                            {app.job?.title || 'Job unavailable'}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-xs font-medium text-[#664939]">
                          {app.company?.companyName || app.job?.company?.companyName || 'Employer'}
                        </td>

                        <td className="px-4 py-3.5 text-xs text-[#7D5E4C]">
                          {formatDate(app.createdAt)}
                        </td>

                        <td className="px-4 py-3.5 text-xs font-bold capitalize">
                          <span
                            className={
                              STATUS_STYLES[app.status] || 'text-[#523324]'
                            }
                          >
                            {app.status}
                          </span>
                        </td>

                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedApp(app)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5DACA] bg-[#FFFDF9] px-2.5 py-1 text-xs font-semibold text-[#523324] hover:border-[#D9A7AA] hover:bg-[#F9EDED] hover:text-[#9E1B24]"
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
            <div className="divide-y divide-[#EFE6D8] md:hidden">
              {applications.map((app) => {
                const candidate = app.candidate || {};
                const name =
                  `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim() || 'Candidate';
                return (
                  <div key={app._id} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#3D1E10]">{name}</p>
                        <p className="text-xs font-medium text-[#523324]">
                          {app.job?.title || 'Job unavailable'}
                        </p>
                        <p className="text-xs text-[#7D5E4C]">
                          {app.company?.companyName || app.job?.company?.companyName || 'Employer'} • {formatDate(app.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold capitalize ${
                          STATUS_STYLES[app.status] || 'text-[#523324]'
                        }`}
                      >
                        {app.status}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedApp(app)}
                      className="w-full rounded-lg border border-[#E5DACA] py-1.5 text-xs font-semibold text-[#523324] hover:bg-[#FAF5EC]"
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
