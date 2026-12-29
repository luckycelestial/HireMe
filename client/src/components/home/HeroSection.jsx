import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  MapPin,
  PhoneCall,
  Search,
  ShieldCheck,
} from 'lucide-react';
import heroIllustration from '../../assets/hero-illustration.png';
import { formatIndianSalary } from './homeContent';

const QUICK_PATHS = [
  { labelEn: 'Fresher Friendly', labelTa: 'Fresher வேலைகள்', query: 'fresher=true' },
  { labelEn: 'Walk-in Interviews', labelTa: 'நேர்முகத் தேர்வு', query: 'walkIn=true' },
  { labelEn: 'Showroom & Women', labelTa: 'பெண்கள் / ஷோரூம்', query: 'gender=female' },
  { labelEn: 'No CV Required', labelTa: 'Resume தேவையில்லை', query: 'noCv=true' },
];

const HeroSection = ({ language, stats, spotlightJob }) => {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const isTa = language === 'ta';

  const totalJobs = typeof stats?.totalJobs === 'number' ? stats.totalJobs : null;
  const totalCompanies =
    typeof stats?.totalCompanies === 'number' ? stats.totalCompanies : null;

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('search', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    const qs = params.toString();
    navigate(qs ? `/jobs?${qs}` : '/jobs');
  };

  const spotlightSalary = spotlightJob ? formatIndianSalary(spotlightJob.salary) : null;
  const spotlightLocation =
    spotlightJob?.district && spotlightJob?.city
      ? `${spotlightJob.city}, ${spotlightJob.district}`
      : spotlightJob?.district || spotlightJob?.location || '';
  const spotlightCompany =
    spotlightJob?.company?.companyName ||
    `${spotlightJob?.company?.firstName || ''} ${spotlightJob?.company?.lastName || ''}`.trim();

  return (
    <section className="relative overflow-hidden border-b border-stone-200/80 bg-[#FAF8F4]">
      {/* Architectural hairline coordinate grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(203, 213, 225, 0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(203, 213, 225, 0.25) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 pt-8 pb-12 sm:px-6 sm:pt-12 sm:pb-16 lg:px-8 lg:pt-16 lg:pb-20">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Copy + Search Column */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2.5 border border-stone-300/90 bg-white px-3.5 py-1.5 text-xs font-semibold tracking-wide text-slate-700 shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
              <span>
                {isTa
                  ? totalJobs !== null
                    ? `தமிழ்நாடு முழுவதும் ${totalJobs} நேரடி வேலை வாய்ப்புகள்`
                    : 'தமிழ்நாட்டின் 38 மாவட்டங்களுக்கான உள்ளூர் வேலை தளம்'
                  : totalJobs !== null
                    ? `${totalJobs} active local openings across Tamil Nadu`
                    : 'Built for Tamil Nadu’s local workforce • 38 districts'}
              </span>
            </div>

            <h1 className="mt-5 text-[2.15rem] leading-[1.08] font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-[3.5rem]">
              {isTa ? (
                <>
                  உங்கள் ஊருக்கு அருகில்{' '}
                  <span className="font-editorial font-normal text-primary-700 italic">
                    நம்பகமான
                  </span>
                  {' '}நேரடி வேலைகள்.
                </>
              ) : (
                <>
                  Local work across{' '}
                  <span className="font-editorial whitespace-nowrap text-[2.5rem] font-normal text-primary-700 italic sm:text-[3.35rem] lg:text-[3.9rem]">
                    Tamil Nadu
                  </span>
                  , direct from employers.
                </>
              )}
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              {isTa
                ? 'ஷோரூம், தொழிற்சாலை, டெலிவரி, அலுவலகம் மற்றும் தொழில்நுட்ப வேலைகள் — தெளிவான சம்பளம் மற்றும் உரிமையாளருடன் நேரடி தொடர்புடன்.'
                : 'Discover verified showroom, manufacturing, delivery, technical, and office openings near your town — with transparent monthly pay and zero CV hurdles.'}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to="/jobs"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary-700 px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary-800"
              >
                {isTa ? 'வேலைகளைப் பார்' : 'Browse Jobs'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register?role=company"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-stone-50"
              >
                <Building2 className="h-4 w-4 text-slate-600" />
                {isTa ? 'ஊழியர்களை நியமிக்க' : 'Hire Local Talent'}
              </Link>
            </div>

            {/* Integrated Hero Job Search Bar */}
            <form
              onSubmit={handleSearch}
              aria-label={isTa ? 'வேலை தேடல்' : 'Search jobs in Tamil Nadu'}
              className="mt-7 rounded-2xl border border-stone-300/90 bg-white p-2 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.12)]"
            >
              <div className="grid gap-2 md:grid-cols-12 md:items-center md:gap-0">
                <label className="relative flex min-h-12 items-center md:col-span-5 md:border-r md:border-stone-200 md:pr-2">
                  <span className="sr-only">{isTa ? 'வேலை அல்லது திறன்' : 'Job title or skill'}</span>
                  <Search className="ml-3 h-4.5 w-4.5 shrink-0 text-slate-400" />
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder={
                      isTa
                        ? 'வேலை (எ.கா. சேல்ஸ், டிரைவர்)'
                        : 'Role or skill (Sales, CNC, Driver)'
                    }
                    className="w-full bg-transparent px-3 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </label>

                <label className="relative flex min-h-12 items-center md:col-span-4 md:px-1">
                  <span className="sr-only">{isTa ? 'மாவட்டம் அல்லது நகரம்' : 'District or city'}</span>
                  <MapPin className="ml-3 h-4.5 w-4.5 shrink-0 text-slate-400" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder={
                      isTa ? 'ஊர் (சென்னை, கோவை)' : 'Chennai, Salem, Hosur'
                    }
                    className="w-full bg-transparent px-3 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </label>

                <div className="md:col-span-3 md:pl-2">
                  <button
                    type="submit"
                    className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-primary-700"
                  >
                    {isTa ? 'தேடு' : 'Search Jobs'}
                  </button>
                </div>
              </div>
            </form>

            {/* Understated Quick-Entry Filters */}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-400 uppercase tracking-wider">
                {isTa ? 'விரைவு:' : 'Quick start:'}
              </span>
              {QUICK_PATHS.map((item) => (
                <Link
                  key={item.query}
                  to={`/jobs?${item.query}`}
                  className="border-b border-stone-300 pb-0.5 font-medium text-slate-700 transition-colors hover:border-primary-600 hover:text-primary-700"
                >
                  {isTa ? item.labelTa : item.labelEn}
                </Link>
              ))}
            </div>
          </div>

          {/* Right Editorial Workforce Composition + Real Live Job Preview */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-stone-300/90 bg-white shadow-[0_20px_50px_-20px_rgba(15,23,42,0.18)]">
              {/* Workforce Stage */}
              <div className="relative bg-linear-to-b from-[#EEF3FA] via-[#E5EEF9] to-[#DCE7F7] px-6 pt-7">
                <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-slate-600 uppercase">
                  <span>{isTa ? 'தமிழ்நாடு பணியாளர்கள்' : 'Tamil Nadu Workforce'}</span>
                  <span className="tabular-nums text-primary-700">
                    {totalCompanies !== null
                      ? isTa
                        ? `${totalCompanies} நிறுவனங்கள்`
                        : `${totalCompanies} Active Employers`
                      : '38 Districts'}
                  </span>
                </div>

                <img
                  src={heroIllustration}
                  alt="Tamil Nadu showroom executive, technician, and delivery specialist"
                  className="mx-auto mt-3 block h-64 w-full object-contain object-bottom sm:h-76"
                />
              </div>

              {/* Grounded Live Opening Ledger Strip */}
              {spotlightJob ? (
                <Link
                  to={spotlightJob.slug ? `/jobs/${spotlightJob.slug}` : `/jobs/${spotlightJob._id}`}
                  className="group block border-t border-stone-200 bg-slate-950 p-5 text-white transition-colors hover:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold tracking-wider text-emerald-400 uppercase">
                      {isTa ? 'சமீபத்திய நேரடி வாய்ப்பு' : 'Latest Live Opening'}
                    </span>
                    {spotlightJob.company?.verificationStatus === 'verified' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {isTa ? 'சரிபார்க்கப்பட்டது' : 'Verified Employer'}
                      </span>
                    )}
                  </div>

                  <p className="mt-2 truncate text-base font-bold text-white group-hover:text-blue-200">
                    {spotlightJob.title}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-300">
                    {spotlightCompany}
                    {spotlightLocation ? ` • ${spotlightLocation}` : ''}
                  </p>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                    <span className="font-bold tabular-nums text-white">
                      {spotlightSalary || (isTa ? 'நேரடி சம்பளம்' : 'Monthly Salary')}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-blue-300 group-hover:text-white">
                      <PhoneCall className="h-3.5 w-3.5" />
                      {isTa ? 'விவரம் பார்' : 'View role'}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              ) : (
                <div className="border-t border-stone-200 bg-slate-950 p-5 text-white">
                  <p className="text-[11px] font-semibold tracking-wider text-emerald-400 uppercase">
                    {isTa ? 'நேரடி ஆட்சேர்ப்பு' : 'Direct Local Hiring'}
                  </p>
                  <p className="mt-1.5 text-sm font-semibold text-white">
                    {isTa
                      ? 'தமிழ்நாடு முழுவதும் உள்ள சரிபார்க்கப்பட்ட வேலைகள்'
                      : 'Verified roles across showrooms, factories & delivery hubs'}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {isTa
                      ? 'இடைத்தரகர்கள் இன்றி உரிமையாளரை நேரடியாகத் தொடர்பு கொள்ளுங்கள்.'
                      : 'Clear salary details with direct HR & owner phone contact.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
