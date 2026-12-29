import { useState, useEffect } from 'react';
import { ChevronDown, X, SlidersHorizontal, ShieldCheck } from 'lucide-react';
import ModalPortal from '../common/ModalPortal';
import * as metaService from '../../api/metaService';
import { usePreferences } from '../../hooks/usePreferences';
import {
  JOB_TYPES,
  EXPERIENCE_LEVELS,
  POSTED_WITHIN_OPTIONS,
  TN_JOB_CATEGORIES,
  TN_QUALIFICATIONS,
} from '../../utils/constants';

const GENDER_OPTIONS = [
  { value: '', label: 'All Candidates', labelTa: 'அனைவரும்' },
  { value: 'female', label: 'Women / Female Specified', labelTa: 'பெண்கள்' },
  { value: 'male', label: 'Men / Male Specified', labelTa: 'ஆண்கள்' },
];

const FilterSection = ({ title, count, defaultOpen = false, children }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-slate-100 py-3.5 last:border-b-0">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between text-left text-sm font-semibold text-slate-800 transition-colors hover:text-slate-950"
      >
        <span className="flex items-center gap-2">
          {title}
          {count > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-100 px-1.5 text-[11px] font-bold text-primary-700">
              {count}
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>
      {isOpen && <div className="mt-3 space-y-2">{children}</div>}
    </div>
  );
};

const CheckboxList = ({ options, selected = [], onChange, stats = {} }) => (
  <div className="space-y-2">
    {options.map(({ value, label }) => (
      <label
        key={value}
        className="flex min-h-8 cursor-pointer items-center gap-2.5 text-sm text-slate-600 transition-colors hover:text-slate-950"
      >
        <input
          type="checkbox"
          checked={selected.includes(value)}
          onChange={() => {
            const next = selected.includes(value)
              ? selected.filter((v) => v !== value)
              : [...selected, value];
            onChange(next);
          }}
          className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
        />
        <span className="flex-1 truncate">{label}</span>
        {stats[value] !== undefined && (
          <span className="text-xs tabular-nums text-slate-400">{stats[value]}</span>
        )}
      </label>
    ))}
  </div>
);

const FilterBody = ({
  filters,
  onUpdateField,
  onClearAll,
  districts,
  stats,
  isTa,
  showDesktopHeader,
  activeCount,
}) => (
  <div>
    {showDesktopHeader && (
      <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
        <h2 className="flex items-center gap-2 text-sm font-bold tracking-wide text-slate-950 uppercase">
          <SlidersHorizontal className="h-4 w-4 text-primary-600" />
          <span>{isTa ? 'வடிகட்டிகள்' : 'Filters'}</span>
          {activeCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-950 px-1.5 text-[11px] font-bold text-white">
              {activeCount}
            </span>
          )}
        </h2>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-bold text-primary-600 transition-colors hover:text-primary-700"
          >
            {isTa ? 'அனைத்தையும் அழி' : 'Reset'}
          </button>
        )}
      </div>
    )}

    {/* Quick Toggles: Verified Employers & Fresher Friendly */}
    <div className="space-y-2.5 border-b border-slate-100 py-4">
      <label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800">
        <input
          type="checkbox"
          checked={filters.verified === 'true'}
          onChange={(e) => onUpdateField('verified', e.target.checked ? 'true' : '')}
          className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
        />
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
        <span>{isTa ? 'சரிபார்க்கப்பட்ட நிறுவனங்கள் மட்டும்' : 'Verified Employers Only'}</span>
      </label>

      <label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800">
        <input
          type="checkbox"
          checked={filters.fresher === 'true'}
          onChange={(e) => onUpdateField('fresher', e.target.checked ? 'true' : '')}
          className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
        />
        <span>{isTa ? 'அனுபவமற்றோர் (Fresher Friendly)' : 'Fresher Friendly Jobs'}</span>
      </label>
    </div>

    {/* Tamil Nadu District */}
    {districts.length > 0 && (
      <FilterSection
        title={isTa ? 'தமிழ்நாடு மாவட்டம்' : 'Tamil Nadu District'}
        count={filters.district?.length || 0}
        defaultOpen
      >
        <div className="max-h-48 overflow-y-auto pr-1">
          <CheckboxList
            options={districts}
            selected={filters.district || []}
            onChange={(val) => onUpdateField('district', val)}
          />
        </div>
      </FilterSection>
    )}

    {/* Job Category */}
    <FilterSection
      title={isTa ? 'வேலை பிரிவு' : 'Category'}
      count={filters.category?.length || 0}
      defaultOpen
    >
      <div className="max-h-48 overflow-y-auto pr-1">
        <CheckboxList
          options={TN_JOB_CATEGORIES}
          selected={filters.category || []}
          onChange={(val) => onUpdateField('category', val)}
          stats={stats.byCategory || {}}
        />
      </div>
    </FilterSection>

    {/* Qualification */}
    <FilterSection
      title={isTa ? 'கல்வித் தகுதி' : 'Qualification'}
      count={filters.qualification?.length || 0}
    >
      <CheckboxList
        options={TN_QUALIFICATIONS}
        selected={filters.qualification || []}
        onChange={(val) => onUpdateField('qualification', val)}
      />
    </FilterSection>

    {/* Job Type */}
    <FilterSection
      title={isTa ? 'வேலை வகை' : 'Job Type'}
      count={filters.type?.length || 0}
    >
      <CheckboxList
        options={JOB_TYPES}
        selected={filters.type || []}
        onChange={(val) => onUpdateField('type', val)}
        stats={stats.byType || stats.types || {}}
      />
    </FilterSection>

    {/* Experience Level */}
    <FilterSection
      title={isTa ? 'அனுபவம்' : 'Experience'}
      count={filters.experience?.length || 0}
    >
      <CheckboxList
        options={EXPERIENCE_LEVELS}
        selected={filters.experience || []}
        onChange={(val) => onUpdateField('experience', val)}
      />
    </FilterSection>

    {/* Salary Range */}
    <FilterSection
      title={isTa ? 'மாத சம்பளம் (₹)' : 'Salary Range (₹)'}
      count={(filters.salaryMin ? 1 : 0) + (filters.salaryMax ? 1 : 0)}
    >
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs text-slate-400">
            ₹
          </span>
          <input
            type="number"
            min="0"
            value={filters.salaryMin || ''}
            onChange={(e) => onUpdateField('salaryMin', e.target.value)}
            placeholder={isTa ? 'குறைந்தபட்சம்' : 'Min'}
            aria-label="Minimum salary"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-2 pl-7 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:bg-white focus:outline-none"
          />
        </div>
        <span className="text-slate-400">–</span>
        <div className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs text-slate-400">
            ₹
          </span>
          <input
            type="number"
            min="0"
            value={filters.salaryMax || ''}
            onChange={(e) => onUpdateField('salaryMax', e.target.value)}
            placeholder={isTa ? 'அதிகபட்சம்' : 'Max'}
            aria-label="Maximum salary"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-2 pl-7 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>
    </FilterSection>

    {/* Gender Eligibility */}
    <FilterSection
      title={isTa ? 'பாலின தகுதி' : 'Gender Eligibility'}
      count={filters.gender ? 1 : 0}
    >
      <div className="space-y-2">
        {GENDER_OPTIONS.map((opt) => (
          <label
            key={opt.value || 'all'}
            className="flex min-h-8 cursor-pointer items-center gap-2.5 text-sm text-slate-600 transition-colors hover:text-slate-950"
          >
            <input
              type="radio"
              checked={(filters.gender || '') === opt.value}
              onChange={() => onUpdateField('gender', opt.value)}
              className="h-4 w-4 border-slate-300 text-primary-600 focus:ring-primary-500"
            />
            <span>{isTa ? opt.labelTa : opt.label}</span>
          </label>
        ))}
      </div>
    </FilterSection>

    {/* Posted Within */}
    <FilterSection
      title={isTa ? 'பதிவிடப்பட்ட நேரம்' : 'Posted Within'}
      count={filters.postedWithin ? 1 : 0}
    >
      <div className="space-y-2">
        <label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-sm text-slate-600">
          <input
            type="radio"
            checked={!filters.postedWithin}
            onChange={() => onUpdateField('postedWithin', '')}
            className="h-4 w-4 border-slate-300 text-primary-600 focus:ring-primary-500"
          />
          <span>{isTa ? 'எப்போது வேண்டுமானாலும்' : 'Any time'}</span>
        </label>
        {POSTED_WITHIN_OPTIONS.map(({ value, label }) => (
          <label
            key={value}
            className="flex min-h-8 cursor-pointer items-center gap-2.5 text-sm text-slate-600"
          >
            <input
              type="radio"
              checked={filters.postedWithin === value}
              onChange={() => onUpdateField('postedWithin', value)}
              className="h-4 w-4 border-slate-300 text-primary-600 focus:ring-primary-500"
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </FilterSection>
  </div>
);

const countFilters = (f) =>
  [
    f.type?.length,
    f.experience?.length,
    f.district?.length,
    f.category?.length,
    f.qualification?.length,
    f.fresher === 'true' ? 1 : 0,
    f.verified === 'true' ? 1 : 0,
    f.gender ? 1 : 0,
    f.salaryMin ? 1 : 0,
    f.salaryMax ? 1 : 0,
    f.postedWithin ? 1 : 0,
  ].reduce((sum, val) => sum + (val || 0), 0);

const JobFilters = ({
  filters,
  onFilterChange,
  onApplyBatch,
  onClearAll,
  stats = {},
  isOpen,
  onClose,
}) => {
  const { language } = usePreferences();
  const isTa = language === 'ta';
  const [districts, setDistricts] = useState([]);
  const [draftFilters, setDraftFilters] = useState(filters);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setDraftFilters(filters);
    }
  }

  useEffect(() => {
    metaService
      .getLocations()
      .then((res) => {
        const list = res?.data?.districts || res?.districts || [];
        setDistricts(list.map((d) => ({ value: d.name, label: d.name })));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const activeCount = countFilters(filters);
  const draftCount = countFilters(draftFilters);

  const handleMobileApply = () => {
    if (onApplyBatch) {
      onApplyBatch(draftFilters);
    }
    onClose?.();
  };

  const handleMobileReset = () => {
    setDraftFilters({});
    onClearAll?.();
    onClose?.();
  };

  return (
    <>
      {/* Mobile Bottom-Sheet Drawer with Apply & Reset Actions */}
      <ModalPortal>
        {isOpen && (
          <div
            className="animate-backdrop-in fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs lg:hidden"
            onClick={onClose}
          />
        )}

        <div
          role="dialog"
          aria-modal="true"
          aria-label="Job filters"
          className={`fixed inset-x-0 bottom-0 z-50 flex max-h-[86vh] flex-col rounded-t-3xl border-t border-slate-200 bg-white shadow-2xl transition-transform duration-300 lg:hidden ${
            isOpen ? 'translate-y-0' : 'pointer-events-none translate-y-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4.5 w-4.5 text-primary-600" />
              <h2 className="text-base font-bold text-slate-950">
                {isTa ? 'வடிகட்டிகள்' : 'Filters'}
              </h2>
              {draftCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-600 px-1.5 text-xs font-bold text-white">
                  {draftCount}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close filters"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-2">
            <FilterBody
              filters={draftFilters}
              onUpdateField={(key, val) =>
                setDraftFilters((prev) => ({ ...prev, [key]: val }))
              }
              onClearAll={handleMobileReset}
              districts={districts}
              stats={stats}
              isTa={isTa}
              showDesktopHeader={false}
              activeCount={draftCount}
            />
          </div>

          <div className="flex items-center gap-3 border-t border-slate-100 bg-white px-5 py-4">
            <button
              type="button"
              onClick={handleMobileReset}
              className="min-h-12 flex-1 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50"
            >
              {isTa ? 'அனைத்தையும் அழி' : 'Reset'}
            </button>
            <button
              type="button"
              onClick={handleMobileApply}
              className="min-h-12 flex-1 rounded-xl bg-primary-700 px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary-800"
            >
              {isTa ? 'பயன்படுத்து' : 'Apply Filters'}
            </button>
          </div>
        </div>
      </ModalPortal>

      {/* Desktop Filter Sidebar */}
      <aside className="sticky top-20 hidden h-fit w-72 shrink-0 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:block">
        <FilterBody
          filters={filters}
          onUpdateField={onFilterChange}
          onClearAll={onClearAll}
          districts={districts}
          stats={stats}
          isTa={isTa}
          showDesktopHeader
          activeCount={activeCount}
        />
      </aside>
    </>
  );
};

export default JobFilters;
