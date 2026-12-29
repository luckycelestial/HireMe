import { Link } from 'react-router-dom';
import { ArrowRight, Building2, UserCheck } from 'lucide-react';
import { EMPLOYER_POINTS, SEEKER_POINTS } from './homeContent';

const MarketplaceSidesSection = ({ language }) => {
  const isTa = language === 'ta';
  const seekerItems = isTa ? SEEKER_POINTS.ta : SEEKER_POINTS.en;
  const employerItems = isTa ? EMPLOYER_POINTS.ta : EMPLOYER_POINTS.en;

  return (
    <section className="border-b border-stone-200/80 bg-[#FAF8F4] px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.14em] text-primary-700 uppercase">
            {isTa ? 'இரு தரப்பினருக்கும் எளிய தளம்' : 'Two Sides, One Direct Marketplace'}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            {isTa
              ? 'வேலை தேடுபவர்களுக்கும் உள்ளூர் நிறுவனங்களுக்கும் ஏற்ற வடிவமைப்பு'
              : 'Purpose-built for workers seeking stability and businesses hiring nearby.'}
          </h2>
        </div>

        <div className="mt-9 grid gap-6 lg:grid-cols-2">
          {/* Job Seekers Side */}
          <div className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-7 shadow-xs sm:p-9">
            <div>
              <div className="flex items-center justify-between gap-4 border-b border-stone-100 pb-6">
                <div>
                  <span className="text-xs font-bold tracking-wider text-primary-700 uppercase">
                    {isTa ? 'வேலை தேடுபவர்களுக்கு' : 'For Job Seekers'}
                  </span>
                  <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">
                    {isTa
                      ? 'சுயவிவரம் இன்றி நேரடி வேலை'
                      : 'Find honest local work faster'}
                  </h3>
                </div>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-50 text-primary-700">
                  <UserCheck className="h-6 w-6" />
                </span>
              </div>

              <ol className="mt-6 space-y-5">
                {seekerItems.map((item, idx) => (
                  <li key={item.title} className="flex items-start gap-4">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-stone-200 bg-[#FAF8F4] text-xs font-bold tabular-nums text-slate-700">
                      0{idx + 1}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{item.title}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-slate-600">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-8 border-t border-stone-100 pt-6">
              <Link
                to="/jobs"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary-700 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-primary-800 sm:w-auto"
              >
                {isTa ? 'அருகிலுள்ள வேலைகளைத் தேடு' : 'Explore Local Openings'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Employers Side */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-800 bg-slate-950 p-7 text-white shadow-lg sm:p-9">
            <div>
              <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-6">
                <div>
                  <span className="text-xs font-bold tracking-wider text-amber-400 uppercase">
                    {isTa ? 'நிறுவனங்களுக்கு' : 'For Employers'}
                  </span>
                  <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-white">
                    {isTa
                      ? 'நம்பகமான உள்ளூர் ஊழியர்களை நியமிக்க'
                      : 'Hire dependable local staff directly'}
                  </h3>
                </div>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-800 text-amber-400">
                  <Building2 className="h-6 w-6" />
                </span>
              </div>

              <ol className="mt-6 space-y-5">
                {employerItems.map((item, idx) => (
                  <li key={item.title} className="flex items-start gap-4">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-xs font-bold tabular-nums text-slate-300">
                      0{idx + 1}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">{item.title}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-slate-300">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-800 pt-6">
              <Link
                to="/register?role=company"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-stone-100 sm:w-auto"
              >
                {isTa ? 'நிறுவன கணக்கு தொடங்கு' : 'Post Local Openings'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-900 sm:w-auto"
              >
                {isTa ? 'குழுவுடன் பேச' : 'Contact Team'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MarketplaceSidesSection;
