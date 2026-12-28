import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  SlidersHorizontal,
  X,
  Search,
  MapPin,
  Briefcase,
  ArrowUpDown,
  ChevronDown,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';

import JobCard from '../../components/jobs/JobCard';
import JobFilters from '../../components/jobs/JobFilters';
import Pagination from '../../components/common/Pagination';
import SkeletonCard from '../../components/common/SkeletonCard';
import EmptyState from '../../components/common/EmptyState';

import { getAllJobs, getJobStats } from '../../api/jobService';
import { checkSavedStatus, toggleSaveJob } from '../../api/savedJobService';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import { useT } from '../../utils/i18n';
import useDebounce from '../../hooks/useDebounce';
import { SORT_OPTIONS } from '../../utils/constants';
import { pluralize } from '../../utils/helpers';
import { resolveLocationAlias, getKeywordSuggestions } from '../../utils/locationAliases';

const ITEMS_PER_PAGE = 12;

const ARRAY_FILTER_KEYS = [
  'type',
  'experience',
  'education',
  'industry',
  'skills',
  'district',
  'category',
  'qualification',
];

/**
 * Parse URL search params into a structured filters object.
 * Array-typed filters are stored as comma-separated values in the URL.
 */
const parseFiltersFromURL = (searchParams) => {
  const filters = {};
  for (const key of ARRAY_FILTER_KEYS) {
    const raw =
      searchParams.get(key) ||
      (key === 'skills' ? searchParams.get('skill') : null);
    if (raw) filters[key] = raw.split(',').filter(Boolean);
  }
  const textKeys = ['search', 'location', 'salaryMin', 'salaryMax', 'postedWithin', 'sort', 'fresher', 'walkIn', 'urgent', 'gender'];
  for (const key of textKeys) {
    const raw = searchParams.get(key);
    if (raw) filters[key] = raw;
  }
  return filters;
};

/**
 * Serialize a filters object back to URLSearchParams, dropping empty values.
 */
const filtersToSearchParams = (filters) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (!value || (Array.isArray(value) && value.length === 0)) continue;
    params.set(key, Array.isArray(value) ? value.join(',') : value);
  }
  return params;
};

const JobListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated, isCandidate } = useAuth();
  const { language } = usePreferences();
  const t = useT(language);

  // Filters derived from URL
  const filters = useMemo(() => parseFiltersFromURL(searchParams), [searchParams]);

  // Local state for text inputs (debounced before URL sync)
  const [searchInput, setSearchInput] = useState(filters.search || '');
  const [locationInput, setLocationInput] = useState(filters.location || '');

  // Debounced values
  const debouncedSearch = useDebounce(searchInput, 500);
  const debouncedLocation = useDebounce(locationInput, 500);

  // UI state
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Data state
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [stats, setStats] = useState({});
  const [savedJobIds, setSavedJobIds] = useState(new Set());

  // Sync debounced text inputs → URL (resolving TN abbreviations like cbe, chn, mdu)
  useEffect(() => {
    const resolved = resolveLocationAlias(debouncedSearch);
    if (resolved && resolved !== debouncedSearch) {
      setSearchInput(resolved);
    }
    const currentSearch = filters.search || '';
    if (resolved !== currentSearch) {
      handleFilterChange('search', resolved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    const resolved = resolveLocationAlias(debouncedLocation);
    if (resolved && resolved !== debouncedLocation) {
      setLocationInput(resolved);
    }
    const currentLocation = filters.location || '';
    if (resolved !== currentLocation) {
      handleFilterChange('location', resolved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedLocation]);

  // Fetch jobs whenever URL params change
  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true);
      try {
        const page = parseInt(searchParams.get('page')) || 1;
        const params = { ...filters, page, limit: ITEMS_PER_PAGE };

        // Convert array filters for API
        for (const key of ARRAY_FILTER_KEYS) {
          if (params[key] && Array.isArray(params[key])) {
            params[key] = params[key].join(',');
          }
        }

        const response = await getAllJobs(params);
        setJobs(response.data || response.jobs || []);
        setPagination({
          page: response.pagination?.page || page,
          totalPages: response.pagination?.totalPages || 1,
          total: response.pagination?.total || 0,
        });
      } catch {
        toast.error('Failed to load jobs');
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, [searchParams, filters]);

  // Fetch stats on mount
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await getJobStats();
        setStats(data?.data || data?.stats || data || {});
      } catch {
        // Stats are non-critical
      }
    };
    fetchStats();
  }, []);

  // Check saved status for visible jobs
  useEffect(() => {
    if (!isAuthenticated || !isCandidate || jobs.length === 0) return;

    const checkSaved = async () => {
      try {
        const jobIds = jobs.map((j) => j._id);
        const results = await checkSavedStatus(jobIds);
        const statusMap = results?.data || results || {};
        const savedIds = new Set(
          Array.isArray(statusMap)
            ? statusMap.filter((r) => r.isSaved).map((r) => r.jobId)
            : statusMap.savedJobIds
              ? statusMap.savedJobIds
              : Object.entries(statusMap)
                  .filter(([, isSaved]) => Boolean(isSaved))
                  .map(([id]) => id)
        );
        setSavedJobIds(savedIds);
      } catch {
        // Non-critical
      }
    };
    checkSaved();
  }, [jobs, isAuthenticated, isCandidate]);

  const handleFilterChange = useCallback(
    (key, value) => {
      const updated = { ...filters, [key]: value };

      // When a filter changes (not page), reset to page 1
      if (key !== 'page') {
        delete updated.page;
      }

      // Clean up empty values
      for (const k of Object.keys(updated)) {
        if (!updated[k] || (Array.isArray(updated[k]) && updated[k].length === 0)) {
          delete updated[k];
        }
      }

      setSearchParams(filtersToSearchParams(updated), { replace: true });
    },
    [filters, setSearchParams],
  );

  const handleClearAll = useCallback(() => {
    setSearchInput('');
    setLocationInput('');
    setSearchParams(new URLSearchParams(), { replace: true });
  }, [setSearchParams]);

  const handlePageChange = useCallback(
    (page) => {
      handleFilterChange('page', page.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleFilterChange],
  );

  const handleToggleSave = useCallback(
    async (jobId) => {
      if (!isAuthenticated) {
        toast.error('Please login to save jobs');
        return;
      }
      const wasSaved = savedJobIds.has(jobId);
      try {
        await toggleSaveJob(jobId);
        setSavedJobIds((prev) => {
          const next = new Set(prev);
          if (wasSaved) next.delete(jobId);
          else next.add(jobId);
          return next;
        });
        toast.success(wasSaved ? 'Job removed from saved' : 'Job saved', {
          id: `save-${jobId}`,
        });
      } catch {
        toast.error('Failed to save job');
      }
    },
    [isAuthenticated, savedJobIds],
  );

  const handleRemoveFilter = useCallback(
    (key, value) => {
      if (ARRAY_FILTER_KEYS.includes(key)) {
        const updated = (filters[key] || []).filter((v) => v !== value);
        handleFilterChange(key, updated);
      } else {
        handleFilterChange(key, '');
        if (key === 'search') setSearchInput('');
        if (key === 'location') setLocationInput('');
      }
    },
    [filters, handleFilterChange],
  );

  // Collect active filter chips for display
  const activeFilterChips = useMemo(() => {
    const chips = [];
    for (const key of ARRAY_FILTER_KEYS) {
      if (filters[key]?.length) {
        filters[key].forEach((val) => chips.push({ key, value: val, label: val }));
      }
    }
    if (filters.search) chips.push({ key: 'search', value: filters.search, label: `"${filters.search}"` });
    if (filters.location) chips.push({ key: 'location', value: filters.location, label: `📍 ${filters.location}` });
    if (filters.salaryMin) chips.push({ key: 'salaryMin', value: filters.salaryMin, label: `Min ₹${filters.salaryMin}` });
    if (filters.salaryMax) chips.push({ key: 'salaryMax', value: filters.salaryMax, label: `Max ₹${filters.salaryMax}` });
    if (filters.fresher === 'true') chips.push({ key: 'fresher', value: 'true', label: 'Fresher Friendly' });
    if (filters.walkIn === 'true') chips.push({ key: 'walkIn', value: 'true', label: 'Walk-in Interview' });
    if (filters.urgent === 'true') chips.push({ key: 'urgent', value: 'true', label: 'Urgent Hiring' });
    if (filters.gender === 'female') chips.push({ key: 'gender', value: 'female', label: 'Women / Sales Girl' });
    if (filters.gender === 'male') chips.push({ key: 'gender', value: 'male', label: 'Men Only' });
    if (filters.postedWithin) chips.push({ key: 'postedWithin', value: filters.postedWithin, label: `Within ${filters.postedWithin}` });
    return chips;
  }, [filters]);

  // Filter change handler for sidebar (adapts location to use local state)
  const handleSidebarFilterChange = useCallback(
    (key, value) => {
      if (key === 'location') {
        setLocationInput(value);
        return;
      }
      handleFilterChange(key, value);
    },
    [handleFilterChange],
  );

  const sidebarFilters = useMemo(
    () => ({ ...filters, location: locationInput }),
    [filters, locationInput],
  );

  const currentPage = parseInt(searchParams.get('page')) || 1;
  const showSaveButton = isAuthenticated && isCandidate;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* 1. Full-Bleed Gradient Hero Canvas */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-700 via-primary-600 to-emerald-600 px-4 pt-20 pb-14 text-white sm:px-6 sm:pt-24 sm:pb-16 lg:px-8 dark:from-slate-900 dark:via-primary-950 dark:to-emerald-950">
        {/* Subtle ambient radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-72 w-72 rounded-full bg-white/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-emerald-300/20 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl">
          {/* Top greeting + live open-roles pill */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-white sm:text-xl">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.9)]" />
              <span>
                {isAuthenticated && user?.firstName
                  ? language === 'ta'
                    ? `வரவேற்கிறோம், ${user.firstName}`
                    : `Welcome back, ${user.firstName}`
                  : language === 'ta'
                    ? 'வரவேற்கிறோம்'
                    : 'Welcome to HireMe'}
              </span>
            </p>
            {pagination.total > 0 && (
              <span className="inline-flex items-center rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold text-white tabular-nums backdrop-blur-md">
                {pagination.total.toLocaleString()} open roles
              </span>
            )}
          </div>

          {/* Hero body */}
          <div className="mt-4 flex min-h-[34vh] flex-col items-center justify-center gap-6 text-center sm:mt-6 sm:min-h-[260px] sm:flex-row sm:justify-between sm:text-left">
            <div className="max-w-lg">
              <h1 className="text-3xl leading-tight font-extrabold tracking-tight text-white sm:text-4xl">
                {language === 'ta' ? 'உங்களுக்கு ஏற்ற வேலைகளைத் தேடுங்கள்' : 'Find your next local job'}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-white/85 sm:text-base">
                {language === 'ta'
                  ? 'தமிழ்நாட்டின் 38 மாவட்டங்களிலும் நேரடி HR அழைப்பு மற்றும் வாட்ஸ்அப் தொடர்பு.'
                  : 'Local jobs across all 38 Tamil Nadu districts — direct HR call & WhatsApp, zero resume needed.'}
              </p>
            </div>

            <div className="shrink-0 rounded-3xl border border-white/20 bg-white/12 p-3 shadow-[0_12px_32px_rgba(15,23,42,0.18)] backdrop-blur-md sm:p-4">
              <img
                src="/hero-tn.svg"
                alt="Tamil Nadu local job opportunities"
                className="h-36 w-auto select-none sm:h-44 md:h-48"
                loading="eager"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Overlapping foreground sheet */}
      <div className="relative z-10 mx-auto -mt-7 max-w-7xl rounded-t-[28px] bg-slate-50 px-4 pt-5 pb-6 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] sm:-mt-8 sm:px-6 sm:pt-7 lg:px-8 dark:bg-slate-950">
        {/* 2. Sticky Unified Search + Filter + Sort Box */}
        <div className="sticky top-[62px] z-20 mb-5 sm:mb-6">
        <div
          className="relative rounded-2xl border border-slate-200/90 bg-white/95 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.12)] backdrop-blur-md transition-shadow focus-within:border-primary-400 focus-within:ring-4 focus-within:ring-primary-500/10 dark:border-slate-700/90 dark:bg-slate-900/95 dark:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] dark:focus-within:border-primary-500"
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
        >
          {/* Top row: Flush Search Input */}
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-4 h-4 w-4 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setShowSuggestions(true);
              }}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchPlaceholder')}
              className="h-12 w-full rounded-t-2xl bg-transparent pr-11 pl-11 text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-slate-500"
            />
            {loading && !!searchInput ? (
              <Loader2 className="absolute right-3.5 h-4 w-4 animate-spin text-primary-500" />
            ) : (
              searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="absolute right-3 flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )
            )}
          </div>

          {/* Autocomplete Dropdown */}
          {showSuggestions && searchInput.trim().length > 0 && (() => {
            const suggestions = getKeywordSuggestions(searchInput);
            if (suggestions.length === 0) return null;
            return (
              <div className="absolute right-0 left-0 top-12 z-30 mt-1 overflow-hidden rounded-2xl border border-slate-200/90 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-slate-800">
                {suggestions.map((item) => (
                  <button
                    key={`${item.type}-${item.label}`}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setShowSuggestions(false);
                      if (item.type === 'district') {
                        setSearchInput('');
                        handleFilterChange('district', [item.label]);
                      } else {
                        setSearchInput(item.label);
                        handleFilterChange('search', item.label);
                      }
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/70"
                  >
                    {item.type === 'district' ? (
                      <MapPin className="h-4 w-4 shrink-0 text-primary-600 dark:text-primary-400" />
                    ) : (
                      <Briefcase className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    )}
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            );
          })()}

          {/* Bottom row: Filters & Sort in the same box */}
          <div className="grid grid-cols-2 divide-x divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 1024) {
                  setMobileFiltersOpen(true);
                } else {
                  document.getElementById('job-filters-aside')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
              }}
              className="flex h-11 items-center justify-center gap-2 rounded-bl-2xl px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50/90 active:bg-slate-100 sm:text-sm dark:text-slate-200 dark:hover:bg-slate-800/70"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
              <span>{t('filters')}</span>
              {activeFilterChips.length > 0 && (
                <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-slate-900 px-1 text-[10px] font-bold text-white dark:bg-white dark:text-slate-900">
                  {activeFilterChips.length}
                </span>
              )}
            </button>

            <div className="relative flex h-11 items-center rounded-br-2xl hover:bg-slate-50/90 dark:hover:bg-slate-800/70">
              <ArrowUpDown className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
              <select
                value={filters.sort || 'newest'}
                onChange={(e) => handleFilterChange('sort', e.target.value)}
                aria-label="Sort jobs"
                className="h-full w-full cursor-pointer appearance-none rounded-br-2xl bg-transparent pr-8 pl-9 text-xs font-semibold text-slate-700 focus:outline-none sm:text-sm dark:text-slate-200"
              >
                {SORT_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Content area */}
      <div className="flex lg:gap-8">
        {/* Filter sidebar + mobile drawer (single instance; 0 width on mobile) */}
        <div id="job-filters-aside" className="w-0 shrink-0 lg:w-auto">
          <JobFilters
            filters={sidebarFilters}
            onFilterChange={handleSidebarFilterChange}
            onClearAll={handleClearAll}
            stats={stats}
            isOpen={mobileFiltersOpen}
            onClose={() => setMobileFiltersOpen(false)}
          />
        </div>

        {/* Right content */}
        <div className="min-w-0 flex-1">
          <p className="mb-3 text-xs font-medium text-slate-500 tabular-nums sm:text-sm dark:text-slate-400">
            {loading
              ? 'Loading jobs...'
              : `Showing ${pluralize(jobs.length, 'job')} of ${pagination.total}`}
          </p>

          {/* Active filter chips */}
          {activeFilterChips.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {activeFilterChips.map(({ key, value, label }) => (
                <span
                  key={`${key}-${value}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {label}
                  <button
                    type="button"
                    onClick={() => handleRemoveFilter(key, value)}
                    className="rounded p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700"
                    aria-label={`Remove filter ${label}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={handleClearAll}
                className="text-xs font-semibold text-primary-600 transition-colors hover:text-primary-700 dark:text-primary-400"
              >
                {t('clearAll')}
              </button>
            </div>
          )}

          {/* Job cards */}
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
              <SkeletonCard count={6} />
            </div>
          ) : jobs.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No jobs match your criteria"
              description="Try adjusting your filters or search terms to find what you're looking for."
              actionLabel="Clear Filters"
              onAction={handleClearAll}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
                {jobs.map((job) => (
                  <JobCard
                    key={job._id}
                    job={job}
                    variant="grid"
                    isSaved={savedJobIds.has(job._id)}
                    onToggleSave={handleToggleSave}
                    showSaveButton={showSaveButton}
                  />
                ))}
              </div>

              {/* Pagination */}
              <div className="mt-8">
                <Pagination
                  currentPage={currentPage}
                  totalPages={pagination.totalPages}
                  onPageChange={handlePageChange}
                  totalItems={pagination.total}
                  itemsPerPage={ITEMS_PER_PAGE}
                />
              </div>
            </>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};

export default JobListPage;
