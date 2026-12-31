import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Briefcase,
  Clock,
  GraduationCap,
  Building2,
  Calendar,
  Bookmark,
  Share2,
  Eye,
  Users,
  ChevronRight,
  Pencil,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Phone,
  MessageCircle,
  Flag,
  Utensils,
  Home as HomeIcon,
  BadgeCheck,
  Car,
  Info,
} from 'lucide-react';
import GenderIcon from '../../components/common/GenderIcon';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import * as jobService from '../../api/jobService';
import * as savedJobService from '../../api/savedJobService';
import * as applicationService from '../../api/applicationService';
import JobCard from '../../components/jobs/JobCard';
import ApplyModal from '../../components/jobs/ApplyModal';
import { formatSalary, resolveMediaUrl, getInitials } from '../../utils/helpers';
import { formatDate, formatRelativeDate, isExpired, daysUntil } from '../../utils/formatDate';
import {
  JOB_TYPES,
  EXPERIENCE_LEVELS,
  EDUCATION_LEVELS,
  APPLICATION_STATUSES,
  COMPANY_INDUSTRIES,
  TN_QUALIFICATIONS,
  REPORT_REASONS,
} from '../../utils/constants';

const getLabel = (list, value) => list.find((item) => item.value === value)?.label || value;

const SectionHeading = ({ children }) => (
  <h2 className="mb-3 text-base font-bold tracking-tight text-slate-950 sm:text-lg">
    {children}
  </h2>
);

const JobDetailSkeleton = () => (
  <div className="mx-auto max-w-6xl animate-pulse px-4 py-8">
    <div className="mb-6 h-4 w-48 rounded bg-slate-200" />
    <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-start gap-4">
        <div className="h-16 w-16 rounded-2xl bg-slate-200" />
        <div className="flex-1 space-y-3">
          <div className="h-4 w-40 rounded bg-slate-200" />
          <div className="h-7 w-2/3 rounded bg-slate-200" />
          <div className="h-5 w-44 rounded bg-slate-200" />
        </div>
      </div>
    </div>
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-36 rounded-2xl bg-slate-200" />
        ))}
      </div>
      <div className="space-y-4">
        <div className="h-64 rounded-2xl bg-slate-200" />
        <div className="h-48 rounded-2xl bg-slate-200" />
      </div>
    </div>
  </div>
);

const JobDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isCandidate, isCompany } = useAuth();
  const { language } = usePreferences();
  const isTa = language === 'ta';

  const [job, setJob] = useState(null);
  const [similarJobs, setSimilarJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isSaved, setIsSaved] = useState(false);
  const [savingJob, setSavingJob] = useState(false);

  const [hasApplied, setHasApplied] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState(null);

  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('fake-job');
  const [reportDesc, setReportDesc] = useState('');
  const [reporting, setReporting] = useState(false);

  const isOwner = isCompany && job?.company?._id === user?._id;

  const checkCandidateStatus = useCallback(
    async (jobId) => {
      if (!isAuthenticated || !isCandidate) return;
      try {
        const [savedRes, appsRes] = await Promise.allSettled([
          savedJobService.checkSavedStatus(jobId),
          applicationService.getMyApplications({ limit: 100 }),
        ]);

        if (savedRes.status === 'fulfilled') {
          const statusMap = savedRes.value?.data || {};
          setIsSaved(Boolean(statusMap[jobId]));
        }

        if (appsRes.status === 'fulfilled') {
          const apps = Array.isArray(appsRes.value?.data)
            ? appsRes.value.data
            : appsRes.value?.data?.applications || [];
          const myApp = apps.find((app) => (app.job?._id || app.job) === jobId);
          if (myApp) {
            setHasApplied(true);
            setApplicationStatus(myApp.status);
          }
        }
      } catch {
        /* silently ignore non-critical status lookup */
      }
    },
    [isAuthenticated, isCandidate],
  );

  const fetchJob = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await jobService.getJobBySlug(slug);
      const jobData = response?.data?.job || response?.job || null;
      setJob(jobData);

      if (jobData?._id) {
        jobService
          .getSimilarJobs(jobData.slug || slug)
          .then((res) => setSimilarJobs(res?.data?.jobs || res?.jobs || []))
          .catch(() => {});

        checkCandidateStatus(jobData._id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load job details.');
    } finally {
      setLoading(false);
    }
  }, [slug, checkCandidateStatus]);

  useEffect(() => {
    fetchJob();
  }, [fetchJob]);

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=/jobs/${slug}`);
      return;
    }
    if (!isCandidate) return;

    setSavingJob(true);
    try {
      await savedJobService.toggleSaveJob(job._id);
      setIsSaved((prev) => !prev);
      toast.success(isSaved ? 'Removed from saved jobs' : 'Job saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update saved job.');
    } finally {
      setSavingJob(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Job link copied!');
    } catch {
      toast.error('Failed to copy link.');
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!job?._id) return;
    setReporting(true);
    try {
      await jobService.reportJob(job._id, { reason: reportReason, description: reportDesc });
      toast.success('Report submitted. Thank you for helping keep ThiranJobs safe.');
      setShowReportModal(false);
      setReportDesc('');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to submit report');
    } finally {
      setReporting(false);
    }
  };

  const handleApplySuccess = () => {
    setHasApplied(true);
    setApplicationStatus('pending');
  };

  if (loading) return <JobDetailSkeleton />;

  if (error) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <AlertTriangle className="mb-4 h-12 w-12 text-rose-500" />
        <h1 className="mb-2 text-xl font-bold text-slate-900">Unable to load job</h1>
        <p className="mb-6 text-sm text-slate-500">{error}</p>
        <Link
          to="/jobs"
          className="rounded-xl bg-primary-700 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-primary-800"
        >
          Browse Jobs
        </Link>
      </div>
    );
  }

  if (!job) return null;

  const expired = job.deadline && isExpired(job.deadline);
  const daysLeft = job.deadline ? daysUntil(job.deadline) : null;
  const companyName =
    job.company?.companyName ||
    `${job.company?.firstName || ''} ${job.company?.lastName || ''}`.trim() ||
    'Local Employer';
  const companyId = job.company?._id || job.company?.id;
  const companyIndustry = job.company?.companyIndustry || job.company?.industry;
  const companyLocation = job.company?.companyLocation || job.company?.location;
  const companyAbout = job.company?.companyAbout || job.company?.about;
  const industryLabel = companyIndustry ? getLabel(COMPANY_INDUSTRIES, companyIndustry) : null;
  const isVerifiedCompany = job.company?.verificationStatus === 'verified';
  const statusObj = APPLICATION_STATUSES.find((s) => s.value === applicationStatus);

  const displayLocation =
    job.district && job.city
      ? `${job.city}, ${job.district}`
      : job.district || job.location || 'Tamil Nadu';
  const mapsQuery =
    job.contactOptions?.walkInAddress ||
    (job.district && job.city ? `${job.city}, ${job.district}, Tamil Nadu` : displayLocation);
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`;

  const validPhone =
    job.contactOptions?.allowPhone &&
    typeof job.contactOptions?.phone === 'string' &&
    job.contactOptions.phone.replace(/\D/g, '').length >= 7
      ? job.contactOptions.phone.trim()
      : null;

  const validWhatsappDigits =
    job.contactOptions?.allowWhatsapp &&
    typeof job.contactOptions?.whatsapp === 'string' &&
    job.contactOptions.whatsapp.replace(/\D/g, '').length >= 7
      ? job.contactOptions.whatsapp.replace(/\D/g, '')
      : null;

  const qualificationLabel =
    job.qualification && job.qualification !== 'any'
      ? getLabel(TN_QUALIFICATIONS, job.qualification)
      : 'Any Qualification';

  const experienceLabel = job.isFresherFriendly
    ? 'Fresher Welcome'
    : job.experience && job.experience !== 'any'
      ? getLabel(EXPERIENCE_LEVELS, job.experience)
      : 'Any Experience';

  const perkFacilities = [
    job.perks?.foodProvided && { icon: Utensils, label: 'Free Food / Meals' },
    job.perks?.accommodationProvided && { icon: HomeIcon, label: 'Room / Accommodation' },
    job.perks?.pfEsi && { icon: BadgeCheck, label: 'PF / ESI Coverage' },
    job.perks?.travelAllowance && { icon: Car, label: 'Travel / Fuel Support' },
  ].filter(Boolean);

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:px-6 sm:py-8 lg:px-8 lg:pb-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-sm text-slate-500">
          {isOwner ? (
            <>
              <Link to="/company/dashboard" className="hover:text-primary-700">
                Dashboard
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <Link to="/company/jobs" className="hover:text-primary-700">
                My Jobs
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              <Link to="/jobs" className="font-medium hover:text-primary-700">
                {isTa ? 'வேலைகள்' : 'Jobs'}
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
            </>
          )}
          <span className="truncate font-medium text-slate-800">{isTa && job.titleTa ? job.titleTa : job.title}</span>
        </nav>

        {/* Two-Column Editorial Architecture */}
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-[1fr_360px]">
          {/* MAIN COLUMN */}
          <div className="space-y-6">
            {/* Hero Summary Header Card */}
            <header className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs sm:p-7">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                {job.company?.companyLogo ? (
                  <img
                    src={resolveMediaUrl(job.company.companyLogo)}
                    alt={companyName}
                    className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-[#FAF8F4] text-base font-bold text-slate-700">
                    {getInitials(companyName, '')}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/company/${companyId}`}
                      className="text-sm font-bold text-slate-700 hover:text-primary-700"
                    >
                      {companyName}
                    </Link>
                    {isVerifiedCompany && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {isTa ? 'சரிபார்க்கப்பட்ட நிறுவனம்' : 'Verified Employer'}
                      </span>
                    )}
                    {industryLabel && (
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {industryLabel}
                      </span>
                    )}
                  </div>

                  <h1 className="mt-2 text-2xl leading-tight font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                    {isTa && job.titleTa ? job.titleTa : job.title}
                  </h1>

                  <p className="mt-3 text-xl font-extrabold tabular-nums text-emerald-700 sm:text-2xl">
                    {formatSalary(job.salary)}
                  </p>

                  {/* Meta Tags Row */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
                    {job.isUrgent && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2.5 py-1 text-rose-700 ring-1 ring-rose-200">
                        Urgent Hiring
                      </span>
                    )}
                    {job.type && (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-primary-50 px-2.5 py-1 text-primary-700">
                        <Briefcase className="h-3.5 w-3.5" />
                        {getLabel(JOB_TYPES, job.type)}
                      </span>
                    )}
                    {job.shift && (
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 capitalize text-slate-700">
                        {job.shift} shift
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-1 text-slate-500">
                      <Clock className="h-3.5 w-3.5" />
                      Posted {formatRelativeDate(job.createdAt)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Clean 3-Box Key Suitability Bar */}
              <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#FAF8F4] p-3.5 transition-colors hover:border-primary-300"
                >
                  <MapPin className="h-5 w-5 shrink-0 text-primary-600" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">Location</p>
                    <p className="truncate text-sm font-bold text-slate-900">{displayLocation}</p>
                    <p className="text-[11px] font-semibold text-primary-700">Open in Maps →</p>
                  </div>
                </a>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#FAF8F4] p-3.5">
                  <GraduationCap className="h-5 w-5 shrink-0 text-indigo-600" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">Qualification</p>
                    <p className="truncate text-sm font-bold text-slate-900">{qualificationLabel}</p>
                    <p className="text-[11px] text-slate-500">{experienceLabel}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-[#FAF8F4] p-3.5">
                  <GenderIcon
                    gender={job.genderPreference}
                    className={`h-5 w-5 shrink-0 ${
                      job.genderPreference === 'female'
                        ? 'text-pink-600'
                        : job.genderPreference === 'male'
                          ? 'text-sky-600'
                          : 'text-slate-600'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">Eligibility</p>
                    <p className="truncate text-sm font-bold text-slate-900">
                      {job.genderPreference === 'female'
                        ? 'Women Only'
                        : job.genderPreference === 'male'
                          ? 'Men Only'
                          : 'All Candidates'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {job.requireCv === false ? 'No CV needed' : 'Profile / CV'}
                    </p>
                  </div>
                </div>
              </div>

              {job.deadline && (
                <p
                  className={`mt-4 flex items-center gap-1.5 text-sm font-semibold ${
                    expired
                      ? 'text-rose-600'
                      : daysLeft !== null && daysLeft <= 7 && daysLeft >= 0
                        ? 'text-amber-700'
                        : 'text-slate-600'
                  }`}
                >
                  <Calendar className="h-4 w-4" />
                  {expired
                    ? 'Application deadline passed'
                    : `Apply before ${formatDate(job.deadline)}${daysLeft !== null && daysLeft <= 7 ? ` (${daysLeft === 0 ? 'Closes today' : `${daysLeft} days left`})` : ''}`}
                </p>
              )}
            </header>

            {/* Job Description */}
            {job.description && (
              <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
                <SectionHeading>{isTa ? 'வேலை விவரம்' : 'Job Description'}</SectionHeading>
                <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                  {job.description}
                </div>
              </section>
            )}

            {/* Responsibilities */}
            {job.responsibilities && (
              <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
                <SectionHeading>{isTa ? 'பணிப் பொறுப்புகள்' : 'Responsibilities'}</SectionHeading>
                <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                  {job.responsibilities}
                </div>
              </section>
            )}

            {/* Required Qualifications */}
            {job.requirements && (
              <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
                <SectionHeading>
                  {isTa ? 'தேவையான தகுதிகள்' : 'Required Qualifications'}
                </SectionHeading>
                <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                  {job.requirements}
                </div>
              </section>
            )}

            {/* Benefits & Facilities */}
            {(perkFacilities.length > 0 || job.benefits) && (
              <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
                <SectionHeading>
                  {isTa ? 'சலுகைகள் & வசதிகள்' : 'Benefits & Facilities'}
                </SectionHeading>
                {perkFacilities.length > 0 && (
                  <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {perkFacilities.map(({ icon: Icon, label }) => (
                      <div
                        key={label}
                        className="flex items-center gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3.5 py-2.5 text-sm font-semibold text-emerald-900"
                      >
                        <Icon className="h-4 w-4 text-emerald-700" />
                        <span>{label}</span>
                      </div>
                    ))}
                  </div>
                )}
                {job.benefits && (
                  <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                    {job.benefits}
                  </div>
                )}
              </section>
            )}

            {/* Application Instructions */}
            <section className="rounded-2xl border border-slate-200/90 bg-[#FAF8F4] p-6">
              <SectionHeading>
                {isTa ? 'விண்ணப்பிக்கும் முறை' : 'Application Instructions'}
              </SectionHeading>
              <div className="space-y-3 text-sm leading-relaxed text-slate-700">
                <p className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
                  <span>
                    {job.requireCv === false
                      ? 'No formatted CV or PDF resume is required for this opening. You can apply directly using your ThiranJobs profile details or call/WhatsApp the employer.'
                      : 'Review the qualification details above and submit your ThiranJobs profile (attach a CV if available) or contact the employer directly.'}
                  </span>
                </p>

                {job.contactOptions?.isWalkIn && (
                  <div className="rounded-xl border border-amber-200 bg-white p-4">
                    <p className="text-xs font-bold tracking-wider text-amber-800 uppercase">
                      Walk-in Interview Details
                    </p>
                    {job.contactOptions.walkInAddress && (
                      <p className="mt-1 font-medium text-slate-900">
                        {job.contactOptions.walkInAddress}
                      </p>
                    )}
                    {job.contactOptions.walkInTiming && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        Timing: {job.contactOptions.walkInTiming}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Skills */}
            {job.skills?.length > 0 && (
              <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
                <SectionHeading>{isTa ? 'திறன்கள்' : 'Skills'}</SectionHeading>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((skill) => (
                    <Link
                      key={skill}
                      to={`/jobs?skill=${encodeURIComponent(skill)}`}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
                    >
                      {skill}
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* STICKY RIGHT SIDEBAR */}
          <aside className="space-y-5">
            {/* Primary Sticky Action Card */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs lg:sticky lg:top-20">
              <h2 className="text-base font-bold text-slate-950">
                {isTa ? 'விண்ணப்பிக்க & தொடர்பு கொள்ள' : 'Apply & Contact'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {job.requireCv === false
                  ? 'Direct application — no resume required.'
                  : 'Quick online application in 1 step.'}
              </p>

              <div className="mt-4 space-y-2.5">
                {isCandidate && isAuthenticated && !hasApplied && !expired && (
                  <button
                    type="button"
                    onClick={() => setShowApplyModal(true)}
                    className="flex min-h-12 w-full items-center justify-center rounded-xl bg-primary-700 px-4 text-sm font-bold text-white shadow-xs transition-colors hover:bg-primary-800"
                  >
                    {isTa ? 'உடனே விண்ணப்பி' : 'Apply Now'}
                  </button>
                )}

                {isCandidate && isAuthenticated && hasApplied && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center">
                    <p className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4" />
                      Applied — {statusObj?.label || applicationStatus}
                    </p>
                    <Link
                      to="/candidate/applications"
                      className="mt-1 block text-xs font-semibold text-primary-700 hover:underline"
                    >
                      Track Application Status →
                    </Link>
                  </div>
                )}

                {!isAuthenticated && (
                  <Link
                    to={`/login?redirect=/jobs/${slug}`}
                    className="flex min-h-12 w-full items-center justify-center rounded-xl bg-primary-700 px-4 text-sm font-bold text-white transition-colors hover:bg-primary-800"
                  >
                    Login to Apply
                  </Link>
                )}

                {isOwner && (
                  <div className="space-y-2">
                    <Link
                      to={`/company/jobs/${job._id}/edit`}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Pencil className="h-4 w-4" />
                      Edit Job
                    </Link>
                    <Link
                      to={`/company/jobs/${job._id}/applications`}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary-700 px-4 text-sm font-bold text-white hover:bg-primary-800"
                    >
                      <Users className="h-4 w-4" />
                      View Applications ({job.applicationCount ?? 0})
                    </Link>
                  </div>
                )}

                {!isOwner && validPhone && (
                  <a
                    href={`tel:${validPhone}`}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
                  >
                    <Phone className="h-4 w-4" />
                    Call HR ({validPhone})
                  </a>
                )}

                {!isOwner && validWhatsappDigits && (
                  <a
                    href={`https://wa.me/${validWhatsappDigits}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 text-sm font-bold text-emerald-800 transition-colors hover:bg-emerald-100"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp Employer
                  </a>
                )}

                {isCandidate && isAuthenticated && (
                  <button
                    type="button"
                    onClick={handleToggleSave}
                    disabled={savingJob}
                    className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                      isSaved
                        ? 'border-primary-300 bg-primary-50 text-primary-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {savingJob ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-primary-600' : ''}`} />
                    )}
                    {isSaved ? 'Saved Job' : 'Save Job'}
                  </button>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Copy Link
                </button>
                {isAuthenticated && !isOwner && (
                  <button
                    type="button"
                    onClick={() => setShowReportModal(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-rose-600"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Report Listing
                  </button>
                )}
              </div>
            </div>

            {/* Job Overview Card */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
              <h3 className="mb-4 text-sm font-bold tracking-wider text-slate-950 uppercase">
                Job Summary
              </h3>
              <div className="space-y-3">
                <OverviewItem icon={Briefcase} label="Job Type" value={getLabel(JOB_TYPES, job.type)} />
                <OverviewItem icon={Clock} label="Experience" value={experienceLabel} />
                {job.education && job.education !== 'none' && job.education !== 'any' && (
                  <OverviewItem icon={GraduationCap} label="Education" value={getLabel(EDUCATION_LEVELS, job.education)} />
                )}
                {job.positions && (
                  <OverviewItem icon={Users} label="Open Positions" value={`${job.positions}`} />
                )}
                <OverviewItem icon={Calendar} label="Posted Date" value={formatDate(job.createdAt)} />
                {job.views != null && (
                  <OverviewItem icon={Eye} label="Listing Views" value={job.views.toLocaleString()} />
                )}
                {job.applicationCount != null && (
                  <OverviewItem icon={FileText} label="Applicants" value={`${job.applicationCount}`} />
                )}
              </div>
            </div>

            {/* About Employer Card */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
              <h3 className="mb-4 text-sm font-bold tracking-wider text-slate-950 uppercase">
                Employer Details
              </h3>
              <div className="flex items-center gap-3">
                {job.company?.companyLogo ? (
                  <img
                    src={resolveMediaUrl(job.company.companyLogo)}
                    alt={companyName}
                    className="h-11 w-11 rounded-xl border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                    <Building2 className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate font-bold text-slate-900">{companyName}</p>
                    {isVerifiedCompany && (
                      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                    )}
                  </div>
                  {industryLabel && (
                    <p className="text-xs text-slate-500">{industryLabel}</p>
                  )}
                </div>
              </div>

              {companyLocation && (
                <p className="mt-3 flex items-center gap-2 text-xs text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {companyLocation}
                </p>
              )}
              {companyAbout && (
                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-slate-600">
                  {companyAbout}
                </p>
              )}
              <Link
                to={`/company/${companyId}`}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-primary-700 hover:underline"
              >
                View Employer Profile
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </aside>
        </div>

        {/* Related Jobs */}
        {!isCompany && similarJobs.length > 0 && (
          <section className="mt-12 border-t border-slate-200 pt-10">
            <SectionHeading>
              {isTa ? 'ஒத்த வேலை வாய்ப்புகள்' : 'Related Jobs Nearby'}
            </SectionHeading>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {similarJobs.slice(0, 3).map((sJob) => (
                <JobCard key={sJob._id} job={sJob} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Sticky Mobile Bottom CTA Bar */}
      {!isCompany &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-slate-200 bg-white/95 px-3 py-2.5 shadow-[0_-4px_16px_rgba(15,23,42,0.08)] backdrop-blur lg:hidden"
            style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
          >
            {validPhone && (
              <a
                href={`tel:${validPhone}`}
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white"
              >
                <Phone className="h-4 w-4" />
                Call HR
              </a>
            )}
            {validWhatsappDigits && (
              <a
                href={`https://wa.me/${validWhatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-800"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            )}
            {isCandidate && isAuthenticated ? (
              hasApplied ? (
                <Link
                  to="/candidate/applications"
                  className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-50 text-xs font-bold text-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Applied
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={expired}
                  onClick={() => setShowApplyModal(true)}
                  className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-primary-700 px-4 text-xs font-bold text-white disabled:opacity-50"
                >
                  {expired ? 'Closed' : 'Apply Now'}
                </button>
              )
            ) : !isAuthenticated ? (
              <Link
                to={`/login?redirect=/jobs/${slug}`}
                className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-primary-700 px-4 text-xs font-bold text-white"
              >
                Login to Apply
              </Link>
            ) : null}
          </div>,
          document.body,
        )}

      <ApplyModal
        isOpen={showApplyModal}
        onClose={() => setShowApplyModal(false)}
        job={job}
        onSuccess={handleApplySuccess}
      />

      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Report Job Listing</h3>
            <p className="mt-1 text-sm text-slate-500">
              Help keep ThiranJobs safe by reporting misleading or fraudulent listings.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Reason
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Details (optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={reportDesc}
                  onChange={(e) => setReportDesc(e.target.value)}
                  placeholder="Describe what looks wrong..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reporting}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {reporting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

const OverviewItem = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-3">
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
      <Icon className="h-4 w-4" />
    </div>
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      <p className="truncate text-sm font-semibold text-slate-800">{value}</p>
    </div>
  </div>
);

export default JobDetailPage;
