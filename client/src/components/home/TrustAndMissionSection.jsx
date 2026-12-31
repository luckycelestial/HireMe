import { TRUST_PILLARS } from './homeContent';

const TrustAndMissionSection = ({ language, stats }) => {
  const isTa = language === 'ta';
  const hasStats =
    typeof stats?.totalJobs === 'number' && typeof stats?.totalCompanies === 'number';

  return (
    <>
      {/* Trust & Credibility */}
      <section className="border-b border-stone-200/80 bg-white px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold tracking-[0.14em] text-emerald-700 uppercase">
                {isTa ? 'நம்பகத்தன்மை & பாதுகாப்பு' : 'Built On Trust'}
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                {isTa
                  ? 'ஒவ்வொரு அறிவிப்பிலும் வெளிப்படைத்தன்மை மற்றும் மரியாதை'
                  : 'Designed so every candidate knows what to expect before stepping in.'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                {isTa
                  ? 'தவறான வாக்குறுதிகள் அல்லது தேவையற்ற சிக்கல்கள் இன்றி உள்ளூர் வேலைவாய்ப்புகளை நம்பகமானதாக மாற்றுகிறோம்.'
                  : 'Finding work shouldn’t feel uncertain or overly technical. ThiranJobs enforces clear job details, transparent compensation, and accessible communication.'}
              </p>

              {/* Strictly Real Data Snapshot (no fabricated counts or testimonials) */}
              {hasStats && (
                <dl className="mt-8 grid grid-cols-3 gap-4 rounded-2xl border border-stone-200 bg-[#FAF8F4] p-5">
                  <div>
                    <dt className="text-2xl font-extrabold tabular-nums text-slate-950">
                      {stats.totalJobs}
                    </dt>
                    <dd className="mt-1 text-xs font-medium text-slate-600">
                      {isTa ? 'நேரடி வேலைகள்' : 'Active jobs'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-2xl font-extrabold tabular-nums text-slate-950">
                      {stats.totalCompanies}
                    </dt>
                    <dd className="mt-1 text-xs font-medium text-slate-600">
                      {isTa ? 'நிறுவனங்கள்' : 'Employers'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-2xl font-extrabold tabular-nums text-slate-950">
                      38
                    </dt>
                    <dd className="mt-1 text-xs font-medium text-slate-600">
                      {isTa ? 'தமிழ்நாடு மாவட்டங்கள்' : 'TN districts'}
                    </dd>
                  </div>
                </dl>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {TRUST_PILLARS.map((pillar, index) => {
                const Icon = pillar.icon;
                const spanClass = index === TRUST_PILLARS.length - 1 ? 'sm:col-span-2' : '';

                return (
                  <div
                    key={pillar.title.en}
                    className={`rounded-2xl border border-stone-200/90 bg-white p-5 transition-colors hover:border-stone-300 ${spanClass}`}
                  >
                    <div className="flex items-start gap-3.5">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50 text-emerald-700">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-slate-950">
                          {isTa ? pillar.title.ta : pillar.title.en}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-slate-600">
                          {isTa ? pillar.description.ta : pillar.description.en}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Brand Story & Mission */}
      <section className="border-b border-stone-200/80 bg-[#FAF8F4] px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold tracking-[0.14em] text-amber-700 uppercase">
                {isTa ? 'எங்கள் நோக்கம்' : 'Our Mission'}
              </p>
              <blockquote className="mt-3 font-editorial text-3xl leading-snug text-slate-950 sm:text-4xl">
                {isTa
                  ? '“தமிழ்நாட்டின் உள்ளூர் பணியாளர்களை நேர்மையான வேலைவாய்ப்புகளுடன் எளிமை, வெளிப்படைத்தன்மை மற்றும் நேரடி தொடர்பு மூலம் இணைக்கிறோம்.”'
                  : '“Connecting Tamil Nadu’s local workforce with genuine employment opportunities through accessibility, transparency, and direct communication.”'}
              </blockquote>
              <p className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                {isTa
                  ? 'அன்றாட உழைப்பாளிகள், விற்பனை ஊழியர்கள், ஓட்டுநர்கள் மற்றும் தொழில்நுட்ப வல்லுநர்களுக்காக உருவாக்கப்பட்ட தளம். ஒவ்வொரு சிறிய நகரத்திலும் உள்ள உண்மையான வேலை வாய்ப்புகள் எளிய தமிழிலும் ஆங்கிலத்திலும் கிடைக்க வேண்டும் என்பதே எங்கள் இலக்கு.'
                  : 'Most job portals are built around lengthy PDF resumes and corporate jargon. Across Tamil Nadu’s workshops, retail streets, warehouses, and showrooms, hiring works best when people can clearly see the pay, check the distance from home, and speak directly to the employer.'}
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
                <img
                  src="/hero-tn.svg"
                  alt="ThiranJobs local job card structure with location, verified employer, and direct call"
                  className="mx-auto h-auto w-full max-w-sm"
                />
                <div className="mt-4 border-t border-stone-100 pt-4 text-xs leading-relaxed text-slate-500">
                  {isTa
                    ? 'இருப்பிடம், தகுதி, சம்பளம் மற்றும் நேரடி அழைப்பு — ஒரே பார்வையில் புரியும் வகையில் வடிவமைக்கப்பட்டுள்ளது.'
                    : 'Every ThiranJobs listing surfaces district, qualification, verified employer status, monthly salary, and direct phone or WhatsApp actions clearly.'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default TrustAndMissionSection;
