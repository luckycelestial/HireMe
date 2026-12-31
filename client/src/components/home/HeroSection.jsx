import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Briefcase, Building2, MapPin, ShieldCheck } from 'lucide-react';
import heroClay3d from '../../assets/hero-clay-3d.jpg';
import { formatIndianSalary } from './homeContent';

const QUICK_PATHS = [
  { labelEn: 'Fresher Friendly', labelTa: 'Fresher வேலைகள்', query: 'fresher=true' },
  { labelEn: 'Walk-in', labelTa: 'நேர்முகத் தேர்வு', query: 'walkIn=true' },
  { labelEn: 'Showroom & Women', labelTa: 'ஷோரூம் / பெண்கள்', query: 'gender=female' },
  { labelEn: 'No CV Required', labelTa: 'Resume தேவையில்லை', query: 'noCv=true' },
];

const HeroSection = ({ language, stats, spotlightJob }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const isTa = language === 'ta';

  const totalJobs = typeof stats?.totalJobs === 'number' ? stats.totalJobs : null;

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/jobs?search=${encodeURIComponent(trimmed)}` : '/jobs');
  };

  const spotlightSalary = spotlightJob ? formatIndianSalary(spotlightJob.salary) : null;

  return (
    <section className="relative flex min-h-[600px] items-center overflow-hidden bg-[#F5EFE6] sm:min-h-[660px] lg:min-h-[720px]">
      {/* Full-bleed 3D Clay Isometric Scene */}
      <img
        src={heroClay3d}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[76%_bottom] opacity-40 sm:opacity-75 lg:object-center lg:opacity-100"
      />

      {/* Soft cream readability veil on the left & mobile */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FAF5EE]/92 via-[#FAF5EE]/75 to-[#FAF5EE]/45 lg:bg-gradient-to-r lg:from-[#F6F1EA]/95 lg:via-[#F6F1EA]/65 lg:to-transparent"
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-28 pb-16 sm:px-6 sm:pt-32 sm:pb-20 lg:px-8 lg:pt-36 lg:pb-24">
        <div className="max-w-xl">
          {/* Live Tamil Nadu badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E5DACA] bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#523324] shadow-2xs backdrop-blur-xs">
            <span className="h-2 w-2 rounded-full bg-[#2F7A4D]" aria-hidden="true" />
            <span>
              {isTa
                ? totalJobs !== null
                  ? `தமிழ்நாடு முழுவதும் ${totalJobs} நேரடி வேலைகள்`
                  : 'தமிழ்நாடு • 38 மாவட்டங்கள்'
                : totalJobs !== null
                  ? `${totalJobs} active local openings across Tamil Nadu`
                  : 'Serving all 38 districts across Tamil Nadu'}
            </span>
          </div>

          {/* Bold Dribbble-inspired headline */}
          <h1 className="mt-5 text-[2.5rem] leading-[1.03] font-extrabold tracking-tight text-[#2B140A] sm:text-[3.6rem] lg:text-[4.15rem]">
            {isTa ? (
              <>
                உங்கள் ஊரில்
                <br />
                சிறந்த வேலை{' '}
                <span className="text-[#9E1B24]">இப்போதே!</span>
              </>
            ) : (
              <>
                Find your next
                <br />
                local job{' '}
                <span className="text-[#9E1B24]">now!</span>
              </>
            )}
          </h1>

          {/* Concise 2-line subcopy */}
          <p className="mt-5 max-w-md text-base leading-relaxed text-[#523324]/90 sm:text-[17px]">
            {isTa
              ? 'ThiranJobs மூலம் ஷோரூம், தொழிற்சாலை, டெலிவரி மற்றும் அலுவலக வேலைகளை எளிதாகத் தேடுங்கள் — Resume தேவையில்லை.'
              : 'With ThiranJobs, anyone across Tamil Nadu can find verified local work in minutes — just pick your district and apply directly.'}
          </p>

          {/* Signature Floating Pill Input + Round Action Button */}
          <form
            onSubmit={handleSearch}
            className="mt-7 flex max-w-md items-center rounded-full border border-[#E5DACA] bg-white p-1.5 pl-4 shadow-[0_22px_48px_-14px_rgba(61,30,16,0.22)] transition-shadow focus-within:shadow-[0_24px_52px_-12px_rgba(158,27,36,0.24)]"
          >
            <Briefcase className="h-4.5 w-4.5 shrink-0 text-[#9E1B24]" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isTa
                  ? 'வேலை அல்லது மாவட்டம் (சென்னை, சேலம்...)'
                  : 'Search role, skill, or district...'
              }
              aria-label={isTa ? 'வேலை அல்லது மாவட்டம் தேடு' : 'Search role, skill, or district'}
              className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm font-medium text-[#2B140A] placeholder:text-[#856B59] focus:outline-none sm:text-[15px]"
            />
            <button
              type="submit"
              aria-label={isTa ? 'வேலைகளைத் தேடு' : 'Search jobs'}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#9E1B24] text-white shadow-[0_8px_18px_-4px_rgba(158,27,36,0.55)] transition-transform hover:scale-105 hover:bg-[#87161E] active:scale-95"
            >
              <ArrowRight className="h-4.5 w-4.5" />
            </button>
          </form>

          {/* Secondary Employer Link & Quick Paths */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-[#664939]">
            <Link
              to="/register?role=company"
              className="inline-flex items-center gap-1.5 text-[#3D1E10] underline decoration-[#CBBBA0] underline-offset-4 transition-colors hover:text-[#9E1B24]"
            >
              <Building2 className="h-3.5 w-3.5 text-[#9E1B24]" />
              {isTa ? 'ஊழியர்களை நியமிக்க' : 'Hire Local Talent'}
            </Link>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2F7A4D]" />
              {isTa ? 'சரிபார்க்கப்பட்ட நிறுவனங்கள்' : 'Verified Employers'}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#9E1B24]" />
              {isTa ? '38 மாவட்டங்கள்' : '38 Districts'}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#856B59]">
            <span className="font-semibold text-[#664939]">
              {isTa ? 'விரைவு தேடல்:' : 'Quick start:'}
            </span>
            {QUICK_PATHS.map((item) => (
              <Link
                key={item.query}
                to={`/jobs?${item.query}`}
                className="font-medium text-[#523324] transition-colors hover:text-[#9E1B24]"
              >
                {isTa ? item.labelTa : item.labelEn}
              </Link>
            ))}
          </div>

          {spotlightJob && (
            <Link
              to={`/jobs/${spotlightJob.slug || spotlightJob._id}`}
              className="mt-6 inline-flex items-center gap-3 rounded-2xl border border-[#E5DACA] bg-white/90 px-4 py-2.5 text-xs shadow-xs backdrop-blur-xs transition-colors hover:border-[#9E1B24]/40"
            >
              <span className="h-2 w-2 rounded-full bg-[#2F7A4D]" />
              <span className="font-bold text-[#3D1E10]">
                {isTa && spotlightJob.titleTa ? spotlightJob.titleTa : spotlightJob.title}
              </span>
              {spotlightSalary && (
                <span className="font-semibold text-[#9E1B24]">{spotlightSalary}</span>
              )}
              <ArrowRight className="h-3.5 w-3.5 text-[#664939]" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
