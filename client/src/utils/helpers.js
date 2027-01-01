import { APPLICATION_STATUSES } from './constants';

/**
 * "₹14,000 - ₹21,000/mo" or Tamil localized unit
 */
export const formatSalary = (salary, lang = 'en') => {
  const isTa = lang === 'ta';
  if (!salary) return isTa ? 'சம்பளம் குறிப்பிடவில்லை' : 'Not specified';

  const { min, max, currency = 'INR', period = 'monthly' } = salary;

  const formatter = new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });

  const periodLabel = isTa
    ? period === 'yearly'
      ? '/ஆண்டு'
      : period === 'hourly'
        ? '/மணி'
        : '/மாதம்'
    : period === 'yearly'
      ? '/yr'
      : period === 'hourly'
        ? '/hr'
        : '/mo';

  if (min && max) return `${formatter.format(min)} - ${formatter.format(max)}${periodLabel}`;
  if (min) return isTa ? `${formatter.format(min)} முதல்${periodLabel}` : `From ${formatter.format(min)}${periodLabel}`;
  if (max) return isTa ? `${formatter.format(max)} வரை${periodLabel}` : `Up to ${formatter.format(max)}${periodLabel}`;
  return isTa ? 'சம்பளம் குறிப்பிடவில்லை' : 'Not specified';
};

/**
 * Decodes common HTML entities (&amp;, &quot;, &#39;, &lt;, &gt;) stored in legacy inputs.
 */
export const decodeHtml = (str) => {
  if (!str || typeof str !== 'string') return str || '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
};

/**
 * Tailwind color classes for application status badges
 */
export const getStatusColor = (status) => {
  const statusObj = APPLICATION_STATUSES.find((s) => s.value === status);
  const colorMap = {
    warning: 'bg-warning-100 text-warning-600',
    info: 'bg-info-50 text-info-600',
    primary: 'bg-primary-100 text-primary-700',
    success: 'bg-success-100 text-success-700',
    danger: 'bg-danger-100 text-danger-700',
    default: 'bg-gray-100 text-gray-600',
  };
  return colorMap[statusObj?.color] || colorMap.default;
};

/**
 * Tailwind color classes for job type badges
 */
export const getJobTypeColor = (type) => {
  const colorMap = {
    'full-time': 'bg-primary-100 text-primary-700',
    'part-time': 'bg-warning-100 text-warning-600',
    remote: 'bg-success-100 text-success-700',
    hybrid: 'bg-info-50 text-info-600',
    contract: 'bg-danger-100 text-danger-700',
    internship: 'bg-purple-100 text-purple-700',
  };
  return colorMap[type] || 'bg-gray-100 text-gray-600';
};

/**
 * Truncate text with "..."
 */
export const truncateText = (text, maxLength) => {
  if (!text || text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}...`;
};

/**
 * Avatar initials fallback — "JD"
 */
export const getInitials = (firstName, lastName) => {
  const first = firstName?.charAt(0)?.toUpperCase() || '';
  const last = lastName?.charAt(0)?.toUpperCase() || '';
  return `${first}${last}` || '?';
};

/**
 * "1 job" / "5 jobs"
 */
export const pluralize = (count, singular, plural) => {
  return `${count} ${count === 1 ? singular : plural || `${singular}s`}`;
};

/**
 * Builds URL query string, filtering out empty/null values
 */
export const buildQueryString = (params) => {
  const filtered = Object.entries(params).filter(
    ([, value]) => value !== null && value !== undefined && value !== '',
  );
  if (filtered.length === 0) return '';
  return `?${new URLSearchParams(Object.fromEntries(filtered)).toString()}`;
};

/**
 * Resolves uploaded API file paths against the configured backend origin
 * so avatars and company logos work across separate frontend/API deployments.
 */
export const resolveMediaUrl = (url) => {
  if (!url || typeof url !== 'string') return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('/api')) {
    const apiBase = import.meta.env.VITE_API_URL || '/api';
    if (/^https?:\/\//i.test(apiBase)) {
      return `${apiBase.replace(/\/api\/?$/, '')}${url}`;
    }
  }
  return url;
};

/**
 * Returns true if a company user currently has active admin-approved ad access.
 */
export const hasValidAdAccess = (user) => {
  if (!user || user.role !== 'company') return false;
  if (!user.canPostJobs) return false;
  if (user.adAccessExpiresAt && new Date(user.adAccessExpiresAt) < new Date()) {
    return false;
  }
  return true;
};

/**
 * Formats a date string into a readable short local date, e.g. "Dec 29, 2026"
 */
export const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const triggerBlobDownload = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
