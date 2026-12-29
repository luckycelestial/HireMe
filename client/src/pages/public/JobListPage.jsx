import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, Navigate } from 'react-router-dom';
import {
  SlidersHorizontal,
  X,
  Search,
  MapPin,
  Briefcase,
  ArrowUpDown,
  ChevronDown,
  Loader2,
  AlertCircle,
  RotateCcw,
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
import {
  SORT_OPTIONS,
  TN_JOB_CATEGORIES,
  TN_QUALIFICATIONS,
  JOB_TYPES,
  EXPERIENCE_LEVELS,
} from '../../utils/constants';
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

const TEXT_FILTER_KEYS = [
  'search',
  'location',
  'salaryMin',
  'salaryMax',
  'postedWithin',
  'sort',
  'fresher',
  'walkIn',
  'urgent',
  'noCv',
  'verified',
  'gender',
];

const parseFiltersFromURL = (searchParams) => {
  const filters = {};
  for (const key of ARRAY_FILTER_KEYS) {
    const raw =
      searchParams.get(key) || (key === 'skills' ? searchParams.get('skill') : null);
    if (raw) filters[key] = raw.split(',').filter(Boolean);
  }
  for (const key of TEXT_FILTER_KEYS) {
    const raw = searchParams.get(key);
    if (raw) filters[key] = raw;
  }
  return filters;
};

const filtersToSearchParams = (filters) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (!value || (Array.isArray(value) && value.length === 0)) continue;
    params.set(key, Array.isArray(value) ? value.join(',') : value);
  }
  return params;
};

const formatChipLabel = (key, val, isTa = false) => {
  if (key === 'category') {
    return TN_JOB_CATEGORIES.find((c) => c.value === val)?.label || val;
  }
  if (key === 'qualification') {
    return TN_QUALIFICATIONS.find((q) => q.value === val)?.label || val;
  }
  if (key === 'type') {
    const item = JOB_TYPES.find((t) => t.value === val);
    return (isTa ? item?.labelTa : item?.label) || val;
  }
  if (key === 'experience') {
    const item = EXPERIENCE_LEVELS.find((e) => e.value === val);
    return (isTa ? item?.labelTa : item?.label) || val;
  }
  return val;
};

const QUICK_CHIPS = [
  { key: 'urgent', value: 'true', labelEn: 'Urgent Hiring', labelTa: 'அவசர தேவை' },
  { key: 'fresher', value: 'true', labelEn: 'Fresher Friendly', labelTa: 'அனுபவமற்றோர்' },
  { key: 'verified', value: 'true', labelEn: 'Verified Employers', labelTa: 'சரிபார்க்கப்பட்டவை' },
  { key: 'walkIn', value: 'true', labelEn: 'Walk-in', labelTa: 'நேர்முகத் தேர்வு' },
  { key: 'gender', value: 'female', labelEn: 'Women / Sales', labelTa: 'பெண்கள்' },
];

const JobListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated, isCandidate } = useAuth();
  const { language } = usePreferences();
  const t = useT(language);
  const isTa = language === 'ta';

  const filters = useMemo(() => parseFiltersFromURL(searchParams), [searchParams]);

  const [searchInput, setSearchInput] = useState(filters.search || '');
  const [locationInput, setLocationInput] = useState(filters.location || '');

  // Keep local inputs synchronized with back/forward URL navigation
  useEffect(() => {
    setSearchInput(filters.search || '');
  }, [filters.search]);

  useEffect(() => {
    setLocationInput(filters.location || '');
  }, [filters.location]);

  const debouncedSearch = useDebounce(searchInput, 450);
  const debouncedLocation = useDebounce(locationInput, 450);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCounter, setRetryCounter] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [stats, setStats] = useState({});
  const [savedJobIds, setSavedJobIds] = useState(new Set());

  const handleFilterChange = useCallback(
    (key, value) => {
      const updated = { ...filters, [key]: value };
      if (key !== 'page') delete updated.page;

      for (const k of Object.keys(updated)) {
        if (!updated[k] || (Array.isArray(updated[k]) && updated[k].length === 0)) {
          delete updated[k];
        }
      }

      setSearchParams(filtersToSearchParams(updated), { replace: true });
    },
    [filters, setSearchParams],
  );

  const handleApplyBatch = useCallback(
    (nextFilters) => {
      const cleaned = {
        ...nextFilters,
        search: filters.search,
        location: filters.location,
        sort: filters.sort,
      };
      for (const k of Object.keys(cleaned)) {
        if (!cleaned[k] || (Array.isArray(cleaned[k]) && cleaned[k].length === 0)) {
          delete cleaned[k];
        }
      }
      setSearchParams(filtersToSearchParams(cleaned), { replace: true });
    },
    [filters.search, filters.location, filters.sort, setSearchParams],
  );

  // Sync debounced text inputs → URL
  useEffect(() => {
    const resolved = resolveLocationAlias(debouncedSearch);
    const currentSearch = filters.search || '';
    if (resolved !== currentSearch) {
      handleFilterChange('search', resolved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    const resolved = resolveLocationAlias(debouncedLocation);
    const currentLocation = filters.location || '';
    if (resolved !== currentLocation) {
      handleFilterChange('location', resolved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedLocation]);

  // Fetch jobs when URL params change
  useEffect(() => {
    let active = true;

    const fetchJobs = async () => {
      setLoading(true);
      setError(null);
      try {
        const page = parseInt(searchParams.get('page'), 10) || 1;
        const params = { ...filters, page, limit: ITEMS_PER_PAGE };

        // Include candidate district context when sorting by nearest
        if (params.sort === 'nearest' && user?.district && !params.originDistrict) {
          params.originDistrict = user.district;
        }

        for (const key of ARRAY_FILTER_KEYS) {
          if (params[key] && Array.isArray(params[key])) {
            params[key] = params[key].join(',');
          }
        }

        const response = await getAllJobs(params);
        if (!active) return;

        setJobs(response.data || response.jobs || []);
        setPagination({
          page: response.pagination?.page || page,
          totalPages: response.pagination?.totalPages || 1,
          total: response.pagination?.total || 0,
        });
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'Failed to load jobs. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchJobs();
    return () => {
      active = false;
    };
  }, [searchParams, filters, user?.district, retryCounter]);

  useEffect(() => {
    getJobStats()
      .then((data) => setStats(data?.data || data?.stats || data || {}))
      .catch(() => {});
  }, []);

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
                  .map(([id]) => id),
        );
        setSavedJobIds(savedIds);
      } catch {
        // Non-critical
      }
    };
    checkSaved();
  }, [jobs, isAuthenticated, isCandidate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    const updated = { ...filters };
    delete updated.page;

    const resolvedSearch = resolveLocationAlias(searchInput.trim());
    const resolvedLoc = resolveLocationAlias(locationInput.trim());

    if (resolvedSearch) updated.search = resolvedSearch;
    else delete updated.search;

    if (resolvedLoc) updated.location = resolvedLoc;
    else delete updated.location;

    setSearchParams(filtersToSearchParams(updated), { replace: true });
  };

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
        toast.success(wasSaved ? 'Removed from saved jobs' : 'Saved to your list', {
          id: `save-${jobId}`,
        });
      } catch {
        toast.error('Failed to update saved job');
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

  const activeFilterChips = useMemo(() => {
    const chips = [];
    for (const key of ARRAY_FILTER_KEYS) {
      if (filters[key]?.length) {
        filters[key].forEach((val) =>
          chips.push({ key, value: val, label: formatChipLabel(key, val, isTa) }),
        );
      }
    }
    if (filters.search) chips.push({ key: 'search', value: filters.search, label: `"${filters.search}"` });
    if (filters.location) chips.push({ key: 'location', value: filters.location, label: `${isTa ? 'இடம்' : 'Location'}: ${filters.location}` });
    if (filters.salaryMin) chips.push({ key: 'salaryMin', value: filters.salaryMin, label: `${isTa ? 'குறைந்தபட்சம்' : 'Min'} ₹${filters.salaryMin}` });
    if (filters.salaryMax) chips.push({ key: 'salaryMax', value: filters.salaryMax, label: `${isTa ? 'அதிகபட்சம்' : 'Max'} ₹${filters.salaryMax}` });
    if (filters.verified === 'true') chips.push({ key: 'verified', value: 'true', label: isTa ? 'சரிபார்க்கப்பட்டவை' : 'Verified Employers' });
    if (filters.fresher === 'true') chips.push({ key: 'fresher', value: 'true', label: isTa ? 'அனுபவமற்றோர்' : 'Fresher Friendly' });
    if (filters.walkIn === 'true') chips.push({ key: 'walkIn', value: 'true', label: isTa ? 'நேர்முகத் தேர்வு' : 'Walk-in Interview' });
    if (filters.urgent === 'true') chips.push({ key: 'urgent', value: 'true', label: isTa ? 'அவசர தேவை' : 'Urgent Hiring' });
    if (filters.noCv === 'true') chips.push({ key: 'noCv', value: 'true', label: isTa ? 'ரெஸ்யூம் தேவையில்லை' : 'No CV Required' });
    if (filters.gender === 'female') chips.push({ key: 'gender', value: 'female', label: isTa ? 'பெண்கள் மட்டும்' : 'Women Only' });
    if (filters.gender === 'male') chips.push({ key: 'gender', value: 'male', label: isTa ? 'ஆண்கள் மட்டும்' : 'Men Only' });
    if (filters.postedWithin) chips.push({ key: 'postedWithin', value: filters.postedWithin, label: `${filters.postedWithin}` });
    return chips;
  }, [filters, isTa]);

  const currentPage = parseInt(searchParams.get('page'), 10) || 1;
  const showSaveButton = isAuthenticated && isCandidate;

  if (isAuthenticated && user?.role === 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50/70">
      {/* 1. Clean Search & Discovery Header */}
      <section className="border-b border-stone-200/80 bg-[#FAF8F4] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold tracking-[0.12em] text-primary-700 uppercase">
                {isTa ? 'தமிழ்நாடு வேலைவாய்ப்பு தேடல்' : 'Tamil Nadu Job Search'}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                {isAuthenticated && user?.firstName
                  ? isTa
                    ? `வரவேற்கிறோம் ${user.firstName} — உங்கள் அடுத்த வேலை`
                    : `Find your next role, ${user.firstName}`
                  : isTa
                    ? 'உங்களுக்கு ஏற்ற வேலைகளைத் தேடுங்கள்'
                    : 'Find verified local jobs near you'}
              </h1>
            </div>

            {typeof stats?.totalJobs === 'number' && (
              <p className="text-xs font-semibold tabular-nums text-slate-500 sm:text-sm">
                {isTa
                  ? `${stats.totalJobs} நேரடி வேலை வாய்ப்புகள்`
                  : `${stats.totalJobs} active roles available`}
              </p>
            )}
          </div>

          {/* Unified Dual Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative mt-5 rounded-2xl border border-stone-300/90 bg-white p-2 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)]"
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 160)}
          >
            <div className="grid gap-2 md:grid-cols-12 md:items-center md:gap-0">
              <div className="relative flex min-h-11 items-center md:col-span-5 md:border-r md:border-stone-200 md:pr-2">
                <Search className="ml-3 h-4.5 w-4.5 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder={
                    isTa
                      ? 'வேலை, திறன், நிறுவனம் (sales, driver)'
                      : 'Job title, skill, or company name...'
                  }
                  aria-label="Job title, skill, or company name"
                  className="w-full bg-transparent px-3 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      handleFilterChange('search', '');
                    }}
                    aria-label="Clear search query"
                    className="mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="relative flex min-h-11 items-center md:col-span-5 md:px-1">
                <MapPin className="ml-3 h-4.5 w-4.5 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                  placeholder={
                    isTa
                      ? 'மாவட்டம் / ஊர் (சென்னை, கோவை)'
                      : 'City or district (Chennai, Coimbatore, cbe)'
                  }
                  aria-label="City or district"
                  className="w-full bg-transparent px-3 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                {locationInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setLocationInput('');
                      handleFilterChange('location', '');
                    }}
                    aria-label="Clear location"
                    className="mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="md:col-span-2 md:pl-2">
                <button
                  type="submit"
                  className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary-700 px-4 text-sm font-bold text-white transition-colors hover:bg-primary-800"
                >
                  {loading && (searchInput || locationInput) ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span>{t('searchJobs')}</span>
                  )}
                </button>
              </div>
            </div>

            {/* Keyword / District Autocomplete Suggestions */}
            {showSuggestions &&
              searchInput.trim().length > 0 &&
              (() => {
                const suggestions = getKeywordSuggestions(searchInput);
                if (suggestions.length === 0) return null;
                return (
                  <div className="absolute top-full right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-xl">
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
                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {item.type === 'district' ? (
                          <MapPin className="h-4 w-4 shrink-0 text-primary-600" />
                        ) : (
                          <Briefcase className="h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </button>
                    ))}
                  </div>
                );
              })()}
          </form>

          {/* Compact Quick Filters Row */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {QUICK_CHIPS.map((chip) => {
              const active = filters[chip.key] === chip.value;
              return (
                <button
                  key={`${chip.key}-${chip.value}`}
                  type="button"
                  onClick={() =>
                    handleFilterChange(chip.key, active ? '' : chip.value)
                  }
                  className={`min-h-9 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-primary-600 bg-primary-700 text-white'
                      : 'border-stone-200 bg-white text-slate-700 hover:border-stone-300 hover:bg-stone-50'
                  }`}
                >
                  {isTa ? chip.labelTa : chip.labelEn}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Discovery Content */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="flex lg:gap-7">
          {/* Desktop Sidebar & Mobile Sheet Drawer */}
          <JobFilters
            filters={filters}
            onFilterChange={handleFilterChange}
            onApplyBatch={handleApplyBatch}
            onClearAll={handleClearAll}
            stats={stats}
            isOpen={mobileFiltersOpen}
            onClose={() => setMobileFiltersOpen(false)}
          />

          {/* Main Results Area */}
          <div className="min-w-0 flex-1">
            {/* Toolbar: Result count + Mobile Filters trigger + Sort select */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5">
              <p className="text-xs font-semibold tabular-nums text-slate-600 sm:text-sm">
                {loading
                  ? isTa
                    ? 'வேலைகள் ஏற்றப்படுகின்றன...'
                    : 'Loading openings...'
                  : isTa
                    ? `${pagination.total} வேலைகளில் ${jobs.length} காட்டப்படுகின்றன`
                    : `Showing ${pluralize(jobs.length, 'job')} of ${pagination.total}`}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 hover:bg-slate-100 lg:hidden"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>{t('filters')}</span>
                  {activeFilterChips.length > 0 && (
                    <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary-600 px-1 text-[10px] font-bold text-white">
                      {activeFilterChips.length}
                    </span>
                  )}
                </button>

                <div className="relative flex min-h-9 items-center rounded-lg border border-slate-200 bg-slate-50">
                  <ArrowUpDown className="pointer-events-none ml-2.5 h-3.5 w-3.5 text-slate-500" />
                  <select
                    value={filters.sort || 'newest'}
                    onChange={(e) => handleFilterChange('sort', e.target.value)}
                    aria-label="Sort jobs"
                    className="cursor-pointer appearance-none bg-transparent py-1.5 pr-8 pl-2 text-xs font-bold text-slate-800 focus:outline-none sm:text-sm"
                  >
                    {SORT_OPTIONS.map(({ value, label, labelTa }) => (
                      <option key={value} value={value}>
                        {isTa ? labelTa || label : label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-500" />
                </div>
              </div>
            </div>

            {/* Active Removable Filter Chips */}
            {activeFilterChips.length > 0 && (
              <div className="mb-5 flex flex-wrap items-center gap-2">
                {activeFilterChips.map(({ key, value, label }) => (
                  <span
                    key={`${key}-${value}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    <span>{label}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFilter(key, value)}
                      aria-label={`Remove filter ${label}`}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-xs font-bold text-primary-600 hover:text-primary-700"
                >
                  {t('clearAll')}
                </button>
              </div>
            )}

            {/* Loading / Error / Empty / Job Cards */}
            {loading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                <SkeletonCard count={6} />
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
                <AlertCircle className="mx-auto h-9 w-9 text-rose-500" />
                <h2 className="mt-3 text-base font-bold text-slate-900">
                  Unable to load job listings
                </h2>
                <p className="mt-1 text-sm text-slate-500">{error}</p>
                <button
                  type="button"
                  onClick={() => setRetryCounter((c) => c + 1)}
                  className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-sm font-bold text-white hover:bg-primary-700"
                >
                  <RotateCcw className="h-4 w-4" />
                  Try Again
                </button>
              </div>
            ) : jobs.length === 0 ? (
              <EmptyState
                icon={Search}
                title={isTa ? 'பொருந்தும் வேலைகள் இல்லை' : 'No jobs match your filters'}
                description={
                  isTa
                    ? 'மாவட்டம், சம்பளம் அல்லது தேடல் சொற்களை மாற்றி மீண்டும் முயற்சிக்கவும்.'
                    : 'Try adjusting your search keywords, district, or active filters to see more roles.'
                }
                actionLabel={isTa ? 'அனைத்தையும் அழி' : 'Clear Filters'}
                onAction={handleClearAll}
              />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {jobs.map((job) => (
                    <JobCard
                      key={job._id}
                      job={job}
                      isSaved={savedJobIds.has(job._id)}
                      onToggleSave={handleToggleSave}
                      showSaveButton={showSaveButton}
                    />
                  ))}
                </div>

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
