import { Link } from 'react-router-dom';
import { ArrowRight, Check, Globe2, MapPin, Plus } from 'lucide-react';

const SINGLE_DISTRICT_TIERS = [
  {
    daysEn: '15 Days',
    daysTa: '15 நாட்கள்',
    price: '₹1,000',
    gstEn: '+ 18% GST',
    gstTa: '+ 18% GST',
  },
  {
    daysEn: '30 Days',
    daysTa: '30 நாட்கள்',
    price: '₹1,600',
    gstEn: '+ 18% GST',
    gstTa: '+ 18% GST',
    popular: true,
  },
];

const ALL_TN_TIERS = [
  { daysEn: '7 Days', daysTa: '7 நாட்கள்', price: '₹5,000', gst: '+ 18% GST' },
  { daysEn: '10 Days', daysTa: '10 நாட்கள்', price: '₹6,000', gst: '+ 18% GST' },
  { daysEn: '15 Days', daysTa: '15 நாட்கள்', price: '₹8,000', gst: '+ 18% GST' },
  { daysEn: '30 Days', daysTa: '30 நாட்கள்', price: '₹11,000', gst: '+ 18% GST', popular: true },
];

const ADDONS = [
  {
    titleEn: 'Additional Title',
    titleTa: 'கூடுதல் வேலைப் பதவி',
    scopeEn: 'Single District Plan',
    scopeTa: 'ஒரு மாவட்டத் திட்டம்',
    rates: [
      { durationEn: '15 Days', durationTa: '15 நாட்கள்', price: '₹650', gst: '+ 18% GST' },
      { durationEn: '30 Days', durationTa: '30 நாட்கள்', price: '₹1,050', gst: '+ 18% GST' },
    ],
  },
  {
    titleEn: 'Additional District',
    titleTa: 'கூடுதல் மாவட்டம்',
    scopeEn: 'Expand reach to another district',
    scopeTa: 'மற்றொரு மாவட்டத்திற்கு விரிவுபடுத்த',
    rates: [
      { durationEn: '15 Days', durationTa: '15 நாட்கள்', price: '₹500', gst: '+ 18% GST' },
      { durationEn: '30 Days', durationTa: '30 நாட்கள்', price: '₹750', gst: '+ 18% GST' },
    ],
  },
  {
    titleEn: 'All Over Tamil Nadu — Additional Title',
    titleTa: 'தமிழ்நாடு முழுவதும் — கூடுதல் பதவி',
    scopeEn: '38 Districts + Puducherry',
    scopeTa: '38 மாவட்டங்கள் + புதுச்சேரி',
    rates: [
      { durationEn: '15 Days', durationTa: '15 நாட்கள்', price: '₹1,250', gst: '+ 18% GST' },
      { durationEn: '30 Days', durationTa: '30 நாட்கள்', price: '₹2,500', gst: '+ 18% GST' },
    ],
  },
];

const PricingPlansSection = ({ language }) => {
  const isTa = language === 'ta';

  return (
    <section
      id="plans"
      className="border-t border-slate-200/80 bg-[#FAF6EE] px-4 py-14 sm:px-6 sm:py-18 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section header */}
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.14em] text-[#9E1B24] uppercase">
            {isTa ? 'நிறுவன விளம்பரத் திட்டங்கள்' : 'Employer Hiring Plans'}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#3D1E10] sm:text-3xl">
            {isTa
              ? 'உங்கள் மாவட்டத்திற்கு அல்லது தமிழ்நாடு முழுவதற்கும் வெளிப்படையான திட்டங்கள்.'
              : 'Simple, transparent plans for local and state-wide hiring.'}
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#664939] sm:text-base">
            {isTa
              ? 'வேலை தேடுபவர்களுக்கு 100% இலவசம் — வேலை தேடவோ விண்ணப்பிக்கவோ எந்தக் கட்டணமும் இல்லை. நிறுவனங்கள் தங்கள் தேவைக்கேற்ப 1 மாவட்டம் அல்லது தமிழ்நாடு முழுவதும் (38 மாவட்டங்கள் + புதுச்சேரி) திட்டத்தைத் தேர்ந்தெடுக்கலாம்.'
              : '100% free for job seekers — you never pay to browse or apply. Employers can publish in a single district or across all 38 Tamil Nadu districts + Puducherry.'}
          </p>
        </div>

        {/* Main 2-column plans */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {/* Card 1: 1 Title + 1 District */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E5DACA] bg-[#FFFDF9] p-6 shadow-xs sm:p-8">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#9E1B24] uppercase">
                    <MapPin className="h-3.5 w-3.5" />
                    {isTa ? 'மாவட்டத் திட்டம்' : 'District Plan'}
                  </span>
                  <h3 className="mt-1.5 text-xl font-extrabold text-[#3D1E10] sm:text-2xl">
                    {isTa ? '1 பதவி + 1 மாவட்டம்' : '1 Title + 1 District'}
                  </h3>
                  <p className="mt-1 text-sm text-[#664939]">
                    {isTa
                      ? 'உங்கள் ஊர் மற்றும் அருகிலுள்ள வேலை தேடுபவர்களை நேரடியாகச் சென்றடையுங்கள்.'
                      : 'Ideal for shops, showrooms, factories, and local offices hiring in one district.'}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {SINGLE_DISTRICT_TIERS.map((tier) => (
                  <div
                    key={tier.daysEn}
                    className={`rounded-xl border p-4 ${
                      tier.popular
                        ? 'border-[#9E1B24] bg-[#FBF2F2]'
                        : 'border-[#E7DDD0] bg-[#FAF6EE]'
                    }`}
                  >
                    <p className="text-xs font-bold tracking-wide text-[#664939] uppercase">
                      {isTa ? tier.daysTa : tier.daysEn}
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#3D1E10] tabular-nums">
                      {tier.price}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-[#856B59]">
                      {tier.gst}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-[#856B59]">
                      {isTa ? tier.gstTa : tier.gstEn}
                    </p>
                  </div>
                ))}
              </div>

              <ul className="mt-6 space-y-2.5 text-sm text-[#523324]">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#2F7A4D]" />
                  <span>
                    {isTa
                      ? '1 வேலைப் பதவிக்கு 1 தேர்ந்தெடுக்கப்பட்ட மாவட்டத்தில் விளம்பரம்'
                      : '1 job title published in 1 chosen Tamil Nadu district'}
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#2F7A4D]" />
                  <span>
                    {isTa
                      ? 'நேரடி அழைப்பு, WhatsApp மற்றும் விண்ணப்பதாரர் மேலாண்மை'
                      : 'Direct candidate calls, WhatsApp, and applicant tracking'}
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-7 pt-2">
              <Link
                to="/register?role=company"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#3D1E10] bg-[#3D1E10] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#2B140A]"
              >
                {isTa ? 'மாவட்டத் திட்டத்தில் தொடங்கவும்' : 'Get Started with District Plan'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Card 2: All Over Tamil Nadu Plan */}
          <div className="flex flex-col justify-between rounded-2xl border-2 border-[#9E1B24] bg-[#FFFDF9] p-6 shadow-sm sm:p-8">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#9E1B24] uppercase">
                    <Globe2 className="h-3.5 w-3.5" />
                    {isTa ? 'தமிழ்நாடு முழுவதுமான திட்டம்' : 'All Over Tamil Nadu Plan'}
                  </span>
                  <h3 className="mt-1.5 text-xl font-extrabold text-[#3D1E10] sm:text-2xl">
                    {isTa
                      ? '1 பதவி + தமிழ்நாடு முழுவதும்'
                      : '1 Title + All Over Tamil Nadu'}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-[#664939]">
                    {isTa
                      ? '38 மாவட்டங்கள் + புதுச்சேரி முழுவதும் ஒரே விளம்பரம்'
                      : '38 Districts + Puducherry — maximum state-wide visibility'}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                {ALL_TN_TIERS.map((tier) => (
                  <div
                    key={tier.daysEn}
                    className={`rounded-xl border p-4 ${
                      tier.popular
                        ? 'border-[#9E1B24] bg-[#FBF2F2]'
                        : 'border-[#E7DDD0] bg-[#FAF6EE]'
                    }`}
                  >
                    <p className="text-xs font-bold tracking-wide text-[#664939] uppercase">
                      {isTa ? tier.daysTa : tier.daysEn}
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#3D1E10] tabular-nums">
                      {tier.price}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-[#856B59]">
                      {tier.gst}
                    </p>
                  </div>
                ))}
              </div>

              <ul className="mt-6 space-y-2.5 text-sm text-[#523324]">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#2F7A4D]" />
                  <span>
                    {isTa
                      ? 'தமிழ்நாட்டின் 38 மாவட்டங்கள் மற்றும் புதுச்சேரி முழுவதும் காட்சிப்படுத்தப்படும்'
                      : 'Listed across all 38 Tamil Nadu districts + Puducherry'}
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#2F7A4D]" />
                  <span>
                    {isTa
                      ? 'அதிக அளவிலான ஆட்சேர்ப்பு மற்றும் பல கிளை நிறுவனங்களுக்கு சிறந்தது'
                      : 'Best for multi-branch hiring, logistics fleets, and bulk recruitment'}
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-7 pt-2">
              <Link
                to="/register?role=company"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#9E1B24] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#87161E]"
              >
                {isTa
                  ? 'தமிழ்நாடு முழுவதுமான திட்டத்தைத் தேர்வு செய்'
                  : 'Choose All Over Tamil Nadu Plan'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Add-on Costs */}
        <div className="mt-8 rounded-2xl border border-[#E5DACA] bg-[#FFFDF9] p-6 sm:p-8">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#9E1B24]" />
            <h3 className="text-base font-extrabold text-[#3D1E10] sm:text-lg">
              {isTa ? 'கூடுதல் சேர்க்கைகள் (Add-ons)' : 'Optional Add-Ons'}
            </h3>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {ADDONS.map((addon) => (
              <div
                key={addon.titleEn}
                className="rounded-xl border border-[#E7DDD0] bg-[#FAF6EE] p-4"
              >
                <p className="text-sm font-bold text-[#3D1E10]">
                  {isTa ? addon.titleTa : addon.titleEn}
                </p>
                <p className="mt-0.5 text-xs text-[#856B59]">
                  {isTa ? addon.scopeTa : addon.scopeEn}
                </p>
                <div className="mt-3.5 space-y-2 border-t border-[#E5DACA] pt-3">
                  {addon.rates.map((rate) => (
                    <div
                      key={rate.durationEn}
                      className="flex items-baseline justify-between gap-2 text-sm"
                    >
                      <span className="font-medium text-[#664939]">
                        {isTa ? rate.durationTa : rate.durationEn}
                      </span>
                      <span className="font-extrabold text-[#3D1E10] tabular-nums">
                        {rate.price}
                        {rate.gst ? (
                          <span className="ml-1 text-xs font-semibold text-[#856B59]">
                            {rate.gst}
                          </span>
                        ) : null}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default PricingPlansSection;
