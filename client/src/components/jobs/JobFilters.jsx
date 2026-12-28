import { useState, useEffect } from 'react';
import { ChevronDown, X, SlidersHorizontal } from 'lucide-react';
import TagInput from '../common/TagInput';
import ModalPortal from '../common/ModalPortal';
import * as metaService from '../../api/metaService';
import {
  JOB_TYPES,
  EXPERIENCE_LEVELS,
  POSTED_WITHIN_OPTIONS,
  TN_JOB_CATEGORIES,
  TN_QUALIFICATIONS,
} from '../../utils/constants';

const FilterAccordion = ({ title, count, defaultOpen = false, children }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-slate-200 py-3 last:border-b-0 dark:border-slate-700">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between text-sm font-medium text-slate-700 transition-colors hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
      >
        <span className="flex items-center gap-2">
          {title}
          {count > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-100 px-1.5 text-xs font-semibold text-primary-700 dark:bg-primary-950 dark:text-primary-300">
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

const CheckboxGroup = ({ options, selected = [], onChange, stats = {} }) => (
  <div className="space-y-2">
    {options.map(({ value, label }) => (
      <label
        key={value}
        className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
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
          className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-slate-600 dark:bg-slate-800"
        />
        <span className="flex-1">{label}</span>
        {stats[value] !== undefined && (
          <span className="text-xs text-slate-400 dark:text-slate-500">
            ({stats[value]})
          </span>
        )}
      </label>
    ))}
  </div>
);

const RadioGroup = ({ options, selected, onChange }) => (
  <div className="space-y-2">
    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
      <input
        type="radio"
        checked={!selected}
        onChange={() => onChange('')}
        className="h-4 w-4 border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-slate-600 dark:bg-slate-800"
      />
      <span>Any time</span>
    </label>
    {options.map(({ value, label }) => (
      <label
        key={value}
        className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
      >
        <input
          type="radio"
          checked={selected === value}
          onChange={() => onChange(value)}
          className="h-4 w-4 border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-slate-600 dark:bg-slate-800"
        />
        <span>{label}</span>
      </label>
    ))}
  </div>
);

const JobFilters = ({ filters, onFilterChange, onClearAll, stats = {}, isOpen, onClose }) => {
  const [districts, setDistricts] = useState([]);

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

  const activeFilterCount = [
    filters.type?.length,
    filters.experience?.length,
    filters.district?.length,
    filters.category?.length,
    filters.qualification?.length,
    filters.fresher === 'true' ? 1 : 0,
    filters.location ? 1 : 0,
    filters.salaryMin ? 1 : 0,
    filters.salaryMax ? 1 : 0,
    filters.skills?.length,
    filters.postedWithin ? 1 : 0,
  ].reduce((sum, val) => sum + (val || 0), 0);

  const renderFilterContent = (showHeader = true) => (
    <div className="space-y-0">
      {/* Header */}
      {showHeader && (
        <div className="flex items-center justify-between pb-3">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-900 px-1.5 text-xs font-semibold text-white dark:bg-white dark:text-slate-900">
                {activeFilterCount}
              </span>
            )}
          </h3>
          {activeFilterCount > 0 && (
            <button
              onClick={onClearAll}
              className="text-xs font-semibold text-primary-600 transition-colors hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300"
            >
              Clear All
            </button>
          )}
        </div>
      )}

      {/* Fresher Friendly */}
      <div className="border-b border-slate-100 py-3 dark:border-slate-800">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={filters.fresher === 'true'}
            onChange={(e) => onFilterChange('fresher', e.target.checked ? 'true' : '')}
            className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-slate-600 dark:bg-slate-700"
          />
          <span>Fresher Friendly Only</span>
        </label>
      </div>

      {/* Tamil Nadu District */}
      {districts.length > 0 && (
        <FilterAccordion
          title="District (Tamil Nadu)"
          count={filters.district?.length || 0}
        >
          <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
            <CheckboxGroup
              options={districts}
              selected={filters.district || []}
              onChange={(val) => onFilterChange('district', val)}
            />
          </div>
        </FilterAccordion>
      )}

      {/* Job Category */}
      <FilterAccordion
        title="Category"
        count={filters.category?.length || 0}
      >
        <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
          <CheckboxGroup
            options={TN_JOB_CATEGORIES}
            selected={filters.category || []}
            onChange={(val) => onFilterChange('category', val)}
            stats={stats.byCategory || {}}
          />
        </div>
      </FilterAccordion>

      {/* Qualification */}
      <FilterAccordion
        title="Qualification"
        count={filters.qualification?.length || 0}
      >
        <CheckboxGroup
          options={TN_QUALIFICATIONS}
          selected={filters.qualification || []}
          onChange={(val) => onFilterChange('qualification', val)}
        />
      </FilterAccordion>

      {/* Job Type */}
      <FilterAccordion
        title="Job Type"
        count={filters.type?.length || 0}
        defaultOpen
      >
        <CheckboxGroup
          options={JOB_TYPES}
          selected={filters.type || []}
          onChange={(val) => onFilterChange('type', val)}
          stats={stats.byType || stats.types || {}}
        />
      </FilterAccordion>

      {/* Experience Level */}
      <FilterAccordion
        title="Experience Level"
        count={filters.experience?.length || 0}
        defaultOpen
      >
        <CheckboxGroup
          options={EXPERIENCE_LEVELS}
          selected={filters.experience || []}
          onChange={(val) => onFilterChange('experience', val)}
        />
      </FilterAccordion>

      {/* Location */}
      <FilterAccordion title="Location" count={filters.location ? 1 : 0}>
        <input
          type="text"
          value={filters.location || ''}
          onChange={(e) => onFilterChange('location', e.target.value)}
          placeholder="Search location..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
        />
      </FilterAccordion>

      {/* Salary Range */}
      <FilterAccordion
        title="Salary Range (₹)"
        count={(filters.salaryMin ? 1 : 0) + (filters.salaryMax ? 1 : 0)}
      >
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-xs text-slate-400">
              ₹
            </span>
            <input
              type="number"
              value={filters.salaryMin || ''}
              onChange={(e) => onFilterChange('salaryMin', e.target.value)}
              placeholder="Min"
              min="0"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-7 pr-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-white dark:focus:bg-slate-900"
            />
          </div>
          <span className="text-sm text-slate-400">—</span>
          <div className="relative flex-1">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-xs text-slate-400">
              ₹
            </span>
            <input
              type="number"
              value={filters.salaryMax || ''}
              onChange={(e) => onFilterChange('salaryMax', e.target.value)}
              placeholder="Max"
              min="0"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-7 pr-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-white dark:focus:bg-slate-900"
            />
          </div>
        </div>
      </FilterAccordion>

      {/* Skills */}
      <FilterAccordion title="Skills" count={filters.skills?.length || 0}>
        <TagInput
          tags={filters.skills || []}
          onChange={(val) => onFilterChange('skills', val)}
          placeholder="Add a skill..."
          maxTags={10}
        />
        {(() => {
          const popularSkills = (stats.topSkills || stats.popularSkills || [])
            .map((item) => (typeof item === 'string' ? item : item?.skill))
            .filter(Boolean);
          if (popularSkills.length === 0) return null;
          return (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {popularSkills
                .filter((s) => !(filters.skills || []).includes(s))
                .slice(0, 8)
                .map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => onFilterChange('skills', [...(filters.skills || []), skill])}
                    className="rounded-lg border border-slate-200/80 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-primary-300 hover:bg-primary-50 hover:text-primary-600 dark:border-slate-700 dark:text-slate-400 dark:hover:border-primary-700 dark:hover:bg-primary-950/30 dark:hover:text-primary-400"
                  >
                    + {skill}
                  </button>
                ))}
            </div>
          );
        })()}
      </FilterAccordion>

      {/* Posted Within */}
      <FilterAccordion title="Posted Within" count={filters.postedWithin ? 1 : 0}>
        <RadioGroup
          options={POSTED_WITHIN_OPTIONS}
          selected={filters.postedWithin || ''}
          onChange={(val) => onFilterChange('postedWithin', val)}
        />
      </FilterAccordion>
    </div>
  );

  // Mobile: slide-in sheet overlay
  if (typeof isOpen !== 'undefined') {
    return (
      <>
        {/* Mobile sheet rendered via portal so `fixed` positioning is always
            viewport-relative — never trapped inside an animated/transformed
            ancestor that would create a containing block. */}
        <ModalPortal>
          {isOpen && (
            <div
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
              onClick={onClose}
            />
          )}

          <div
            className={`fixed inset-y-0 left-0 z-50 w-80 max-w-[85vw] transform overflow-y-auto border-r border-slate-200/80 bg-white p-5 shadow-2xl transition-transform duration-300 lg:hidden dark:border-slate-800 dark:bg-slate-900 ${
              isOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-900 px-1.5 text-xs font-semibold text-white dark:bg-white dark:text-slate-900">
                  {activeFilterCount}
                </span>
              )}
            </h2>
            <div className="flex items-center gap-2">
              {activeFilterCount > 0 && (
                <button
                  onClick={onClearAll}
                  className="text-xs font-semibold text-primary-600 transition-colors hover:text-primary-700 dark:text-primary-400"
                >
                  Clear All
                </button>
              )}
              <button
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
                aria-label="Close filters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          {renderFilterContent(false)}
          <div className="mt-6 flex gap-3">
            <button
              onClick={onClearAll}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Clear All
            </button>
            <button
              onClick={onClose}
              className="flex-1 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
            >
              Apply Filters
            </button>
          </div>
          </div>
        </ModalPortal>

        {/* Desktop: static sidebar (must NOT be portal'd — `sticky` relies on
            its real DOM position to compute scroll context). */}
        <aside className="sticky top-20 hidden h-fit w-[280px] shrink-0 overflow-y-auto rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:block dark:border-slate-800 dark:bg-slate-900">
          {renderFilterContent(true)}
        </aside>
      </>
    );
  }

  // Default: static sidebar only
  return (
    <aside className="sticky top-20 h-fit w-[280px] shrink-0 overflow-y-auto rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900">
      {renderFilterContent(true)}
    </aside>
  );
};

export default JobFilters;
