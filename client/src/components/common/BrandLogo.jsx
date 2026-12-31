import { Link } from 'react-router-dom';
import { Briefcase, MapPin } from 'lucide-react';

export const BRAND_NAME = 'ThiranJobs';

/**
 * Shared brand logo lockup used across the topbar, role sidebars, and footer.
 */
const BrandLogo = ({ to = '/', badge = null, variant = 'default', className = '' }) => {
  const iconBox =
    variant === 'employer' ? (
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#9E1B24] text-white shadow-[0_8px_16px_-4px_rgba(158,27,36,0.4),inset_0_3px_5px_rgba(255,255,255,0.32),inset_0_-4px_8px_rgba(74,9,13,0.45)] transition-transform group-hover:scale-105">
        <Briefcase className="h-4.5 w-4.5" />
      </span>
    ) : variant === 'admin' ? (
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 text-white shadow-sm transition-transform group-hover:scale-105">
        <Briefcase className="h-4.5 w-4.5" />
        <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-white text-blue-700 ring-1 ring-slate-200">
          <MapPin className="h-2.5 w-2.5" />
        </span>
      </span>
    ) : variant === 'footer' ? (
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 text-white">
        <Briefcase className="h-4 w-4" />
      </span>
    ) : (
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-600 text-white shadow-xs transition-transform group-hover:scale-105">
        <Briefcase className="h-4.5 w-4.5" />
      </span>
    );

  const titleClass =
    variant === 'employer'
      ? 'text-lg font-bold tracking-tight text-[#3D1E10]'
      : variant === 'footer'
        ? 'text-lg font-extrabold tracking-tight text-slate-950'
        : variant === 'admin'
          ? 'text-[17px] font-bold tracking-tight text-slate-950'
          : 'text-[17px] font-bold tracking-tight text-slate-900';

  const badgeEl = badge ? (
    variant === 'admin' ? (
      <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-blue-700 uppercase ring-1 ring-blue-200/70">
        {badge}
      </span>
    ) : (
      <span className="text-[11px] font-bold tracking-wide text-[#664939] uppercase">
        {badge}
      </span>
    )
  ) : null;

  return (
    <Link to={to} className={`group inline-flex items-center gap-2.5 ${className}`.trim()}>
      {iconBox}
      <span className="flex items-baseline gap-1.5">
        <span className={titleClass}>{BRAND_NAME}</span>
        {badgeEl}
      </span>
    </Link>
  );
};

export default BrandLogo;
