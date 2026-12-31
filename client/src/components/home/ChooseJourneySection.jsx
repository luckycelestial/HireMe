import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Building2, MapPin, PhoneCall, Users } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const ChooseJourneySection = ({ language }) => {
  const { isCompany } = useAuth();
  const isTa = language === 'ta';

  return (
    <section className="border-t border-[#E5DACA] bg-[#FAF6EE] px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
          {/* Left Card — JOB SEEKERS */}
          <div className="group flex flex-col justify-between rounded-2xl border border-[#E5DACA] bg-[#FFFDF9] p-7 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#9E1B24]/35 hover:shadow-md sm:p-9">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-bold tracking-[0.14em] text-[#9E1B24] uppercase">
                  {isTa ? 'வேலை தேடுபவர்களுக்கு' : 'JOB SEEKERS'}
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F9EAEB] text-[#9E1B24]">
                  <Briefcase className="h-5 w-5" />
                </span>
              </div>

              <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-[#2B140A] sm:text-3xl">
                {isTa
                  ? 'உங்கள் அடுத்த வேலை வாய்ப்பைத் தேடுகிறீர்களா?'
                  : 'Looking for your next opportunity?'}
              </h2>

              <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#664939] sm:text-base">
                {isTa
                  ? 'உங்கள் ஊருக்கு அருகிலுள்ள வேலைகளைத் தேடுங்கள், வாய்ப்புகளைப் பாருங்கள், நிறுவனங்களுடன் நேரடியாக இணையுங்கள்.'
                  : 'Discover local jobs, explore opportunities near you and connect directly with employers.'}
              </p>

              <div className="mt-6 flex flex-wrap gap-4 border-t border-[#EFE7DC] pt-5 text-xs font-semibold text-[#523324]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#9E1B24]" />
                  {isTa ? '38 மாவட்ட வேலைகள்' : '38 TN Districts'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <PhoneCall className="h-3.5 w-3.5 text-[#2F7A4D]" />
                  {isTa ? 'நேரடி அழைப்பு & WhatsApp' : 'Direct Call & WhatsApp'}
                </span>
              </div>
            </div>

            <div className="mt-7">
              <Link
                to="/jobs"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#9E1B24] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#87161E]"
              >
                <span>{isTa ? 'வேலைகளைப் பார்' : 'Explore Jobs'}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>

          {/* Right Card — EMPLOYERS */}
          <div className="group flex flex-col justify-between rounded-2xl border border-[#3D1E10] bg-[#2B140A] p-7 text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-9">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-bold tracking-[0.14em] text-[#E7A7AD] uppercase">
                  {isTa ? 'நிறுவனங்களுக்கு' : 'EMPLOYERS'}
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#F3D2D5]">
                  <Building2 className="h-5 w-5" />
                </span>
              </div>

              <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {isTa
                  ? 'சரியான பணியாளர்களைத் தேடுகிறீர்களா?'
                  : 'Looking for the right people?'}
              </h2>

              <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#E5DACA] sm:text-base">
                {isTa
                  ? 'சிக்கலான நடைமுறைகள் இன்றி உங்கள் மாவட்டத்திலேயே திறமையான மற்றும் நம்பகமான பணியாளர்களைக் கண்டறியுங்கள்.'
                  : 'Find skilled and dependable workers in your district without complicated hiring processes.'}
              </p>

              <div className="mt-6 flex flex-wrap gap-4 border-t border-white/12 pt-5 text-xs font-semibold text-[#EFE7DC]">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[#E7A7AD]" />
                  {isTa ? 'உள்ளூர் விண்ணப்பதாரர்கள்' : 'Local Workforce Reach'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <PhoneCall className="h-3.5 w-3.5 text-[#A7F3D0]" />
                  {isTa ? 'வேகமான தேர்வு' : 'Fast Candidate Contact'}
                </span>
              </div>
            </div>

            <div className="mt-7">
              <Link
                to={isCompany ? '/company/jobs/create' : '/register?role=company'}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#FAF6EE] px-6 py-3 text-sm font-bold text-[#2B140A] transition-colors hover:bg-white"
              >
                <span>{isTa ? 'ஆட்சேர்ப்பு தொடங்கு' : 'Start Hiring'}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ChooseJourneySection;
