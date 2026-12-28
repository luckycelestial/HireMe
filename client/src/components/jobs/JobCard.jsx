import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Clock,
  Calendar,
  Heart,
  Phone,
  MessageCircle,
  GraduationCap,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import GenderIcon from '../common/GenderIcon';
import { formatSalary, truncateText, resolveMediaUrl, getInitials } from '../../utils/helpers';
import { formatRelativeDate, isExpired, daysUntil } from '../../utils/formatDate';
import { JOB_TYPES, TN_QUALIFICATIONS } from '../../utils/constants';
import { usePreferences } from '../../hooks/usePreferences';
import { useT } from '../../utils/i18n';

const getTypeLabel = (value) =>
  JOB_TYPES.find((t) => t.value === value)?.label || value;

const getQualificationLabel = (value) =>
  TN_QUALIFICATIONS.find((q) => q.value === value)?.label || value;

const SaveButton = ({ isSaved, isAnimating, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="group/save flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-rose-50 active:scale-90 dark:hover:bg-rose-950/40"
    aria-label={isSaved ? 'Unsave job' : 'Save job'}
  >
    <Heart
      className={`h-4.5 w-4.5 transition-colors ${isAnimating ? 'animate-heart-pop' : ''} ${
        isSaved
          ? 'fill-rose-500 text-rose-500'
          : 'text-slate-400 group-hover/save:text-rose-500'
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
        : 'Both';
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
  const isVerifiedCompany = company?.verificationStatus === 'verified';

  const expired = deadline && isExpired(deadline);
  const daysLeft = deadline ? daysUntil(deadline) : null;
  const companyName = company?.companyName || `${company?.firstName || ''} ${company?.lastName || ''}`.trim();
  const companyInitials = getInitials(companyName || company?.firstName, company?.lastName);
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

  const perksList = [
    perks?.foodProvided && 'Free Food',
    perks?.accommodationProvided && 'Room',
    perks?.pfEsi && 'PF / ESI',
    perks?.travelAllowance && 'Petrol',
  ].filter(Boolean);

  if (variant === 'list') {
    return (
      <div className="group relative rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-200 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
        <Link
          to={detailHref}
          className={`flex items-start gap-4 p-4 sm:p-5 ${showSaveButton ? 'pr-14' : ''}`}
        >
          {company?.companyLogo ? (
            <img
              src={resolveMediaUrl(company.companyLogo)}
              alt={companyName}
              className="h-11 w-11 shrink-0 rounded-xl border border-slate-200/80 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-xs font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {companyInitials}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[15px] leading-snug font-bold tracking-tight text-slate-900 transition-colors group-hover:text-primary-600 sm:text-base dark:text-white dark:group-hover:text-primary-400">
                  {title}
                </h3>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className="truncate">{companyName}</span>
                  {isVerifiedCompany && (
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" title="Verified Employer" />
                  )}
                </p>
              </div>

              <div className="hidden shrink-0 text-right sm:block">
                <p className="text-base font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-white">
                  {formatSalary(salary)}
                </p>
                {showDeadlineWarning && (
                  <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                    <Calendar className="h-3 w-3" />
                    {daysLeft === 0 ? 'Expires today' : `${daysLeft}d left`}
                  </span>
                )}
              </div>
            </div>

            {description && (
              <p className="mb-2.5 line-clamp-2 text-xs leading-relaxed text-slate-500 sm:text-sm dark:text-slate-400">
                {truncateText(description, 145)}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-900 tabular-nums sm:hidden dark:text-white">
                {formatSalary(salary)}
              </span>

              <button
                type="button"
                onClick={openGoogleMaps}
                title="Open location in Google Maps"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/80 px-2.5 py-1 font-medium text-slate-700 transition-colors hover:border-primary-300 hover:text-primary-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary-600 dark:text-primary-400" />
                <span>{truncateText(displayLocation, 28)}</span>
                {googleMapsUrl && <ExternalLink className="h-2.5 w-2.5 opacity-60" />}
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/80 px-2.5 py-1 font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <GenderIcon
                  gender={genderPreference}
                  className={`h-4 w-4 shrink-0 ${
                    genderPreference === 'female'
                      ? 'text-pink-600 dark:text-pink-400'
                      : genderPreference === 'male'
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-slate-500'
                  }`}
                />
                {displayGender}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/80 px-2.5 py-1 font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <GraduationCap className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                {displayQualification}
              </span>

              <span className="text-slate-400 dark:text-slate-500">
                {[
                  isUrgent && 'Urgent',
                  !isUrgent && isWalkIn && 'Walk-in',
                  getTypeLabel(type),
                  isFresherFriendly && 'Fresher OK',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>

            <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {formatRelativeDate(createdAt)}
              </span>
              {shift && <span className="capitalize">{shift} shift</span>}
              {perksList.length > 0 && (
                <span className="hidden text-slate-500 sm:inline dark:text-slate-400">
                  {perksList.join(' · ')}
                </span>
              )}
            </div>
          </div>
        </Link>

        {(hasDirectCall || hasWhatsapp) && (
          <div className="flex items-center gap-2 border-t border-slate-100 px-4 py-2.5 sm:px-5 dark:border-slate-800">
            {hasDirectCall && (
              <a
                href={`tel:${contactOptions.phone}`}
                onClick={(e) => e.stopPropagation()}
                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98]"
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
                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-all hover:border-emerald-300 hover:bg-emerald-50/50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                {t('whatsapp')}
              </a>
            )}
          </div>
        )}

        {saveButton && (
          <div className="absolute top-3.5 right-3.5 z-10">
            {saveButton}
          </div>
        )}
      </div>
    );
  }

  // Grid variant (default — 5-band disciplined hierarchy)
  return (
    <div className="group relative flex flex-col rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <Link to={detailHref} className="flex flex-1 flex-col p-4 sm:p-5">
        {/* Band 1: Company identity & title */}
        <div className={`mb-3.5 flex items-start gap-3 ${showSaveButton ? 'pr-9' : ''}`}>
          {company?.companyLogo ? (
            <img
              src={resolveMediaUrl(company.companyLogo)}
              alt={companyName}
              className="h-11 w-11 shrink-0 rounded-xl border border-slate-200/80 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-xs font-bold tracking-tight text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {companyInitials}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-[15px] leading-snug font-bold tracking-tight text-slate-900 transition-colors group-hover:text-primary-600 sm:text-base dark:text-white dark:group-hover:text-primary-400">
              {title}
            </h3>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="truncate">{companyName}</span>
              {isVerifiedCompany && (
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  title="Verified Employer"
                />
              )}
            </p>
          </div>
        </div>

        {/* Band 2: Prominent salary & restrained status metadata */}
        <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-lg font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {formatSalary(salary)}
          </p>
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            {isUrgent && (
              <span className="inline-flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                Urgent
              </span>
            )}
            {!isUrgent && isWalkIn && (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Walk-in
              </span>
            )}
            {(isUrgent || isWalkIn) && <span aria-hidden="true">·</span>}
            <span>{getTypeLabel(type)}</span>
            {isFresherFriendly && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-emerald-600 dark:text-emerald-400">Fresher</span>
              </>
            )}
          </div>
        </div>

        {/* Band 3: Aligned 3-column hairline suitability bar */}
        <div className="mb-3.5 grid grid-cols-3 divide-x divide-slate-200/80 rounded-xl border border-slate-100 bg-slate-50/75 py-2.5 text-center dark:divide-slate-700/70 dark:border-slate-800 dark:bg-slate-800/60">
          <button
            type="button"
            onClick={openGoogleMaps}
            title="Open location in Google Maps"
            className="group/map flex min-w-0 flex-col items-center px-2 py-0.5 transition-colors"
          >
            <MapPin className="h-5 w-5 text-primary-600 transition-transform group-hover/map:scale-110 dark:text-primary-400" />
            <span className="mt-1.5 line-clamp-2 text-[11px] leading-tight font-semibold text-slate-800 group-hover/map:text-primary-600 dark:text-slate-100 dark:group-hover/map:text-primary-400">
              {displayLocation}
            </span>
            {googleMapsUrl && (
              <span className="mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-medium text-primary-600 dark:text-primary-400">
                Maps <ExternalLink className="h-2.5 w-2.5" />
              </span>
            )}
          </button>

          <div className="flex min-w-0 flex-col items-center px-2 py-0.5">
            <GenderIcon
              gender={genderPreference}
              className={`h-5 w-5 ${
                genderPreference === 'female'
                  ? 'text-pink-600 dark:text-pink-400'
                  : genderPreference === 'male'
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-slate-500 dark:text-slate-400'
              }`}
            />
            <span className="mt-1.5 text-[11px] leading-tight font-semibold text-slate-800 dark:text-slate-100">
              {displayGender}
            </span>
            <span className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">Gender</span>
          </div>

          <div className="flex min-w-0 flex-col items-center px-2 py-0.5">
            <GraduationCap className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <span className="mt-1.5 text-[11px] leading-tight font-semibold text-slate-800 dark:text-slate-100">
              {displayQualification}
            </span>
            <span className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">Qual.</span>
          </div>
        </div>

        {/* Band 4: Benefits & subtle time/shift footer */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-1 text-xs text-slate-400 dark:text-slate-500">
          {perksList.length > 0 ? (
            <span className="truncate font-medium text-slate-600 dark:text-slate-300">
              {perksList.join(' · ')}
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formatRelativeDate(createdAt)}
            </span>
          )}
          <span className="shrink-0">
            {perksList.length > 0 ? formatRelativeDate(createdAt) : shift ? `${shift} shift` : ''}
          </span>
        </div>
      </Link>

      {/* Band 5: Distinct Primary (Call HR) + Secondary (WhatsApp) Actions */}
      {(hasDirectCall || hasWhatsapp) && (
        <div className="flex items-center gap-2 border-t border-slate-100 px-4 py-3 sm:px-5 dark:border-slate-800">
          {hasDirectCall && (
            <a
              href={`tel:${contactOptions.phone}`}
              onClick={(e) => e.stopPropagation()}
              className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98]"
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
              className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 transition-all hover:border-emerald-300 hover:bg-emerald-50/40 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              {t('whatsapp')}
            </a>
          )}
        </div>
      )}

      {saveButton && (
        <div className="absolute top-3.5 right-3.5 z-10">
          {saveButton}
        </div>
      )}
    </div>
  );
};

export default JobCard;
