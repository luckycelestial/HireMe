import { useState, useEffect, useCallback, useMemo, Fragment } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  MapPin,
  Calendar,
  Clock,
  Search,
  AlertTriangle,
  ShieldCheck,
  ArrowUpDown,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as applicationService from '../../api/applicationService';
import { openSignedCv } from '../../api/uploadService';
import useDebounce from '../../hooks/useDebounce';
import { usePreferences } from '../../hooks/usePreferences';
import { JOB_TYPES } from '../../utils/constants';
import { formatSalary, resolveMediaUrl, getInitials } from '../../utils/helpers';
import { formatRelativeDate, formatDateTime } from '../../utils/formatDate';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmptyState from '../../components/common/EmptyState';
import SkeletonTable from '../../components/common/SkeletonTable';

const ITEMS_PER_PAGE = 10;
const WITHDRAWABLE_STATUSES = ['pending', 'reviewed', 'shortlisted'];

const STATUS_TABS = [
  { key: 'all', labelEn: 'All Applications', labelTa: 'அனைத்தும்' },
  { key: 'pending', labelEn: 'Pending', labelTa: 'நிலுவை' },
  { key: 'reviewed', labelEn: 'Reviewed', labelTa: 'பரிசீலனை' },
  { key: 'shortlisted', labelEn: 'Shortlisted', labelTa: 'தேர்வுப் பட்டியல்' },
  { key: 'interviewed', labelEn: 'Interviewed', labelTa: 'நேர்முகம்' },
  { key: 'offered', labelEn: 'Offered', labelTa: 'வேலை வாய்ப்பு' },
  { key: 'hired', labelEn: 'Hired', labelTa: 'பணியமர்த்தல்' },
  { key: 'rejected', labelEn: 'Rejected', labelTa: 'நிராகரிப்பு' },
  { key: 'withdrawn', labelEn: 'Withdrawn', labelTa: 'திரும்பப் பெற்றது' },
];

const StatusTimeline = ({ statusHistory = [] }) => {
  if (!statusHistory.length) return null;

  return (
    <div className="relative pl-6">
      <div className="absolute top-1 bottom-1 left-2 w-0.5 bg-slate-200" />
      {statusHistory.map((entry, idx) => {
        const isLast = idx === statusHistory.length - 1;
        return (
          <div key={idx} className="relative mb-3 last:mb-0">
            <div
              className={`absolute top-1.5 -left-4 h-2.5 w-2.5 rounded-full border-2 border-white ${
                isLast ? 'bg-primary-600' : 'bg-slate-300'
              }`}
            />
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={entry.status} size="sm" />
              <span className="text-xs text-slate-400">
                {formatDateTime(entry.changedAt)}
              </span>
            </div>
            {entry.note && (
              <p className="mt-1 text-xs italic text-slate-600">&ldquo;{entry.note}&rdquo;</p>
            )}
          </div>
        );
      })}
    </div>
  );
};

const ApplicationDetailPanel = ({ application, onWithdraw }) => {
  const job = application.job || {};
  const jobType = JOB_TYPES.find((t) => t.value === job.type);
  const canWithdraw = WITHDRAWABLE_STATUSES.includes(application.status);
  const lastStatusEntry = application.statusHistory?.[application.statusHistory.length - 1];
  const companyNote = lastStatusEntry?.note || application.statusNote;

  return (
    <div className="border-t border-slate-100 bg-[#FAF8F4] px-5 py-5 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <h4 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
              Role Snapshot
            </h4>
            <div className="flex flex-wrap gap-2 text-xs">
              {jobType && (
                <span className="rounded-md bg-white px-2.5 py-1 font-semibold text-slate-700 ring-1 ring-slate-200">
                  {jobType.label}
                </span>
              )}
              <span className="rounded-md bg-white px-2.5 py-1 font-bold text-emerald-700 ring-1 ring-slate-200">
                {formatSalary(job.salary)}
              </span>
              {job.slug && (
                <Link
                  to={`/jobs/${job.slug}`}
                  className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 font-semibold text-primary-700 ring-1 ring-slate-200 hover:bg-primary-50"
                >
                  Open Job Page
                  <ExternalLink className="h-3 w-3" />
                </Link>
              )}
            </div>
          </div>

          {application.coverLetter && (
            <div>
              <h4 className="mb-1 text-xs font-bold tracking-wider text-slate-500 uppercase">
                Your Note
              </h4>
              <p className="text-sm leading-relaxed text-slate-700">
                {application.coverLetter}
              </p>
            </div>
          )}

          {application.cvUrl && (
            <button
              type="button"
              onClick={() => openSignedCv(application.cvUrl)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-primary-200 bg-white px-3.5 py-2 text-xs font-bold text-primary-700 transition-colors hover:bg-primary-50"
            >
              <FileText className="h-3.5 w-3.5" />
              View Submitted CV
              <ExternalLink className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <h4 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
              Application Timeline
            </h4>
            <StatusTimeline statusHistory={application.statusHistory} />
          </div>

          {companyNote && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
              <p className="text-xs font-bold text-amber-800">Message from Employer</p>
              <p className="mt-1 text-sm text-amber-900">{companyNote}</p>
            </div>
          )}

          {canWithdraw && (
            <button
              type="button"
              onClick={() => onWithdraw(application)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-50"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Withdraw Application
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const MyApplicationsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { language } = usePreferences();
  const isTa = language === 'ta';

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 400);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [sortBy, setSortBy] = useState('newest');
  const [expandedId, setExpandedId] = useState(null);
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [statusCounts, setStatusCounts] = useState({});

  const activeTab = searchParams.get('status') || 'all';

  const fetchStatusCounts = useCallback(async () => {
    try {
      const res = await applicationService.getMyApplicationStats();
      const stats = res?.data?.stats || res?.stats || {};
      setStatusCounts({ ...stats, all: stats.total || 0 });
    } catch {
      /* non-critical */
    }
  }, []);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: currentPage, limit: ITEMS_PER_PAGE };
      if (activeTab !== 'all') params.status = activeTab;
      if (sortBy === 'oldest') params.sort = 'createdAt';
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await applicationService.getMyApplications(params);
      setApplications(res.data || []);
      setTotalPages(res.pagination?.totalPages || 1);
      setTotalItems(res.pagination?.total || 0);
    } catch (error) {
      toast.error(error.message || 'Failed to load applications');
    } finally {
      setLoading(false);
    }
  }, [currentPage, activeTab, sortBy, debouncedSearch]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  useEffect(() => {
    fetchStatusCounts();
  }, [fetchStatusCounts]);

  const handleTabChange = (tab) => {
    setSearchParams(tab === 'all' ? {} : { status: tab });
    setCurrentPage(1);
    setExpandedId(null);
  };

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      await applicationService.withdrawApplication(withdrawTarget._id);
      setApplications((prev) =>
        prev.map((a) =>
          a._id === withdrawTarget._id ? { ...a, status: 'withdrawn' } : a,
        ),
      );
      toast.success('Application withdrawn');
      setWithdrawTarget(null);
      fetchStatusCounts();
    } catch (error) {
      toast.error(error.message || 'Failed to withdraw application');
    } finally {
      setWithdrawing(false);
    }
  };

  const tabsWithCounts = useMemo(
    () =>
      STATUS_TABS.map((tab) => ({
        ...tab,
        count: statusCounts[tab.key] ?? 0,
      })),
    [statusCounts],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold tracking-[0.12em] text-primary-700 uppercase">
            {isTa ? 'விண்ணப்ப நிலை' : 'Application Tracker'}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            {isTa ? 'என் விண்ணப்பங்கள்' : 'Applied Jobs'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isTa
              ? 'நீங்கள் விண்ணப்பித்த ஒவ்வொரு வேலையின் தற்போதைய நிலையையும் இங்கே பார்க்கலாம்.'
              : 'Track progress across your submitted applications and employer updates.'}
          </p>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200/90 bg-white p-2 sm:w-auto">
          <div className="rounded-xl bg-[#FAF8F4] px-3.5 py-2 text-center">
            <p className="text-lg font-extrabold tabular-nums text-slate-950">
              {statusCounts.all ?? 0}
            </p>
            <p className="text-[11px] font-medium text-slate-500">
              {isTa ? 'மொத்தம்' : 'Total'}
            </p>
          </div>
          <div className="rounded-xl bg-amber-50/80 px-3.5 py-2 text-center">
            <p className="text-lg font-extrabold tabular-nums text-amber-800">
              {statusCounts.pending ?? 0}
            </p>
            <p className="text-[11px] font-medium text-amber-700">
              {isTa ? 'நிலுவை' : 'Pending'}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50/80 px-3.5 py-2 text-center">
            <p className="text-lg font-extrabold tabular-nums text-emerald-800">
              {(statusCounts.shortlisted || 0) + (statusCounts.interviewed || 0) + (statusCounts.offered || 0) + (statusCounts.hired || 0)}
            </p>
            <p className="text-[11px] font-medium text-emerald-700">
              {isTa ? 'முன்னேற்றம்' : 'Progressed'}
            </p>
          </div>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {tabsWithCounts.map(({ key, labelEn, labelTa, count }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleTabChange(key)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-colors ${
                active
                  ? 'border-primary-700 bg-primary-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span>{isTa ? labelTa : labelEn}</span>
              <span
                className={`rounded px-1.5 py-0.5 text-[11px] tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search + Sort Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setCurrentPage(1);
            }}
            placeholder={
              isTa
                ? 'வேலை அல்லது நிறுவனம் தேடு...'
                : 'Search by job title, company, or location...'
            }
            aria-label="Search applications"
            className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:bg-white focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setCurrentPage(1);
              }}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="relative flex min-h-10 items-center rounded-xl border border-slate-200 bg-slate-50 px-3">
          <ArrowUpDown className="mr-2 h-3.5 w-3.5 text-slate-500" />
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Sort applications"
            className="cursor-pointer bg-transparent text-xs font-bold text-slate-800 focus:outline-none sm:text-sm"
          >
            <option value="newest">{isTa ? 'புதிய விண்ணப்பம்' : 'Newest Applied'}</option>
            <option value="oldest">{isTa ? 'பழைய விண்ணப்பம்' : 'Oldest First'}</option>
          </select>
        </div>
      </div>

      {/* Applications List */}
      {loading ? (
        <SkeletonTable rows={5} columns={5} />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Search}
          title={
            activeTab !== 'all' || debouncedSearch
              ? 'No matching applications found'
              : "You haven't applied to any jobs yet"
          }
          description={
            activeTab !== 'all' || debouncedSearch
              ? 'Try clearing your search or selecting All Applications.'
              : 'Browse local openings across Tamil Nadu and submit your first application.'
          }
          actionLabel={activeTab === 'all' && !debouncedSearch ? 'Browse Jobs' : 'Reset Filter'}
          actionHref={activeTab === 'all' && !debouncedSearch ? '/jobs' : undefined}
          onAction={
            activeTab !== 'all' || debouncedSearch
              ? () => {
                  setSearchInput('');
                  handleTabChange('all');
                }
              : undefined
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200/90 bg-white lg:block">
            <table className="w-full text-left text-sm">
              <thead>
                  <tr className="border-b border-slate-200 bg-[#FAF8F4] text-xs font-bold tracking-wider text-slate-500 uppercase">
                  <th className="px-5 py-3.5">{isTa ? 'வேலை & நிறுவனம்' : 'Job & Employer'}</th>
                  <th className="px-5 py-3.5">{isTa ? 'இடம்' : 'Location'}</th>
                  <th className="px-5 py-3.5">{isTa ? 'விண்ணப்பித்த தேதி' : 'Applied Date'}</th>
                  <th className="px-5 py-3.5">{isTa ? 'நிலை' : 'Status'}</th>
                  <th className="px-5 py-3.5 text-right">{isTa ? 'செயல்கள்' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => {
                  const job = app.job || {};
                  const company = job.company || {};
                  const companyName = company.companyName || 'Local Employer';
                  const displayLocation =
                    job.district && job.city
                      ? `${job.city}, ${job.district}`
                      : job.district || job.location || 'Tamil Nadu';
                  const isOpen = expandedId === app._id;
                  const canWithdraw = WITHDRAWABLE_STATUSES.includes(app.status);

                  return (
                    <Fragment key={app._id}>
                      <tr className="transition-colors hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            {company.companyLogo ? (
                              <img
                                src={resolveMediaUrl(company.companyLogo)}
                                alt={companyName}
                                className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#FAF8F4] text-xs font-bold text-slate-700">
                                {getInitials(companyName, '')}
                              </div>
                            )}
                            <div className="min-w-0">
                              <Link
                                to={job.slug ? `/jobs/${job.slug}` : '/jobs'}
                                className="flex items-center gap-1 font-bold text-slate-950 hover:text-primary-700"
                              >
                                <span className="truncate">{job.title || 'Job Listing'}</span>
                              </Link>
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                                <span className="truncate">{companyName}</span>
                                {company.verificationStatus === 'verified' && (
                                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                )}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {displayLocation}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-500 tabular-nums">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            {formatRelativeDate(app.createdAt, language)}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={app.status} />
                        </td>

                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setExpandedId((p) => (p === app._id ? null : app._id))}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              {isOpen ? (
                                <>
                                  <ChevronUp className="h-3.5 w-3.5" />
                                  Hide
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="h-3.5 w-3.5" />
                                  Details
                                </>
                              )}
                            </button>

                            {canWithdraw && (
                              <button
                                type="button"
                                onClick={() => setWithdrawTarget(app)}
                                className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                              >
                                Withdraw
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr>
                          <td colSpan={5} className="p-0">
                            <ApplicationDetailPanel
                              application={app}
                              onWithdraw={setWithdrawTarget}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 lg:hidden">
            {applications.map((app) => {
              const job = app.job || {};
              const company = job.company || {};
              const companyName = company.companyName || 'Local Employer';
              const displayLocation =
                job.district && job.city
                  ? `${job.city}, ${job.district}`
                  : job.district || job.location || 'Tamil Nadu';
              const isOpen = expandedId === app._id;

              return (
                <div
                  key={app._id}
                  className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white"
                >
                  <div className="p-4">
                    <div className="flex items-start gap-3">
                      {company.companyLogo ? (
                        <img
                          src={resolveMediaUrl(company.companyLogo)}
                          alt={companyName}
                          className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#FAF8F4] text-xs font-bold text-slate-700">
                          {getInitials(companyName, '')}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <Link
                          to={job.slug ? `/jobs/${job.slug}` : '/jobs'}
                          className="block truncate text-sm font-bold text-slate-950 hover:text-primary-700"
                        >
                          {job.title || 'Job Listing'}
                        </Link>
                        <p className="mt-0.5 truncate text-xs font-medium text-slate-600">
                          {companyName}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <StatusBadge status={app.status} />
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {displayLocation}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatRelativeDate(app.createdAt, language)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedId((p) => (p === app._id ? null : app._id))}
                    className="flex min-h-10 w-full items-center justify-center gap-1 border-t border-slate-100 bg-slate-50/70 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    {isOpen ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" />
                        {isTa ? 'விவரங்களை மறை' : 'Hide Timeline & Details'}
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" />
                        {isTa ? 'நிலை மற்றும் விவரங்கள் பார்' : 'View Timeline & Actions'}
                      </>
                    )}
                  </button>

                  {isOpen && (
                    <ApplicationDetailPanel
                      application={app}
                      onWithdraw={setWithdrawTarget}
                    />
                  )}
                </div>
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
        isOpen={!!withdrawTarget}
        onClose={() => setWithdrawTarget(null)}
        onConfirm={handleWithdraw}
        title="Withdraw Application"
        message={`Withdraw your application for "${withdrawTarget?.job?.title || 'this job'}" at ${withdrawTarget?.job?.company?.companyName || 'this employer'}?`}
        confirmText="Withdraw"
        variant="danger"
        isLoading={withdrawing}
      />
    </div>
  );
};

export default MyApplicationsPage;
