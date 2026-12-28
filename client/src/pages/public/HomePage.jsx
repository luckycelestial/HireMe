import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { resolveLocationAlias, getKeywordSuggestions } from '../../utils/locationAliases';
import {
  Search,
  MapPin,
  Briefcase,
  Building2,
  Users,
  FileText,
  CheckCircle,
  PenSquare,
  Handshake,
  ArrowRight,
  Monitor,
  DollarSign,
  HeartPulse,
  GraduationCap,
  Megaphone,
  ShoppingBag,
  Factory,
  MessagesSquare,
  Clapperboard,
  MoreHorizontal,
  ChevronRight,
  Truck,
  Hammer,
  Utensils,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import { useT } from '../../utils/i18n';
import * as jobService from '../../api/jobService';
import { TN_JOB_CATEGORIES } from '../../utils/constants';
import JobCard from '../../components/jobs/JobCard';
import SkeletonCard from '../../components/common/SkeletonCard';

/* ────────────────────────── Category icon mapping ────────────────────────── */
const CATEGORY_ICONS = {
  'it-software': Monitor,
  manufacturing: Factory,
  'retail-sales': ShoppingBag,
  'delivery-logistics': Truck,
  'office-admin': MessagesSquare,
  construction: Hammer,
  healthcare: HeartPulse,
  hospitality: Utensils,
  education: GraduationCap,
  'skilled-trades': Wrench,
  other: MoreHorizontal,
};

const POPULAR_TN_DISTRICTS = [
  'Chennai',
  'Coimbatore',
  'Madurai',
  'Tiruchirappalli',
  'Salem',
  'Tiruppur',
  'Erode',
  'Vellore',
  'Thoothukudi',
  'Hosur / Krishnagiri',
];

/* ──────────────────────── Animated counter hook ──────────────────────── */
const useCountUp = (target, duration = 1500) => {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!target || hasAnimated.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || hasAnimated.current) return;
        hasAnimated.current = true;

        const start = performance.now();
        const animate = (now) => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setCount(Math.floor(eased * target));
          if (progress < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
      },
      { threshold: 0.3 },
    );

    const el = ref.current;
    if (el) observer.observe(el);
    return () => {
      if (el) observer.unobserve(el);
    };
  }, [target, duration]);

  return { count, ref };
};

/* ────────────────────────── Stat counter component ────────────────────────── */
const AnimatedStat = ({ value, label, icon: Icon }) => {
  const { count, ref } = useCountUp(value);
  return (
    <div ref={ref} className="flex flex-col items-center gap-0.5 text-center sm:gap-1">
      <Icon className="mb-0.5 h-4 w-4 text-primary-500 sm:mb-1 sm:h-6 sm:w-6" />
      <span className="text-lg font-bold text-slate-900 sm:text-2xl md:text-3xl dark:text-white">
        {count.toLocaleString()}+
      </span>
      <span className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">{label}</span>
    </div>
  );
};

/* ─────────────────────────── How-it-works data ─────────────────────────── */
const HOW_IT_WORKS = {
  candidates: [
    { icon: Search, title: 'Browse Jobs', description: 'Search through hundreds of opportunities that match your skills and interests.' },
    { icon: FileText, title: 'Easy Apply', description: 'Submit your application in just a few taps — no resume needed.' },
    { icon: CheckCircle, title: 'Get Hired', description: 'Connect with top employers and land your dream job.' },
  ],
  companies: [
    { icon: PenSquare, title: 'Post a Job', description: 'Create detailed job listings to attract the best talent.' },
    { icon: Users, title: 'Review Applicants', description: 'Browse applications and shortlist candidates that fit your needs.' },
    { icon: Handshake, title: 'Hire Talent', description: 'Interview, offer, and onboard the perfect team members.' },
  ],
};

/* ══════════════════════════════════════════════════════════════════════════ */
/*                              HOME PAGE                                   */
/* ══════════════════════════════════════════════════════════════════════════ */
const HomePage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isCompany, isCandidate } = useAuth();
  const { language } = usePreferences();
  const t = useT(language);

  const [keyword, setKeyword] = useState('');
  const [showKeywordMenu, setShowKeywordMenu] = useState(false);
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('candidates');

  /* ─── Data fetching ─── */
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, jobsRes] = await Promise.all([
          jobService.getJobStats().catch(() => null),
          jobService.getAllJobs({ featured: true, limit: 6 }).catch(() => null),
        ]);

        if (statsRes?.data) setStats(statsRes.data);

        const jobs = jobsRes?.data || [];
        if (jobs.length >= 6) {
          setFeaturedJobs(jobs.slice(0, 6));
        } else {
          const latestRes = await jobService.getAllJobs({ limit: 6 }).catch(() => null);
          const latest = latestRes?.data || [];
          const seen = new Set(jobs.map((j) => j._id));
          const merged = [...jobs, ...latest.filter((j) => !seen.has(j._id))].slice(0, 6);
          setFeaturedJobs(merged);
        }
      } catch {
        /* Fallback: empty state */
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  /* ─── Quick search handler ─── */
  const handleSearch = useCallback(
    (e) => {
      e.preventDefault();
      const params = new URLSearchParams();
      const resolvedKeyword = resolveLocationAlias(keyword);
      if (resolvedKeyword) params.set('search', resolvedKeyword);
      navigate(`/jobs?${params.toString()}`);
    },
    [keyword, navigate],
  );

  /* ─── Dashboard redirect helper ─── */
  const getDashboardPath = () => {
    if (isCompany) return '/company/dashboard';
    if (isCandidate) return '/candidate/dashboard';
    return '/admin/dashboard';
  };

  /* ─── Live stat values from /api/jobs/stats ─── */
  const totalJobs = stats?.totalJobs ?? 0;
  const totalCompanies = stats?.totalCompanies ?? 0;
  const totalCandidates = stats?.totalCandidates ?? 0;

  return (
    <div className="min-h-screen">
      {/* ═══════ 1. HERO SECTION ═══════ */}
      <section className="relative overflow-hidden bg-linear-to-br from-primary-50 via-white to-primary-100/40 dark:from-slate-900 dark:via-slate-900 dark:to-primary-950/30">
        {/* Decorative blobs */}
        <div className="pointer-events-none absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-primary-200/30 blur-3xl dark:bg-primary-800/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-32 h-[400px] w-[400px] rounded-full bg-primary-300/20 blur-3xl dark:bg-primary-900/10" />

        <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 py-6 sm:py-12 lg:flex-row lg:gap-12 lg:py-20">
          {/* Left — text */}
          <div className="w-full min-w-0 flex-1 text-center lg:text-left">
            <h1 className="text-[1.75rem] font-bold leading-tight text-slate-900 sm:text-4xl md:text-5xl dark:text-white">
              {t('heroTitlePrefix')}{' '}
              <span className="bg-linear-to-r from-primary-600 to-primary-400 bg-clip-text text-transparent">
                {t('heroTitleAccent')}
              </span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-600 sm:mt-4 sm:text-lg lg:mx-0 dark:text-slate-400">
              {t('heroSubtitle')}
            </p>

            {/* Quick search bar */}
            <form
              onSubmit={handleSearch}
              className="mt-5 flex flex-col gap-2.5 rounded-xl bg-white p-2.5 shadow-lg sm:mt-8 sm:flex-row sm:items-center sm:gap-3 sm:p-3 dark:bg-slate-800"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder={t('searchPlaceholder')}
                  value={keyword}
                  onFocus={() => setShowKeywordMenu(true)}
                  onBlur={() => setTimeout(() => setShowKeywordMenu(false), 150)}
                  onChange={(e) => {
                    setKeyword(e.target.value);
                    setShowKeywordMenu(true);
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition-colors focus:border-primary-400 focus:ring-2 focus:ring-primary-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:ring-primary-900"
                />
                {showKeywordMenu && keyword.trim().length > 0 && (() => {
                  const suggestions = getKeywordSuggestions(keyword);
                  if (suggestions.length === 0) return null;
                  return (
                    <div className="absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
                      {suggestions.map((item) => (
                        <button
                          key={`${item.type}-${item.label}`}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setShowKeywordMenu(false);
                            if (item.type === 'district') {
                              navigate(`/jobs?district=${encodeURIComponent(item.label)}`);
                            } else {
                              navigate(`/jobs?search=${encodeURIComponent(item.label)}`);
                            }
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-primary-50 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          {item.type === 'district' ? (
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary-500" />
                          ) : (
                            <Briefcase className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                          )}
                          <span className="truncate">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  );
                })()}
              </div>
              <button
                type="submit"
                className="flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-700 active:bg-primary-800"
              >
                <Search className="h-4 w-4" />
                {t('searchJobs')}
              </button>
            </form>

            {/* Quick filter pills for mobile-first TN blue-collar discovery */}
            <div className="no-scrollbar mt-3 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:mt-4 sm:flex-wrap sm:justify-center lg:justify-start">
              <Link
                to="/jobs?urgent=true"
                className="shrink-0 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
              >
                Urgent Hiring
              </Link>
              <Link
                to="/jobs?gender=female"
                className="shrink-0 rounded-full border border-pink-200 bg-pink-50 px-3.5 py-1.5 text-xs font-semibold text-pink-700 transition-colors hover:bg-pink-100 dark:border-pink-800 dark:bg-pink-950/40 dark:text-pink-300"
              >
                Women / Sales Girl
              </Link>
              <Link
                to="/jobs?walkIn=true"
                className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
              >
                Walk-in Interview
              </Link>
              <Link
                to="/jobs?fresher=true"
                className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                {t('fresherJobs')}
              </Link>
              <Link
                to="/jobs?qualification=below-10th,10th,12th"
                className="shrink-0 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-primary-300 hover:text-primary-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {t('tenthTwelfth')}
              </Link>
              <Link
                to="/jobs?qualification=iti,diploma"
                className="shrink-0 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-primary-300 hover:text-primary-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {t('itiDiploma')}
              </Link>
            </div>

            {/* Animated stats */}
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-200/70 pt-4 sm:mt-9 sm:flex sm:justify-center sm:gap-10 sm:border-0 sm:pt-0 lg:justify-start dark:border-slate-800">
              <AnimatedStat value={totalJobs} label="Active Jobs" icon={Briefcase} />
              <AnimatedStat value={totalCompanies} label="Companies" icon={Building2} />
              <AnimatedStat value={totalCandidates} label="Candidates" icon={Users} />
            </div>
          </div>

          {/* Right — Tamil Nadu Blue-Collar Highlights Card */}
          <div className="hidden flex-1 items-center justify-center lg:flex">
            <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white/90 p-6 shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-800/90">
              <div className="mb-4 flex items-center justify-between">
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                  100% Free • Zero Resume
                </span>
                <span className="text-xs font-medium text-slate-400">38 TN Districts</span>
              </div>
              <div className="space-y-3">
                {[
                  { title: 'Showroom Sales Girl', loc: 'T. Nagar, Chennai', pay: '₹15,000 – ₹23,000/mo', tag: 'Female • Free Food' },
                  { title: 'Delivery Executive / Rider', loc: 'Guindy, Chennai', pay: '₹18,000 – ₹26,000/mo', tag: 'Urgent • Petrol' },
                  { title: 'CNC Operator / Electrician', loc: 'Peelamedu, Coimbatore', pay: '₹18,000 – ₹32,000/mo', tag: 'ITI • Room + PF' },
                ].map((item) => (
                  <Link
                    key={item.title}
                    to={`/jobs?search=${encodeURIComponent(item.title.split(' ')[0])}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 transition-colors hover:border-primary-300 hover:bg-primary-50/40 dark:border-slate-700 dark:bg-slate-900/60"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{item.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.loc} • {item.tag}</p>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-emerald-700 dark:text-emerald-400">{item.pay}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════ 2. FEATURED JOBS SECTION ═══════ */}
      <section className="bg-white py-16 dark:bg-slate-900 lg:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white md:text-3xl">
              {t('featuredJobs')}
            </h2>
            <p className="mt-2 text-slate-500 dark:text-slate-400">
              {t('featuredJobsSub')}
            </p>
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <SkeletonCard count={6} />
            </div>
          ) : featuredJobs.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featuredJobs.map((job) => (
                <JobCard key={job._id} job={job} />
              ))}
            </div>
          ) : (
            <p className="text-center text-slate-400 dark:text-slate-500">
              No jobs available at the moment. Check back soon!
            </p>
          )}

          <div className="mt-10 text-center">
            <Link
              to="/jobs"
              className="inline-flex items-center gap-2 rounded-lg border border-primary-200 px-6 py-2.5 text-sm font-medium text-primary-600 transition-colors hover:bg-primary-50 dark:border-primary-800 dark:text-primary-400 dark:hover:bg-primary-950/40"
            >
              {t('viewAllJobs')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════ 3. HOW IT WORKS SECTION ═══════ */}
      <section className="bg-slate-50 py-16 dark:bg-slate-800/50 lg:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white md:text-3xl">
              How It Works
            </h2>
            <p className="mt-2 text-slate-500 dark:text-slate-400">
              Getting started is easy — whether you're hiring or looking for work
            </p>
          </div>

          {/* Tab toggle */}
          <div className="mb-10 flex justify-center">
            <div role="tablist" aria-label="How it works" className="inline-flex rounded-lg bg-white p-1 shadow-sm dark:bg-slate-800">
              {['candidates', 'companies'].map((tab) => (
                <button
                  key={tab}
                  role="tab"
                  aria-selected={activeTab === tab}
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-md px-5 py-2 text-sm font-medium transition-colors ${
                    activeTab === tab
                      ? 'bg-primary-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400'
                  }`}
                >
                  For {tab === 'candidates' ? 'Candidates' : 'Companies'}
                </button>
              ))}
            </div>
          </div>

          {/* Steps */}
          <div role="tabpanel" aria-label={`Steps for ${activeTab}`} className="grid gap-8 md:grid-cols-3">
            {HOW_IT_WORKS[activeTab].map((step, index) => (
              <div
                key={step.title}
                className="relative rounded-xl bg-white p-6 text-center shadow-sm transition-shadow hover:shadow-md dark:bg-slate-800"
              >
                <div className="absolute -top-3 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white">
                  {index + 1}
                </div>
                <div className="mx-auto mb-4 mt-2 flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 dark:bg-primary-950/40">
                  <step.icon className="h-7 w-7 text-primary-600 dark:text-primary-400" />
                </div>
                <h3 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ 4. BROWSE BY TN CATEGORY & DISTRICTS ═══════ */}
      <section className="bg-white py-16 dark:bg-slate-900 lg:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white md:text-3xl">
              {t('exploreCategories')}
            </h2>
            <p className="mt-2 text-slate-500 dark:text-slate-400">
              {t('exploreCategoriesSub')}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
            {TN_JOB_CATEGORIES.slice(0, 10).map(({ value, label }) => {
              const Icon = CATEGORY_ICONS[value] || MoreHorizontal;
              const jobCount = stats?.byCategory?.[value] || null;

              return (
                <Link
                  key={value}
                  to={`/jobs?category=${value}`}
                  className="group flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-primary-300 hover:shadow-md dark:border-slate-700 dark:bg-slate-800 dark:hover:border-primary-600"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 transition-colors group-hover:bg-primary-100 dark:bg-primary-950/40 dark:group-hover:bg-primary-950/60">
                    <Icon className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                  </div>
                  <span className="text-center text-xs font-medium text-slate-700 dark:text-slate-300 sm:text-sm">
                    {label}
                  </span>
                  {jobCount && (
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      {jobCount}+ jobs
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          {/* Popular Tamil Nadu Districts */}
          <div className="mt-14">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {t('browseDistricts')}
              </h3>
              <Link
                to="/jobs"
                className="shrink-0 whitespace-nowrap text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
              >
                {t('viewAllDistricts')} →
              </Link>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {POPULAR_TN_DISTRICTS.map((district) => (
                <Link
                  key={district}
                  to={`/jobs?district=${encodeURIComponent(district)}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-primary-600 dark:hover:text-primary-400"
                >
                  <MapPin className="h-3.5 w-3.5 text-primary-500" />
                  {district}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════ 5. TOP COMPANIES SECTION ═══════ */}
      <section className="bg-slate-50 py-16 dark:bg-slate-800/50 lg:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white md:text-3xl">
              Trusted by Leading Companies
            </h2>
            <p className="mt-2 text-slate-500 dark:text-slate-400">
              Top employers actively hiring on our platform
            </p>
          </div>

          {/* Company logos from featured jobs */}
          {featuredJobs.length > 0 ? (
            <div className="flex flex-wrap items-center justify-center gap-6">
              {[...new Map(featuredJobs.map((j) => [j.company?._id, j.company])).values()]
                .filter(Boolean)
                .slice(0, 8)
                .map((company) => (
                  <Link
                    key={company._id}
                    to={`/company/${company._id}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 transition-all hover:border-primary-300 hover:shadow-md dark:border-slate-700 dark:bg-slate-800 dark:hover:border-primary-600"
                  >
                    {company.companyLogo ? (
                      <img
                        src={company.companyLogo}
                        alt={company.companyName}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-400">
                        <Building2 className="h-5 w-5" />
                      </div>
                    )}
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      {company.companyName || `${company.firstName} ${company.lastName}`}
                    </span>
                  </Link>
                ))}
            </div>
          ) : (
            !loading && (
              <p className="text-center text-sm text-slate-400 dark:text-slate-500">
                Company highlights coming soon.
              </p>
            )
          )}
        </div>
      </section>

      {/* ═══════ 6. CTA SECTION ═══════ */}
      <section className="relative overflow-hidden bg-linear-to-r from-primary-600 to-primary-800 py-16 lg:py-20">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-white/5 blur-3xl" />

        <div className="relative mx-auto max-w-3xl px-4 text-center">
          <h2 className="text-2xl font-bold text-white md:text-3xl lg:text-4xl">
            Ready to Take the Next Step?
          </h2>
          <p className="mt-4 text-lg text-primary-100">
            Whether you're looking for your dream job or the perfect candidate — we've got you covered.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            {isAuthenticated ? (
              <Link
                to={getDashboardPath()}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-8 py-3 text-sm font-semibold text-primary-700 shadow-lg transition-colors hover:bg-primary-50"
              >
                Go to Dashboard
                <ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register?role=candidate"
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-8 py-3 text-sm font-semibold text-primary-700 shadow-lg transition-colors hover:bg-primary-50"
                >
                  Find a Job
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/register?role=company"
                  className="inline-flex items-center gap-2 rounded-lg border-2 border-white/30 px-8 py-3 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white/10"
                >
                  Post a Job
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
