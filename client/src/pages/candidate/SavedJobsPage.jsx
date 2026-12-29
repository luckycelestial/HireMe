import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  MapPin,
  ShieldCheck,
  Trash2,
  ArrowUpRight,
  CheckCircle2,
  Briefcase,
} from 'lucide-react';
import toast from 'react-hot-toast';

import ApplyModal from '../../components/jobs/ApplyModal';
import Pagination from '../../components/common/Pagination';
import SkeletonCard from '../../components/common/SkeletonCard';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';

import { getMySavedJobs, toggleSaveJob } from '../../api/savedJobService';
import { getMyApplications } from '../../api/applicationService';
import { usePreferences } from '../../hooks/usePreferences';
import { formatSalary, getInitials, resolveMediaUrl } from '../../utils/helpers';
import { JOB_TYPES } from '../../utils/constants';

const ITEMS_PER_PAGE = 12;

const SavedJobsPage = () => {
  const { language } = usePreferences();
  const isTa = language === 'ta';

  const [savedJobs, setSavedJobs] = useState([]);
  const [appliedJobIds, setAppliedJobIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });

  const [unsaveTarget, setUnsaveTarget] = useState(null);
  const [unsaveLoading, setUnsaveLoading] = useState(false);
  const [applyTarget, setApplyTarget] = useState(null);

  const undoTimerRef = useRef(null);

  const fetchSavedJobs = useCallback(async (targetPage) => {
    setLoading(true);
    try {
      const [savedRes, appsRes] = await Promise.allSettled([
        getMySavedJobs({ page: targetPage, limit: ITEMS_PER_PAGE }),
        getMyApplications({ limit: 100 }),
      ]);

      if (savedRes.status === 'fulfilled') {
        const res = savedRes.value;
        setSavedJobs(res.data || []);
        setPagination({
          totalPages: res.pagination?.totalPages || 1,
          total: res.pagination?.total || 0,
        });
      } else {
        toast.error('Failed to load saved jobs');
      }

      if (appsRes.status === 'fulfilled') {
        const apps = Array.isArray(appsRes.value?.data) ? appsRes.value.data : [];
        setAppliedJobIds(
          new Set(apps.map((a) => a.job?._id || a.job).filter(Boolean)),
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSavedJobs(page);
  }, [page, fetchSavedJobs]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const handleUndoUnsave = useCallback(async (jobId, removedItem) => {
    try {
      await toggleSaveJob(jobId);
      if (removedItem) {
        setSavedJobs((prev) => [removedItem, ...prev]);
        setPagination((prev) => ({ ...prev, total: prev.total + 1 }));
      }
      toast.success('Job restored to saved list');
    } catch {
      toast.error('Failed to undo');
    }
  }, []);

  const handleConfirmUnsave = useCallback(async () => {
    if (!unsaveTarget) return;
    const jobId = unsaveTarget;
    setUnsaveLoading(true);

    const removedItem = savedJobs.find((s) => (s.job?._id || s.job) === jobId);
    setSavedJobs((prev) => prev.filter((s) => (s.job?._id || s.job) !== jobId));
    setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));

    try {
      await toggleSaveJob(jobId);
      setUnsaveTarget(null);

      const toastId = toast.success(
        (t) => (
          <div className="flex items-center gap-3">
            <span>Removed from saved jobs.</span>
            <button
              type="button"
              onClick={() => {
                toast.dismiss(t.id);
                handleUndoUnsave(jobId, removedItem);
              }}
              className="shrink-0 font-bold text-primary-600 underline hover:text-primary-700"
            >
              Undo
            </button>
          </div>
        ),
        { duration: 5000 },
      );

      undoTimerRef.current = setTimeout(() => {
        toast.dismiss(toastId);
      }, 5100);
    } catch {
      if (removedItem) {
        setSavedJobs((prev) => [...prev, removedItem]);
        setPagination((prev) => ({ ...prev, total: prev.total + 1 }));
      }
      setUnsaveTarget(null);
      toast.error('Failed to remove saved job');
    } finally {
      setUnsaveLoading(false);
    }
  }, [unsaveTarget, savedJobs, handleUndoUnsave]);

  const handleRemoveInactive = useCallback(
    async (jobId) => {
      setSavedJobs((prev) => prev.filter((s) => (s.job?._id || s.job) !== jobId));
      setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));

      try {
        await toggleSaveJob(jobId);
      } catch {
        fetchSavedJobs(page);
      }
    },
    [fetchSavedJobs, page],
  );

  const handlePageChange = useCallback((newPage) => {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold tracking-[0.12em] text-primary-700 uppercase">
            {isTa ? 'சேமிக்கப்பட்டவை' : 'Shortlist'}
          </p>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              {isTa ? 'சேமித்த வேலைகள்' : 'Saved Jobs'}
            </h1>
            {!loading && pagination.total > 0 && (
              <span className="rounded-lg bg-primary-50 px-2.5 py-0.5 text-xs font-bold text-primary-700 tabular-nums">
                {pagination.total}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {isTa
              ? 'பின்னர் விண்ணப்பிக்க நீங்கள் சேமித்த வேலை வாய்ப்புகள்.'
              : 'Compare saved roles and apply directly whenever you are ready.'}
          </p>
        </div>

        <Link
          to="/jobs"
          className="inline-flex min-h-10 items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-800 hover:bg-slate-50 sm:self-auto"
        >
          {isTa ? 'மேலும் வேலைகளைத் தேடு' : 'Explore More Jobs'}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonCard count={4} />
        </div>
      ) : savedJobs.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title={isTa ? 'சேமித்த வேலைகள் எதுவும் இல்லை' : "You haven't saved any jobs yet"}
          description={
            isTa
              ? 'உங்களுக்குப் பிடித்த வேலைகளைச் சேமித்து இங்கே எளிதாக ஒப்பிட்டு விண்ணப்பிக்கலாம்.'
              : 'Bookmark roles while browsing to compare salaries and apply later.'
          }
          actionLabel={isTa ? 'வேலைகளைப் பார்' : 'Browse Jobs'}
          actionHref="/jobs"
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {savedJobs.map((savedItem) => {
              const job = savedItem.job;
              const jobId = job?._id || job;
              const inactive = !job || typeof job === 'string' || job.isActive === false;

              if (inactive) {
                return (
                  <div
                    key={savedItem._id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div>
                      <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500">
                        Unavailable
                      </span>
                      <p className="mt-3 text-base font-bold text-slate-700">
                        {job?.title || 'This job listing is no longer active'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        The employer may have filled or closed this opening.
                      </p>
                    </div>
                    <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={() => handleRemoveInactive(jobId)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove from Saved
                      </button>
                    </div>
                  </div>
                );
              }

              const companyName =
                job.company?.companyName ||
                `${job.company?.firstName || ''} ${job.company?.lastName || ''}`.trim() ||
                'Local Employer';
              const displayLocation =
                job.district && job.city
                  ? `${job.city}, ${job.district}`
                  : job.district || job.location || 'Tamil Nadu';
              const typeObj = JOB_TYPES.find((t) => t.value === job.type);
              const typeLabel = (isTa ? typeObj?.labelTa : typeObj?.label) || job.type;
              const isApplied = appliedJobIds.has(job._id);
              const detailHref = job.slug ? `/jobs/${job.slug}` : `/jobs/${job._id}`;

              return (
                <article
                  key={savedItem._id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-colors hover:border-slate-300"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        {job.company?.companyLogo ? (
                          <img
                            src={resolveMediaUrl(job.company.companyLogo)}
                            alt={companyName}
                            className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#FAF8F4] text-xs font-bold text-slate-700">
                            {getInitials(companyName, '')}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-semibold text-slate-700">
                              {companyName}
                            </p>
                            {job.company?.verificationStatus === 'verified' && (
                              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            )}
                          </div>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="truncate">{displayLocation}</span>
                          </p>
                        </div>
                      </div>

                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                        {isTa ? 'செயலில்' : 'Active'}
                      </span>
                    </div>

                    <Link to={detailHref} className="mt-4 block">
                      <h2 className="text-lg leading-snug font-bold text-slate-950 hover:text-primary-700">
                        {job.title}
                      </h2>
                    </Link>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-base font-extrabold tabular-nums text-emerald-700">
                        {formatSalary(job.salary, language)}
                      </p>
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                        <Briefcase className="h-3 w-3" />
                        {typeLabel}
                      </span>
                    </div>
                  </div>

                  {/* Card Action Bar */}
                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                    {isApplied ? (
                      <span className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-3 text-xs font-bold text-emerald-800">
                        <CheckCircle2 className="h-4 w-4" />
                        {isTa ? 'விண்ணப்பித்தீர்கள்' : 'Applied'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setApplyTarget(job)}
                        className="inline-flex min-h-10 flex-1 items-center justify-center rounded-xl bg-primary-700 px-3 text-xs font-bold text-white transition-colors hover:bg-primary-800"
                      >
                        {isTa ? 'உடனே விண்ணப்பி' : 'Apply Now'}
                      </button>
                    )}

                    <Link
                      to={detailHref}
                      className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-slate-200 px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      {isTa ? 'விவரங்கள்' : 'View Details'}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => setUnsaveTarget(job._id)}
                      aria-label="Remove from saved jobs"
                      title="Remove from saved jobs"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-8">
            <Pagination
              currentPage={page}
              totalPages={pagination.totalPages}
              onPageChange={handlePageChange}
              totalItems={pagination.total}
              itemsPerPage={ITEMS_PER_PAGE}
            />
          </div>
        </>
      )}

      <ConfirmModal
        isOpen={!!unsaveTarget}
        onClose={() => setUnsaveTarget(null)}
        onConfirm={handleConfirmUnsave}
        title="Remove Saved Job"
        message="Remove this job from your saved list? You can re-save it anytime."
        confirmText="Remove"
        variant="warning"
        isLoading={unsaveLoading}
      />

      {applyTarget && (
        <ApplyModal
          isOpen={!!applyTarget}
          onClose={() => setApplyTarget(null)}
          job={applyTarget}
          onSuccess={() => {
            setAppliedJobIds((prev) => new Set([...prev, applyTarget._id]));
            setApplyTarget(null);
          }}
        />
      )}
    </div>
  );
};

export default SavedJobsPage;
