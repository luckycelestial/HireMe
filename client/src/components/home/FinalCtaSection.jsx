import { Link } from 'react-router-dom';
import { ArrowRight, Building2, UserPlus } from 'lucide-react';

const FinalCtaSection = ({ language }) => {
  const isTa = language === 'ta';

  return (
    <section className="bg-white px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
      <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 px-6 py-10 text-white shadow-xl sm:px-12 sm:py-14">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <p className="text-xs font-bold tracking-[0.14em] text-blue-300 uppercase">
              {isTa ? 'இப்போதே தொடங்குங்கள்' : 'Get Started With ThiranJobs'}
            </p>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              {isTa
                ? 'உங்கள் அடுத்த உள்ளூர் வேலையைத் தேடுங்கள் அல்லது புதிய பணியாளரைச் சேருங்கள்.'
                : 'Ready to find nearby work or hire in your district?'}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              {isTa
                ? 'தற்போது உள்ள வேலைகளைப் பார்வையிடுங்கள், அல்லது வேலை தேடுபவர் / நிறுவனமாக இலவச கணக்கு தொடங்குங்கள்.'
                : 'Browse active Tamil Nadu listings right away, create a job seeker profile without a CV, or publish openings as an employer.'}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:shrink-0 lg:flex-nowrap lg:justify-end">
            <Link
              to="/jobs"
              className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-primary-500"
            >
              {isTa ? 'வேலைகளைப் பார்' : 'Explore Jobs'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/register?role=candidate"
              className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-white px-4.5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-stone-100"
            >
              <UserPlus className="h-4 w-4" />
              {isTa ? 'வேலை தேடுபவராக பதிவு செய்' : 'Register as Job Seeker'}
            </Link>
            <Link
              to="/register?role=company"
              className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-700 bg-slate-900 px-4.5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-800"
            >
              <Building2 className="h-4 w-4" />
              {isTa ? 'நிறுவனமாக பதிவு செய்' : 'Register as Employer'}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FinalCtaSection;
