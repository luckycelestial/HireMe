import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Clock,
  GraduationCap,
  Lock,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { EXPERIENCE_LEVELS, JOB_TYPES } from '../../utils/constants';
import { getInitials, resolveMediaUrl } from '../../utils/helpers';
import { formatIndianSalary } from './homeContent';

const getLabel = (list, value) =>
  list.find((item) => item.value === value)?.label || value || 'Not specified';

const FeaturedJobsSection = ({ language, jobs, loading, isTeaser = false }) => {
  const isTa = language === 'ta';

  return (
    <section className="border-b border-stone-200/80 bg-white px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.14em] text-primary-700 uppercase">
              {isTa ? 'சமீபத்திய வேலை வாய்ப்புகள்' : 'Live Openings'}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              {isTa
                ? 'தற்போது ஆள் சேர்க்கும் உள்ளூர் நிறுவனங்கள்'
                : 'Recent opportunities from active employers'}
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              {isTa
                ? 'நேரடி சம்பளம், தகுதி மற்றும் பணி இட விவரங்களுடன் உண்மையான வேலை அறிவிப்புகள்.'
                : 'Every listing shows clear pay, role type, and experience expectations upfront.'}
            </p>
          </div>

          <Link
            to="/jobs"
            className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-bold text-slate-900 transition-colors hover:border-slate-400 hover:bg-stone-50 sm:self-auto"
          >
            {isTa ? 'அனைத்து வேலைகளையும் பார்' : 'Browse all jobs'}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="mt-9 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-56 animate-pulse rounded-2xl border border-stone-200 bg-stone-50 p-6"
              />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="mt-9 rounded-2xl border border-stone-200 bg-[#FAF8F4] p-8 text-center">
            <p className="text-base font-bold text-slate-900">
              {isTa
                ? 'தற்போது நேரடி வேலை அறிவிப்புகள் ஏற்றப்படுகின்றன'
                : 'Explore live openings on the jobs board'}
            </p>
            <p className="mt-1.5 text-sm text-slate-600">
              {isTa
                ? 'மாவட்டம் மற்றும் துறையின் அடிப்படையில் தேட வேலைகள் பக்கத்திற்குச் செல்லுங்கள்.'
                : 'Visit the jobs directory to search across all Tamil Nadu districts.'}
            </p>
            <Link
              to="/jobs"
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-800"
            >
              {isTa ? 'வேலைகளைப் பார்' : 'Go to Jobs'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-9 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => {
              const isVerified = isTeaser
                ? Boolean(job.isVerifiedEmployer)
                : job.company?.verificationStatus === 'verified';
              const companyName = isTeaser
                ? isTa
                  ? 'சரிபார்க்கப்பட்ட நிறுவனம்'
                  : 'Employer hidden'
                : job.company?.companyName ||
                  `${job.company?.firstName || ''} ${job.company?.lastName || ''}`.trim() ||
                  'Local Employer';
              const salaryText = isTeaser
                ? '₹ **,*** / மாதம்'
                : job.salary?.negotiable
                  ? isTa
                    ? 'அனுபவம் / நேர்முகத் தேர்வின் அடிப்படையில்'
                    : 'As per experience / Interview'
                  : formatIndianSalary(job.salary) ||
                    (isTa ? 'நேர்முகத் தேர்வில் பேசலாம்' : 'Salary discussed at interview');
              const displayLocation =
                job.district && job.city
                  ? `${job.city}, ${job.district}`
                  : job.district || job.location || 'Tamil Nadu';
              const displayTitle = isTa && job.titleTa ? job.titleTa : job.title;
              const typeLabel = getLabel(JOB_TYPES, job.type);
              const experienceLabel = job.isFresherFriendly
                ? isTa
                  ? 'Fresher பொருந்தும்'
                  : 'Fresher Welcome'
                : getLabel(EXPERIENCE_LEVELS, job.experience);
              const href = isTeaser
                ? '/login'
                : job.slug
                  ? `/jobs/${job.slug}`
                  : `/jobs/${job._id}`;

              return (
                <Link
                  key={job._id}
                  to={href}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200/90 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-[0_12px_30px_-14px_rgba(15,23,42,0.16)]"
                >
                  <div>
                    {/* Company Row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        {!isTeaser && job.company?.companyLogo ? (
                          <img
                            src={resolveMediaUrl(job.company.companyLogo)}
                            alt={companyName}
                            className="h-10 w-10 shrink-0 rounded-xl border border-stone-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-[#FAF8F4] text-xs font-bold text-slate-700">
                            {isTeaser ? <Lock className="h-4 w-4 text-primary-700" /> : getInitials(companyName, '')}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className={`truncate text-sm font-semibold text-slate-800 ${isTeaser ? 'blur-[3px] select-none' : ''}`}>
                            {companyName}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="truncate">{displayLocation}</span>
                          </p>
                        </div>
                      </div>

                      {isVerified ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {isTa ? 'சரிபார்க்கப்பட்டது' : 'Verified'}
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center rounded-md border border-stone-200 bg-stone-50 px-2 py-1 text-[11px] font-semibold text-slate-600">
                          {typeLabel}
                        </span>
                      )}
                    </div>

                    {/* Title & Salary */}
                    <h3 className="mt-4 line-clamp-2 text-lg leading-snug font-bold tracking-tight text-slate-950 transition-colors group-hover:text-primary-700">
                      {displayTitle}
                    </h3>

                    <p
                      className={`mt-2 text-base font-extrabold tabular-nums text-emerald-700 ${
                        isTeaser ? 'blur-[5px] select-none' : ''
                      }`}
                    >
                      {salaryText}
                    </p>
                  </div>

                  {/* Structured Metadata Footer */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-4 text-xs text-slate-600">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {typeLabel}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <GraduationCap className="h-3.5 w-3.5 text-slate-400" />
                        {experienceLabel}
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1 font-bold text-primary-700 transition-transform group-hover:translate-x-0.5">
                      {isTeaser ? (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          {isTa ? 'பார்க்க உள்நுழை' : 'Sign in to view'}
                        </>
                      ) : (
                        <>
                          <Briefcase className="h-3.5 w-3.5" />
                          {isTa ? 'விவரம்' : 'Details'}
                        </>
                      )}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedJobsSection;
