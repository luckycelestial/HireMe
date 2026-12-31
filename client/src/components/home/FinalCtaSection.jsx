import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Search } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const FinalCtaSection = ({ language }) => {
  const { isCompany } = useAuth();
  const isTa = language === 'ta';

  return (
    <section className="border-t border-[#E5DACA] bg-[#FFFDF9] px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
      <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl border border-[#3D1E10] bg-[#2B140A] px-6 py-10 text-white shadow-xl sm:px-12 sm:py-14">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <p className="text-xs font-bold tracking-[0.14em] text-[#E7A7AD] uppercase">
              {isTa ? 'இப்போதே தொடங்குங்கள்' : 'Get Started With ThiranJobs'}
            </p>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              {isTa
                ? 'உங்கள் அடுத்த வாய்ப்பு இங்கிருந்து தொடங்குகிறது.'
                : 'Your next opportunity starts here.'}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#E5DACA] sm:text-base">
              {isTa
                ? 'வேலை தேடினாலும் சரி, பணியாளர்களைத் தேடினாலும் சரி — ThiranJobs உள்ளூர் வாய்ப்புகளை உங்கள் அருகே கொண்டு வருகிறது.'
                : "Whether you're looking for work or looking for workers, Thiran brings local opportunities closer."}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:shrink-0">
            <Link
              to="/jobs"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#9E1B24] px-6 py-3 text-sm font-bold whitespace-nowrap text-white transition-colors hover:bg-[#87161E]"
            >
              <Search className="h-4 w-4" />
              <span>{isTa ? 'வேலை தேடு' : 'Find a Job'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to={isCompany ? '/company/jobs/create' : '/register?role=company'}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#FAF6EE] px-6 py-3 text-sm font-bold whitespace-nowrap text-[#2B140A] transition-colors hover:bg-white"
            >
              <Building2 className="h-4 w-4 text-[#9E1B24]" />
              <span>{isTa ? 'பணியாளர் தேடு' : 'Hire Someone'}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FinalCtaSection;
