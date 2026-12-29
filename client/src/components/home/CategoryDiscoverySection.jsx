import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { HOME_CATEGORIES } from './homeContent';

const CategoryDiscoverySection = ({ language, stats }) => {
  const isTa = language === 'ta';
  const byCategory = stats?.byCategory || {};

  return (
    <section className="border-b border-stone-200/80 bg-white px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.14em] text-primary-700 uppercase">
              {isTa ? 'துறை வாரியாகத் தேடுங்கள்' : 'Explore By Sector'}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              {isTa
                ? 'தமிழ்நாட்டின் முக்கிய வேலைப் பிரிவுகள்'
                : 'Everyday sectors driving local employment'}
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              {isTa
                ? 'உங்கள் அனுபவம் மற்றும் விருப்பத்திற்கேற்ற துறையைத் தேர்ந்தெடுத்து நேரடி வேலைகளைப் பாருங்கள்.'
                : 'Select a category to jump straight into active local openings suited to your trade or experience.'}
            </p>
          </div>

          <Link
            to="/jobs"
            className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-bold text-primary-700 transition-colors hover:text-primary-800 sm:self-auto"
          >
            {isTa ? 'அனைத்து வேலைகளையும் பார்' : 'View all openings'}
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Crisp Architectural 8-Tile Grid */}
        <div className="mt-9 grid gap-px overflow-hidden rounded-2xl border border-stone-200 bg-stone-200 sm:grid-cols-2 lg:grid-cols-4">
          {HOME_CATEGORIES.map((category) => {
            const Icon = category.icon;
            const liveCount = category.countKeys.reduce(
              (sum, key) => sum + (Number(byCategory[key]) || 0),
              0,
            );

            return (
              <Link
                key={category.id}
                to={`/jobs?${category.query}`}
                className="group flex min-h-37 flex-col justify-between bg-white p-5 transition-colors hover:bg-[#FAF8F4] sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${category.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary-700" />
                </div>

                <div className="mt-5">
                  <h3 className="text-base font-bold text-slate-950 transition-colors group-hover:text-primary-700">
                    {isTa ? category.title.ta : category.title.en}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {isTa ? category.examples.ta : category.examples.en}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 text-xs font-semibold tabular-nums text-slate-600">
                  {liveCount > 0
                    ? isTa
                      ? `${liveCount} நேரடி வேலைகள்`
                      : `${liveCount} open ${liveCount === 1 ? 'role' : 'roles'}`
                    : isTa
                      ? 'வாய்ப்புகளைப் பார்'
                      : 'Browse sector'}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CategoryDiscoverySection;
