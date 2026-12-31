import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Calendar, Lock, MapPin, Sparkles } from 'lucide-react';
import { HOME_CATEGORIES, TN_FEATURED_DISTRICTS, formatIndianSalary } from './homeContent';

const formatPostedDate = (value, isTa) => {
  if (!value) return isTa ? 'சமீபத்தில்' : 'Recently';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return isTa ? 'சமீபத்தில்' : 'Recently';
  const diffDays = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return isTa ? 'இன்று' : 'Today';
  if (diffDays === 1) return isTa ? 'நேற்று' : 'Yesterday';
  if (diffDays < 7) return isTa ? `${diffDays} நா. முன்` : `${diffDays}d ago`;
  return date.toLocaleDateString(isTa ? 'ta-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
  });
};

const EMPLOYMENT_LABELS = {
  'full-time': { en: 'Full-time', ta: 'முழு நேரம்' },
  'part-time': { en: 'Part-time', ta: 'பகுதி நேரம்' },
  contract: { en: 'Contract', ta: 'ஒப்பந்தம்' },
  internship: { en: 'Internship', ta: 'பயிற்சி' },
  remote: { en: 'Remote', ta: 'தொலைநிலை' },
  hybrid: { en: 'Hybrid', ta: 'ஹைப்ரிட்' },
};

const DiscoverJobsSection = ({ language, stats, jobs = [], loading = false, isTeaser = false }) => {
  const isTa = language === 'ta';
  const [activeTab, setActiveTab] = useState('recent');

  const topCategories = Array.isArray(stats?.topCategories) ? stats.topCategories : [];
  const topDistricts = Array.isArray(stats?.topDistricts) ? stats.topDistricts : [];

  const getCategoryCount = (keys) =>
    topCategories
      .filter((c) => keys.some((k) => c.category?.toLowerCase() === k.toLowerCase()))
      .reduce((sum, c) => sum + (Number(c.count) || 0), 0);

  const getDistrictCount = (keys) =>
    topDistricts
      .filter((d) => keys.some((k) => d.district?.toLowerCase() === k.toLowerCase()))
      .reduce((sum, d) => sum + (Number(d.count) || 0), 0);

  const displayedJobs = useMemo(() => {
    if (activeTab === 'fresher') {
      const fresherMatches = jobs.filter(
        (j) =>
          j.fresherAllowed === true ||
          j.experienceLevel === 'entry' ||
          j.isFresherFriendly === true,
      );
      return fresherMatches.length > 0 ? fresherMatches.slice(0, 6) : jobs.slice(0, 6);
    }
    return jobs.slice(0, 6);
  }, [jobs, activeTab]);

  return (
    <section
      id="locations"
      className="border-t border-[#E5DACA] bg-[#FFFDF9] px-4 py-14 sm:px-6 sm:py-18 lg:px-8"
    >
      <div className="mx-auto max-w-7xl space-y-12">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.14em] text-[#9E1B24] uppercase">
              {isTa ? 'வேலை தேடல்' : 'Discover Jobs Around You'}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#2B140A] sm:text-3xl">
              {isTa ? 'உங்கள் ஊருக்கு அருகில் வேலை தேடுங்கள்.' : 'Find work closer to home.'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#664939] sm:text-base">
              {isTa
                ? 'அன்றாட உள்ளூர் பணிகள் முதல் சிறப்புத் தொழில்நுட்ப வேலைகள் வரை தமிழ்நாடு முழுவதும் வாய்ப்புகளைக் கண்டறியுங்கள்.'
                : 'Explore opportunities across Tamil Nadu, from everyday local jobs to specialised careers.'}
            </p>
          </div>

          <Link
            to="/jobs"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#D8C8B4] bg-[#FAF6EE] px-4.5 py-2.5 text-sm font-bold text-[#2B140A] transition-colors hover:border-[#9E1B24] hover:text-[#9E1B24]"
          >
            <span>{isTa ? 'அனைத்து வேலைகளையும் பார்' : 'Explore All Jobs'}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* 1. Job Category Discovery */}
        <div>
          <h3 className="text-xs font-bold tracking-[0.12em] text-[#856B59] uppercase">
            {isTa ? 'துறை வாரியாக' : 'Browse by Category'}
          </h3>
          <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {HOME_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const count = getCategoryCount(cat.countKeys);
              return (
                <Link
                  key={cat.id}
                  to={`/jobs?${cat.query}`}
                  className="group flex items-center gap-3 rounded-xl border border-[#E7DDD0] bg-[#FAF6EE]/65 p-3.5 transition-all hover:border-[#9E1B24]/45 hover:bg-[#FFFDF9] hover:shadow-xs"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFFDF9] text-[#9E1B24] ring-1 ring-[#E5DACA] transition-colors group-hover:bg-[#9E1B24] group-hover:text-white">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#2B140A]">
                      {isTa ? cat.title.ta : cat.title.en}
                    </p>
                    {count > 0 && (
                      <p className="text-xs font-medium text-[#856B59]">
                        {count} {isTa ? 'வேலைகள்' : count === 1 ? 'opening' : 'openings'}
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* 2. District-Based Discovery */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold tracking-[0.12em] text-[#856B59] uppercase">
              {isTa ? 'மாவட்டம் வாரியாக' : 'Discover by District'}
            </h3>
            <Link
              to="/jobs"
              className="text-xs font-bold text-[#9E1B24] hover:underline"
            >
              {isTa ? 'அனைத்து 38 மாவட்டங்கள் →' : 'All 38 Districts →'}
            </Link>
          </div>
          <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {TN_FEATURED_DISTRICTS.map((dist) => {
              const count = getDistrictCount(dist.statsKeys);
              return (
                <Link
                  key={dist.name}
                  to={`/jobs?${dist.query}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E7DDD0] bg-[#FFFDF9] px-3.5 py-2.5 text-sm transition-colors hover:border-[#9E1B24] hover:bg-[#FAF6EE]"
                >
                  <span className="inline-flex min-w-0 items-center gap-2 font-bold text-[#2B140A]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#9E1B24]" />
                    <span className="truncate">{isTa ? dist.ta : dist.name}</span>
                  </span>
                  {count > 0 && (
                    <span className="shrink-0 text-xs font-semibold text-[#856B59] tabular-nums">
                      {count}
                    </span>
                  )}
                </Link>
              );
            })}
            <Link
              to="/jobs"
              className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-[#CBBBA0] bg-[#FAF6EE]/60 px-3.5 py-2.5 text-sm font-bold text-[#523324] transition-colors hover:border-[#9E1B24] hover:text-[#9E1B24]"
            >
              <span>{isTa ? 'மற்ற மாவட்டங்கள்' : 'Other Districts'}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </div>
        </div>

        {/* 3 & 4. Recent + Fresher-Friendly Jobs */}
        <div>
          <div className="flex flex-col justify-between gap-3 border-b border-[#EFE7DC] pb-4 sm:flex-row sm:items-center">
            <div className="inline-flex w-fit rounded-xl border border-[#E5DACA] bg-[#FAF6EE] p-1">
              <button
                type="button"
                onClick={() => setActiveTab('recent')}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                  activeTab === 'recent'
                    ? 'bg-[#2B140A] text-white'
                    : 'text-[#664939] hover:text-[#2B140A]'
                }`}
              >
                {isTa ? 'சமீபத்திய வேலைகள்' : 'Recently Posted'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('fresher')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                  activeTab === 'fresher'
                    ? 'bg-[#9E1B24] text-white'
                    : 'text-[#664939] hover:text-[#2B140A]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isTa ? 'Fresher வாய்ப்புகள்' : 'Fresher-Friendly'}</span>
              </button>
            </div>

            {activeTab === 'fresher' && (
              <Link
                to="/jobs?fresher=true"
                className="text-xs font-bold text-[#9E1B24] hover:underline"
              >
                {isTa ? 'அனைத்து Fresher வேலைகளும் →' : 'View all fresher-friendly openings →'}
              </Link>
            )}
          </div>

          {loading ? (
            <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-40 animate-pulse rounded-xl border border-[#E5DACA] bg-[#FAF6EE]"
                />
              ))}
            </div>
          ) : displayedJobs.length === 0 ? (
            <div className="mt-5 rounded-xl border border-[#E5DACA] bg-[#FAF6EE] p-8 text-center">
              <p className="text-sm font-semibold text-[#523324]">
                {isTa
                  ? 'இப்போது புதிய வேலை வாய்ப்புகள் ஏதும் இல்லை. அனைத்து வேலைகளையும் பாருங்கள்.'
                  : 'Browse the full jobs board to see active openings across Tamil Nadu.'}
              </p>
              <Link
                to="/jobs"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[#9E1B24] hover:underline"
              >
                {isTa ? 'வேலைகளைப் பார்' : 'Explore All Jobs'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {displayedJobs.map((job) => {
                const title = isTa && job.titleTa ? job.titleTa : job.title;
                const companyName =
                  job.company?.companyName ||
                  job.companyName ||
                  (isTa ? 'சரிபார்க்கப்பட்ட நிறுவனம்' : 'Verified Employer');
                const locationText =
                  job.city && job.district
                    ? `${job.city}, ${job.district}`
                    : job.district || job.location || 'Tamil Nadu';
                const salary = formatIndianSalary(job.salary);
                const empType =
                  EMPLOYMENT_LABELS[job.type] || EMPLOYMENT_LABELS['full-time'];
                const targetUrl = isTeaser
                  ? '/login'
                  : `/jobs/${job.slug || job._id}`;

                return (
                  <Link
                    key={job._id || job.slug || title}
                    to={targetUrl}
                    className="group flex flex-col justify-between rounded-xl border border-[#E5DACA] bg-[#FFFDF9] p-5 transition-all hover:border-[#9E1B24]/45 hover:shadow-sm"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="line-clamp-2 text-base font-bold text-[#2B140A] group-hover:text-[#9E1B24]">
                          {title}
                        </h4>
                        <span className="shrink-0 rounded-md bg-[#FAF6EE] px-2 py-0.5 text-[11px] font-semibold text-[#664939]">
                          {isTa ? empType.ta : empType.en}
                        </span>
                      </div>

                      <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#664939]">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-[#856B59]" />
                        <span className="truncate">{companyName}</span>
                      </p>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-[#EFE7DC] pt-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex min-w-0 items-center gap-1 text-[#523324]">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#9E1B24]" />
                          <span className="truncate font-medium">{locationText}</span>
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 text-[#856B59]">
                          <Calendar className="h-3 w-3" />
                          {formatPostedDate(job.createdAt, isTa)}
                        </span>
                      </div>

                      {salary ? (
                        <p className="text-sm font-extrabold text-[#2B140A] tabular-nums">
                          {salary}
                        </p>
                      ) : isTeaser ? (
                        <p className="inline-flex items-center gap-1 text-xs font-semibold text-[#856B59]">
                          <Lock className="h-3 w-3" />
                          {isTa
                            ? 'சம்பளம் பார்க்க உள்நுழையவும்'
                            : 'Sign in to view salary & apply'}
                        </p>
                      ) : null}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default DiscoverJobsSection;
