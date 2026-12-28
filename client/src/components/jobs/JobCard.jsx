import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Clock,
  Building2,
  Calendar,
  Heart,
  Phone,
  MessageCircle,
  GraduationCap,
  ExternalLink,
} from 'lucide-react';
import GenderIcon from '../common/GenderIcon';
import { formatSalary, truncateText } from '../../utils/helpers';
import { formatDate, formatRelativeDate, isExpired, daysUntil } from '../../utils/formatDate';
import { JOB_TYPES, TN_QUALIFICATIONS } from '../../utils/constants';
import { usePreferences } from '../../hooks/usePreferences';
import { useT } from '../../utils/i18n';

const getTypeLabel = (value) =>
  JOB_TYPES.find((t) => t.value === value)?.label || value;

const getQualificationLabel = (value) =>
  TN_QUALIFICATIONS.find((q) => q.value === value)?.label || value;

const SaveButton = ({ isSaved, isAnimating, onClick }) => (
  <button
    onClick={onClick}
    className="group/save flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-pink-50 dark:hover:bg-pink-950/30"
    aria-label={isSaved ? 'Unsave job' : 'Save job'}
  >
    <Heart
      className={`h-4 w-4 transition-colors ${isAnimating ? 'animate-heart-pop' : ''} ${
        isSaved
          ? 'fill-pink-500 text-pink-500'
          : 'text-slate-400 group-hover/save:text-pink-500'
      }`}
    />
  </button>
);

const JobCard = ({ job, variant = 'grid', isSaved = false, onToggleSave, showSaveButton = false }) => {
  const { language } = usePreferences();
  const t = useT(language);
  const {
    _id,
    title,
    slug,
    company,
    location,
    district,
    city,
    type,
    salary,
    qualification,
    isFresherFriendly,
    isUrgent,
    shift,
    genderPreference,
    perks,
    contactOptions,
    description,
    deadline,
    createdAt,
  } = job;

  const displayLocation =
    district && city ? `${city}, ${district}` : district || location;
  const mapsQuery =
    contactOptions?.walkInAddress ||
    (district && city ? `${city}, ${district}, Tamil Nadu` : displayLocation || location);
  const googleMapsUrl = mapsQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`
    : null;
  const displayGender =
    genderPreference === 'female'
      ? 'Female Only'
      : genderPreference === 'male'
        ? 'Male Only'
        : 'Any Gender';
  const displayQualification =
    qualification && qualification !== 'any'
      ? getQualificationLabel(qualification)
      : 'Any Qual.';
  const openGoogleMaps = (e) => {
    if (!googleMapsUrl) return;
    e.preventDefault();
    e.stopPropagation();
    window.open(googleMapsUrl, '_blank', 'noopener,noreferrer');
  };
  const hasDirectCall = Boolean(contactOptions?.allowPhone && contactOptions?.phone);
  const hasWhatsapp = Boolean(contactOptions?.allowWhatsapp && contactOptions?.whatsapp);
  const isWalkIn = Boolean(contactOptions?.isWalkIn);

  const expired = deadline && isExpired(deadline);
  const daysLeft = deadline ? daysUntil(deadline) : null;
  const companyName = company?.companyName || `${company?.firstName || ''} ${company?.lastName || ''}`.trim();
  // Fall back to id-based URL if slug is missing — preserves clickability of legacy data
  const detailHref = slug ? `/jobs/${slug}` : `/jobs/${_id}`;

  const [heartAnimating, setHeartAnimating] = useState(false);

  const handleSaveClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setHeartAnimating(true);
    setTimeout(() => setHeartAnimating(false), 350);
    onToggleSave?.(_id);
  };

  const saveButton = showSaveButton ? (
    <SaveButton isSaved={isSaved} isAnimating={heartAnimating} onClick={handleSaveClick} />
  ) : null;

  const showDeadlineWarning =
    deadline && !expired && daysLeft !== null && daysLeft <= 7 && daysLeft >= 0;

  if (variant === 'list') {
    return (
      <div className="group relative rounded-xl border border-slate-200 bg-white transition-all hover:border-primary-300 hover:shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:hover:border-primary-600">
        <Link
          to={detailHref}
          className={`flex items-start gap-4 p-5 ${showSaveButton ? 'pr-14' : ''}`}
        >
        {/* Company logo */}
        {company?.companyLogo ? (
          <img
            src={company.companyLogo}
            alt={companyName}
            className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
          />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-400">
            <Building2 className="h-5 w-5" />
          </div>
        )}

        {/* Center info */}
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-slate-900 group-hover:text-primary-600 dark:text-white dark:group-hover:text-primary-400">
                {title}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {companyName}
              </p>
            </div>

            {/* Salary prominent on list view */}
            <div className="hidden shrink-0 text-right sm:block">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {formatSalary(salary)}
              </p>
              {showDeadlineWarning && (
                <span className="flex items-center gap-1 text-xs font-medium text-warning-600 dark:text-amber-400">
                  <Calendar className="h-3.5 w-3.5" />
                  {daysLeft === 0 ? 'Expires today' : `${daysLeft}d left`}
                </span>
              )}
            </div>
          </div>

          {/* Description preview */}
          {description && (
            <p className="mb-2 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">
              {truncateText(description, 150)}
            </p>
          )}

          {/* Meta row — structured Location (Maps) / Qualification / Gender icons */}
          <div className="flex flex-wrap items-center gap-2">
            {isUrgent && (
              <span className="rounded-md bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                Urgent
              </span>
            )}
            {!isUrgent && isWalkIn && (
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                Walk-in
              </span>
            )}
            <button
              type="button"
              onClick={openGoogleMaps}
              title="Open location in Google Maps"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/80 transition-colors hover:bg-primary-50 hover:text-primary-700 hover:ring-primary-200 dark:bg-slate-700/60 dark:text-slate-200 dark:ring-slate-600"
            >
              <MapPin className="h-4 w-4 shrink-0 text-primary-600 dark:text-primary-400" />
              {truncateText(displayLocation, 28)}
              {googleMapsUrl && <ExternalLink className="h-3 w-3 opacity-60" />}
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50/80 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70 dark:bg-indigo-950/40 dark:text-indigo-300 dark:ring-indigo-800/60">
              <GraduationCap className="h-4 w-4 shrink-0" />
              {displayQualification}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 ${
                genderPreference === 'female'
                  ? 'bg-pink-50/90 text-pink-700 ring-pink-200/80 dark:bg-pink-950/40 dark:text-pink-300 dark:ring-pink-800/60'
                  : genderPreference === 'male'
                    ? 'bg-sky-50/90 text-sky-700 ring-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300 dark:ring-sky-800/60'
                    : 'bg-slate-50 text-slate-600 ring-slate-200/80 dark:bg-slate-700/60 dark:text-slate-300 dark:ring-slate-600'
              }`}
            >
              <GenderIcon gender={genderPreference} className="h-5 w-5 shrink-0" />
              {displayGender}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {[getTypeLabel(type), shift && `${shift} shift`].filter(Boolean).join(' • ')}
            </span>
            <span className="text-xs font-bold text-emerald-700 sm:hidden dark:text-emerald-400">
              {formatSalary(salary)}
            </span>
          </div>

          {/* Bottom row */}
          <div className="mt-2 flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formatRelativeDate(createdAt)}
            </span>
            {deadline && (
              <span
                className={`flex items-center gap-1 font-medium ${
                  expired ? 'text-danger-600 dark:text-red-400' : ''
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                {expired ? 'Expired' : `Due ${formatDate(deadline)}`}
              </span>
            )}
          </div>
        </div>
        </Link>

        {(hasDirectCall || hasWhatsapp) && (
          <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-2.5 dark:border-slate-700">
            {hasDirectCall && (
              <a
                href={`tel:${contactOptions.phone}`}
                onClick={(e) => e.stopPropagation()}
                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                <Phone className="h-3.5 w-3.5" />
                {t('callHr')}
              </a>
            )}
            {hasWhatsapp && (
              <a
                href={`https://wa.me/${contactOptions.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-green-50 px-4 text-xs font-semibold text-green-700 ring-1 ring-green-200 transition-colors hover:bg-green-100 dark:bg-green-950/40 dark:text-green-300 dark:ring-green-800"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {t('whatsapp')}
              </a>
            )}
          </div>
        )}

        {/* Right actions (sibling to Link for valid HTML & a11y) */}
        {saveButton && (
          <div className="absolute top-4 right-4 z-10">
            {saveButton}
          </div>
        )}
      </div>
    );
  }

  // Grid variant (default)
  return (
    <div className="group relative flex flex-col rounded-xl border border-slate-200 bg-white transition-all hover:border-primary-300 hover:shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:hover:border-primary-600">
      <Link to={detailHref} className="flex flex-1 flex-col p-5">
        {/* Header */}
        <div className={`mb-3 flex items-start gap-3 ${showSaveButton ? 'pr-10' : ''}`}>
          {company?.companyLogo ? (
            <img
              src={company.companyLogo}
              alt={companyName}
              className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-400">
              <Building2 className="h-5 w-5" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-base font-semibold text-slate-900 group-hover:text-primary-600 dark:text-white dark:group-hover:text-primary-400">
              {title}
            </h3>
            <p className="truncate text-sm text-slate-500 dark:text-slate-400">{companyName}</p>
          </div>
        </div>

      {/* Meta info — Single clean Salary + priority signal, then 3 Icons in one horizontal row */}
      <div className="mb-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-lg bg-emerald-50 px-2.5 py-1 text-sm font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            <span>{formatSalary(salary)}</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            {isUrgent ? (
              <span className="font-semibold text-rose-600 dark:text-rose-400">Urgent</span>
            ) : isWalkIn ? (
              <span className="font-semibold text-amber-600 dark:text-amber-400">Walk-in</span>
            ) : null}
            {(isUrgent || isWalkIn) && <span>•</span>}
            <span className="capitalize">{getTypeLabel(type)}</span>
            {isFresherFriendly && (
              <>
                <span>•</span>
                <span className="text-emerald-600 dark:text-emerald-400">Fresher OK</span>
              </>
            )}
          </div>
        </div>

        {/* 3 Key Decision Icons in the same horizontal row */}
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 px-2 py-3 text-center dark:border-slate-700/70 dark:bg-slate-900/50">
          <button
            type="button"
            onClick={openGoogleMaps}
            title="Open location in Google Maps"
            className="group/map flex min-w-0 flex-col items-center rounded-lg px-1 py-0.5 transition-colors hover:bg-primary-50/70 dark:hover:bg-primary-950/30"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-100/90 text-primary-600 transition-transform group-hover/map:scale-105 dark:bg-primary-950/60 dark:text-primary-400">
              <MapPin className="h-5 w-5" />
            </div>
            <p className="mt-1.5 line-clamp-2 text-[11px] leading-tight font-semibold text-slate-800 group-hover/map:text-primary-700 dark:text-slate-100 dark:group-hover/map:text-primary-300">
              {displayLocation}
            </p>
            {googleMapsUrl && (
              <span className="mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-medium text-primary-600 dark:text-primary-400">
                Maps <ExternalLink className="h-2.5 w-2.5" />
              </span>
            )}
          </button>

          <div className="flex min-w-0 flex-col items-center px-1 py-0.5">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                genderPreference === 'female'
                  ? 'bg-pink-100 text-pink-600 dark:bg-pink-950/60 dark:text-pink-400'
                  : genderPreference === 'male'
                    ? 'bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400'
                    : 'bg-slate-200/70 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
              }`}
            >
              <GenderIcon gender={genderPreference} className="h-6 w-6" />
            </div>
            <p className="mt-1.5 text-[11px] leading-tight font-semibold text-slate-800 dark:text-slate-100">
              {displayGender}
            </p>
            <span className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">Gender</span>
          </div>

          <div className="flex min-w-0 flex-col items-center px-1 py-0.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <GraduationCap className="h-5 w-5" />
            </div>
            <p className="mt-1.5 text-[11px] leading-tight font-semibold text-slate-800 dark:text-slate-100">
              {displayQualification}
            </p>
            <span className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">Qual.</span>
          </div>
        </div>
      </div>

      {/* Perks — clean single-line text only when present (no skill pill clutter) */}
      {(perks?.foodProvided || perks?.accommodationProvided || perks?.pfEsi || perks?.travelAllowance) && (
        <div className="mb-3 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
          {perks.foodProvided && <span>✓ Free Food</span>}
          {perks.accommodationProvided && <span>✓ Room</span>}
          {perks.pfEsi && <span>✓ PF / ESI</span>}
          {perks.travelAllowance && <span>✓ Petrol</span>}
        </div>
      )}

      {/* Footer */}
      <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-400 dark:border-slate-700 dark:text-slate-500">
        <span className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {formatRelativeDate(createdAt)}
        </span>
        {shift && <span className="capitalize text-slate-500 dark:text-slate-400">{shift} shift</span>}
      </div>
      </Link>
      {(hasDirectCall || hasWhatsapp) && (
        <div className="flex items-center gap-2 border-t border-slate-100 px-4 py-3 dark:border-slate-700">
          {hasDirectCall && (
            <a
              href={`tel:${contactOptions.phone}`}
              onClick={(e) => e.stopPropagation()}
              className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              <Phone className="h-3.5 w-3.5" />
              {t('callHr')}
            </a>
          )}
          {hasWhatsapp && (
            <a
              href={`https://wa.me/${contactOptions.whatsapp.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-green-50 py-2 text-xs font-semibold text-green-700 ring-1 ring-green-200 transition-colors hover:bg-green-100 dark:bg-green-950/40 dark:text-green-300 dark:ring-green-800"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {t('whatsapp')}
            </a>
          )}
        </div>
      )}
      {saveButton && (
        <div className="absolute top-4 right-4 z-10">
          {saveButton}
        </div>
      )}
    </div>
  );
};

export default JobCard;
