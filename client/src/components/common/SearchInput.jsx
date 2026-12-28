import { Search, X } from 'lucide-react';
import Spinner from './Spinner';

const SearchInput = ({
  value,
  onChange,
  placeholder = 'Search...',
  onClear,
  isLoading = false,
  className = '',
}) => (
  <div className={`group relative ${className}`}>
    {/* Left icon */}
    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
      {isLoading ? (
        <Spinner size="sm" />
      ) : (
        <Search className="h-4.5 w-4.5 text-slate-400 transition-colors group-focus-within:text-primary-600 dark:group-focus-within:text-primary-400" />
      )}
    </div>

    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="h-12 w-full rounded-2xl border border-slate-200/90 bg-white pr-11 pl-11 text-sm font-medium text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.04)] placeholder:font-normal placeholder:text-slate-400 transition-all focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 focus:outline-none dark:border-slate-700/80 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-primary-400"
    />

    {/* Clear button */}
    {value && (
      <button
        type="button"
        onClick={onClear || (() => onChange(''))}
        className="absolute inset-y-0 right-2 flex items-center px-2 text-slate-400 transition-colors hover:text-slate-700 dark:hover:text-slate-200"
        aria-label="Clear search"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700">
          <X className="h-3.5 w-3.5" />
        </span>
      </button>
    )}
  </div>
);

export default SearchInput;
