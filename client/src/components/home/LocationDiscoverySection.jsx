import { Link } from 'react-router-dom';
import { ArrowRight, Compass, MapPin } from 'lucide-react';
import { TN_FEATURED_DISTRICTS } from './homeContent';

const LocationDiscoverySection = ({ language, stats }) => {
  const isTa = language === 'ta';
  const topDistricts = Array.isArray(stats?.topDistricts) ? stats.topDistricts : [];

  const getDistrictCount = (statsKeys) => {
    const matched = topDistricts.filter((item) =>
      statsKeys.some((k) => item.district?.toLowerCase() === k.toLowerCase()),
    );
    return matched.reduce((sum, item) => sum + (Number(item.count) || 0), 0);
  };

  return (
    <section
      id="locations"
      className="border-b border-stone-200/80 bg-[#FAF8F4] px-4 py-14 sm:px-6 sm:py-18 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Sticky Editorial Left Column */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-primary-700 uppercase">
              <Compass className="h-4 w-4" />
              <span>{isTa ? 'இருப்பிடத் தேடல்' : 'Location-First Discovery'}</span>
            </div>

            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              {isTa
                ? 'தமிழ்நாட்டின் 38 மாவட்டங்களிலும் உள்ளூர் வேலைகள்'
                : 'Find work in your district, before looking far away.'}
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              {isTa
                ? 'சென்னை, கோயம்புத்தூர், திருப்பூர் முதல் ஓசூர், நாமக்கல் வரை — உங்கள் சொந்த ஊருக்கு அருகிலுள்ள வேலைகளைத் தேடுங்கள்.'
                : 'Daily commuting costs matter. Browse openings anchored around Tamil Nadu’s major commercial, textile, manufacturing, and transport hubs.'}
            </p>

            <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-5">
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                {isTa ? 'அனைத்து 38 மாவட்டங்கள்' : 'Complete State Coverage'}
              </p>
              <p className="mt-1.5 text-sm text-slate-700">
                {isTa
                  ? 'வேலூர், தஞ்சாவூர், தூத்துக்குடி, திண்டுக்கல், திருநெல்வேலி, கன்னியாகுமரி உட்பட அனைத்து மாவட்டங்களும் இணைக்கப்பட்டுள்ளன.'
                  : 'Including Vellore, Thanjavur, Thoothukudi, Tirunelveli, Dindigul, Karur, Villupuram & Kanniyakumari.'}
              </p>
              <Link
                to="/jobs"
                className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-primary-700 hover:text-primary-800"
              >
                {isTa ? 'அனைத்து மாவட்டங்களையும் பார்' : 'Explore all 38 TN districts'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* 9-District Interactive Hub Matrix */}
          <div className="grid gap-3.5 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-3">
            {TN_FEATURED_DISTRICTS.map((hub) => {
              const count = getDistrictCount(hub.statsKeys);
              return (
                <Link
                  key={hub.name}
                  to={`/jobs?${hub.query}`}
                  className="group flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#FAF8F4] text-slate-700 transition-colors group-hover:bg-primary-50 group-hover:text-primary-700">
                      <MapPin className="h-4.5 w-4.5" />
                    </span>
                    <span className="rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-bold tabular-nums text-slate-700">
                      {count > 0
                        ? isTa
                          ? `${count} வேலைகள்`
                          : `${count} ${count === 1 ? 'opening' : 'openings'}`
                        : isTa
                          ? 'வேலை பார்'
                          : 'View roles'}
                    </span>
                  </div>

                  <div className="mt-5">
                    <h3 className="text-base font-bold text-slate-950 transition-colors group-hover:text-primary-700">
                      {isTa ? hub.ta : hub.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      {isTa ? hub.sector.ta : hub.sector.en}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default LocationDiscoverySection;
