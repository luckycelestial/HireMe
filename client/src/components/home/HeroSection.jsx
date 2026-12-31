import { Link } from 'react-router-dom';
import { Briefcase, Search } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import heroClay3d from '../../assets/hero-clay-3d.jpg';

const HeroSection = ({ language }) => {
  const { isCompany } = useAuth();
  const isTa = language === 'ta';

  return (
    <section className="relative flex min-h-[100dvh] items-center overflow-hidden bg-[#F5EFE6]">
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

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pt-28 pb-16 sm:px-6 sm:pt-32 sm:pb-20 lg:px-8 lg:pt-36 lg:pb-24">
        <div className="max-w-2xl">
          <h1 className="text-[2.6rem] leading-[1.03] font-extrabold tracking-tight text-[#2B140A] sm:text-[3.75rem] lg:text-[4.35rem]">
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

          <p className="mt-4 max-w-lg text-base leading-relaxed font-normal text-[#664939]/90 sm:text-lg">
            {isTa
              ? 'உங்கள் ஊருக்கு அருகில் நேரடி வேலை — அல்லது நம்பகமான பணியாளர்களைத் தேடுங்கள்.'
              : 'Find real work near your town — or hire trusted local staff in minutes.'}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <Link
              to="/jobs"
              className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-[#9E1B24] px-7 py-3.5 text-sm font-bold text-white shadow-[0_18px_36px_-10px_rgba(158,27,36,0.55)] transition-all hover:scale-[1.02] hover:bg-[#87161E] active:scale-[0.98] sm:text-base"
            >
              <Search className="h-4.5 w-4.5" />
              <span>{isTa ? 'வேலை தேடு' : 'Search Jobs'}</span>
            </Link>

            <Link
              to={isCompany ? '/company/jobs/create' : '/register?role=company'}
              className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-[#E5DACA] bg-white px-7 py-3.5 text-sm font-bold text-[#2B140A] shadow-[0_18px_36px_-12px_rgba(61,30,16,0.18)] transition-all hover:scale-[1.02] hover:bg-[#FAF6EE] active:scale-[0.98] sm:text-base"
            >
              <Briefcase className="h-4.5 w-4.5 text-[#9E1B24]" />
              <span>{isTa ? 'வேலை பதிவிடு' : 'Post Jobs'}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
