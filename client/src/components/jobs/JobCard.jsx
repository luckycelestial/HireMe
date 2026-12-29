import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Clock,
  Bookmark,
  Phone,
  MessageCircle,
  GraduationCap,
  Briefcase,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';
import GenderIcon from '../common/GenderIcon';
import { formatSalary, truncateText, resolveMediaUrl, getInitials } from '../../utils/helpers';
import { formatRelativeDate, isExpired, daysUntil } from '../../utils/formatDate';
import { EXPERIENCE_LEVELS, JOB_TYPES, TN_QUALIFICATIONS } from '../../utils/constants';
import { usePreferences } from '../../hooks/usePreferences';
import { useT } from '../../utils/i18n';

const getOptionLabel = (list, value, isTa = false) => {
  const item = list.find((i) => i.value === value);
  if (!item) return value;
  return (isTa ? item.labelTa : item.label) || item.label || value;
};

const JobCard = ({
  job,
  variant = 'grid',
  isSaved = false,
  onToggleSave,
  showSaveButton = false,
}) => {
  const { language } = usePreferences();
  const t = useT(language);
  const isTa = language === 'ta';
  const [saveAnimating, setSaveAnimating] = useState(false);

  const {
    _id,
    title,
    titleTa,
    slug,
    company,
    location,
    district,
    city,
    type,
    salary,
    qualification,
    experience,
    isFresherFriendly,
    isUrgent,
    genderPreference,
    contactOptions,
    deadline,
    createdAt,
  } = job;

  const displayLocation =
    district && city ? `${city}, ${district}` : district || location || 'Tamil Nadu';
  const mapsQuery =
    contactOptions?.walkInAddress ||
    (district && city ? `${city}, ${district}, Tamil Nadu` : displayLocation);
  const googleMapsUrl = mapsQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`
    : null;

  const qualificationLabel =
    qualification && qualification !== 'any'
      ? getOptionLabel(TN_QUALIFICATIONS, qualification)
      : isTa
        ? 'அனைத்து தகுதி'
        : 'Any Qualification';

  const experienceLabel = isFresherFriendly
    ? isTa
      ? 'அனுபவமற்றோர்'
      : 'Fresher Friendly'
    : experience && experience !== 'any'
      ? getOptionLabel(EXPERIENCE_LEVELS, experience, isTa)
      : isTa
        ? 'எந்த அனுபவமும்'
        : 'Any Experience';

  const hasGenderRestriction =
    genderPreference === 'female' || genderPreference === 'male';
  const genderLabel =
    genderPreference === 'female'
      ? isTa
        ? 'பெண்கள் மட்டும்'
        : 'Women Only'
      : genderPreference === 'male'
        ? isTa
          ? 'ஆண்கள் மட்டும்'
          : 'Men Only'
        : null;

  const validPhone =
    contactOptions?.allowPhone &&
    typeof contactOptions?.phone === 'string' &&
    contactOptions.phone.replace(/\D/g, '').length >= 7
      ? contactOptions.phone.trim()
      : null;

  const validWhatsappDigits =
    contactOptions?.allowWhatsapp &&
    typeof contactOptions?.whatsapp === 'string' &&
    contactOptions.whatsapp.replace(/\D/g, '').length >= 7
      ? contactOptions.whatsapp.replace(/\D/g, '')
      : null;

  const isVerifiedCompany = company?.verificationStatus === 'verified';
  const expired = deadline && isExpired(deadline);
  const daysLeft = deadline ? daysUntil(deadline) : null;
  const companyName =
    company?.companyName ||
    `${company?.firstName || ''} ${company?.lastName || ''}`.trim() ||
    'Local Employer';
  const companyInitials = getInitials(companyName, '');
  const detailHref = slug ? `/jobs/${slug}` : `/jobs/${_id}`;

  const handleSaveClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setSaveAnimating(true);
    setTimeout(() => setSaveAnimating(false), 350);
    onToggleSave?.(_id);
  };

  const openGoogleMaps = (e) => {
    if (!googleMapsUrl) return;
    e.preventDefault();
    e.stopPropagation();
    window.open(googleMapsUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <article
      className={`group relative flex flex-col rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-200 hover:border-slate-300 hover:shadow-[0_10px_28px_-12px_rgba(15,23,42,0.14)] ${
        variant === 'list' ? 'sm:flex-row sm:items-stretch' : ''
      }`}
    >
      {/* Top / Main Info */}
      <div className="flex flex-1 flex-col p-5">
        {/* Row 1: Company identity + Save bookmark */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {company?.companyLogo ? (
              <img
                src={resolveMediaUrl(company.companyLogo)}
                alt={companyName}
                className="h-11 w-11 shrink-0 rounded-xl border border-slate-200/90 object-cover"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-[#FAF8F4] text-xs font-bold tracking-tight text-slate-700">
                {companyInitials}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-semibold text-slate-700">
                  {companyName}
                </p>
                {isVerifiedCompany && (
                  <span
                    className="inline-flex shrink-0 items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200/80"
                    title="Verified Employer"
                  >
                    <ShieldCheck className="h-3 w-3" />
                    {isTa ? 'சரிபார்க்கப்பட்டது' : 'Verified'}
                  </span>
                )}
              </div>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                <Clock className="h-3 w-3 shrink-0 text-slate-400" />
                <span>{formatRelativeDate(createdAt, language)}</span>
                {!expired && daysLeft !== null && daysLeft <= 5 && daysLeft >= 0 && (
                  <span className="font-semibold text-amber-700">
                    • {isTa ? (daysLeft === 0 ? 'இன்று கடைசி' : `${daysLeft} நாட்கள்`) : (daysLeft === 0 ? 'Closes today' : `${daysLeft}d left`)}
                  </span>
                )}
              </p>
            </div>
          </div>

          {showSaveButton && (
            <button
              type="button"
              onClick={handleSaveClick}
              aria-label={isSaved ? 'Remove from saved jobs' : 'Save job'}
              aria-pressed={isSaved}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors active:scale-90 ${
                isSaved
                  ? 'border-primary-200 bg-primary-50 text-primary-700'
                  : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-700'
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${saveAnimating ? 'animate-heart-pop' : ''} ${
                  isSaved ? 'fill-primary-600' : ''
                }`}
              />
            </button>
          )}
        </div>

        {/* Row 2: Job Title & Prominent Salary */}
        <Link to={detailHref} className="mt-3.5 block">
          <div className="flex flex-wrap items-center gap-2">
            {isUrgent && (
              <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-rose-200/80">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
                {isTa ? 'அவசர தேவை' : 'Urgent'}
              </span>
            )}
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
              {getOptionLabel(JOB_TYPES, type, isTa)}
            </span>
          </div>

          <h3 className="mt-2 line-clamp-2 text-lg leading-snug font-bold tracking-tight text-slate-950 transition-colors group-hover:text-primary-700">
            {isTa && titleTa ? titleTa : title}
          </h3>
        </Link>

        <p className="mt-2 text-lg font-extrabold tracking-tight tabular-nums text-emerald-700">
          {formatSalary(salary, language)}
        </p>

        {/* Row 3: Essential Suitability Specs (Location, Experience, Qualification, optional Gender) */}
        <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={openGoogleMaps}
              title="Open location in Google Maps"
              className="inline-flex min-w-0 items-center gap-1.5 font-medium text-slate-700 transition-colors hover:text-primary-700"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary-600" />
              <span className="truncate">{truncateText(displayLocation, 34)}</span>
            </button>

            {hasGenderRestriction && (
              <span
                className={`inline-flex shrink-0 items-center gap-1 font-semibold ${
                  genderPreference === 'female' ? 'text-pink-700' : 'text-sky-700'
                }`}
              >
                <GenderIcon gender={genderPreference} className="h-3.5 w-3.5" />
                {genderLabel}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>{experienceLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>{qualificationLabel}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Footer Actions: View Details + conditional Call HR / WhatsApp */}
      <div className="flex items-center gap-1.5 border-t border-slate-100 bg-slate-50/60 px-3.5 py-3 rounded-b-2xl">
        <Link
          to={detailHref}
          className={`inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2.5 text-xs font-bold transition-colors ${
            validPhone || validWhatsappDigits
              ? 'border border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
              : 'flex-1 bg-slate-950 text-white hover:bg-primary-700'
          }`}
        >
          <span>{validPhone || validWhatsappDigits ? (isTa ? 'விவரம்' : 'Details') : (isTa ? 'விவரம் பார்' : 'View Details')}</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
        </Link>

        {validPhone && (
          <a
            href={`tel:${validPhone}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-emerald-600 px-2.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-emerald-700"
          >
            <Phone className="h-3.5 w-3.5 shrink-0" />
            <span>{t('callHr')}</span>
          </a>
        )}

        {validWhatsappDigits && (
          <a
            href={`https://wa.me/${validWhatsappDigits}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-emerald-200 bg-white px-2.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{t('whatsapp')}</span>
          </a>
        )}
      </div>
    </article>
  );
};

export default JobCard;
