import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, MapPin, PhoneCall, Users } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const STEPS = [
  {
    num: '01',
    titleEn: 'POST A JOB',
    titleTa: 'வேலை பதிவிடவும்',
    descEn: 'Create a vacancy with your requirements, salary and location.',
    descTa: 'தகுதி, சம்பளம் மற்றும் ஊர் விவரங்களுடன் வேலை அறிவிப்பை உருவாக்குங்கள்.',
  },
  {
    num: '02',
    titleEn: 'CONNECT WITH CANDIDATES',
    titleTa: 'விண்ணப்பதாரர்களைப் பாருங்கள்',
    descEn: 'Receive applications and discover suitable workers.',
    descTa: 'விண்ணப்பங்களைப் பெற்று பொருத்தமான பணியாளர்களைக் கண்டறியுங்கள்.',
  },
  {
    num: '03',
    titleEn: 'HIRE WITH CONFIDENCE',
    titleTa: 'நம்பிக்கையுடன் தேர்ந்தெடுக்கவும்',
    descEn: 'Contact candidates and fill your vacancies.',
    descTa: 'விண்ணப்பதாரர்களிடம் நேரடியாகப் பேசி காலிப்பணியிடங்களை நிரப்புங்கள்.',
  },
];

const PREVIEW_APPLICANTS = [
  { initials: 'KS', role: 'Showroom Sales', area: 'T. Nagar, Chennai', stage: 'Shortlisted', tone: 'bg-[#F9EAEB] text-[#9E1B24]' },
  { initials: 'MR', role: 'CNC Operator', area: 'Peelamedu, Coimbatore', stage: 'Reviewed', tone: 'bg-[#EFF6F0] text-[#2F7A4D]' },
  { initials: 'PA', role: 'Delivery Partner', area: 'RS Puram, Coimbatore', stage: 'Pending', tone: 'bg-[#FDF5E6] text-[#995C0C]' },
];

const HiringSimplerSection = ({ language }) => {
  const { isCompany } = useAuth();
  const isTa = language === 'ta';

  return (
    <section className="border-t border-[#E5DACA] bg-[#FAF6EE] px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left — 3-Step Hiring Flow */}
          <div className="lg:col-span-6">
            <p className="text-xs font-bold tracking-[0.14em] text-[#9E1B24] uppercase">
              {isTa ? 'நிறுவனங்களுக்கு' : 'Hiring Made Simpler'}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#2B140A] sm:text-3xl">
              {isTa
                ? 'உங்கள் நிறுவனத்திற்குச் சரியான பணியாளர்களைக் கண்டறியுங்கள்.'
                : 'Find the right people for your business.'}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#664939] sm:text-base">
              {isTa
                ? 'உள்ளூர் திறமையாளர்களுடன் இணைந்து ஆட்சேர்ப்பு முறையை எளிதாக்குங்கள்.'
                : 'Connect with local talent and simplify your hiring process.'}
            </p>

            <ol className="mt-8 space-y-5">
              {STEPS.map((step) => (
                <li
                  key={step.num}
                  className="flex gap-4 border-b border-[#E5DACA] pb-5 last:border-b-0 last:pb-0"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2B140A] text-xs font-extrabold text-white tabular-nums">
                    {step.num}
                  </span>
                  <div>
                    <h3 className="text-xs font-extrabold tracking-wider text-[#9E1B24] uppercase">
                      {isTa ? step.titleTa : step.titleEn}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-[#3D1E10]">
                      {isTa ? step.descTa : step.descEn}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-8">
              <Link
                to={isCompany ? '/company/jobs/create' : '/register?role=company'}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#9E1B24] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#87161E]"
              >
                <span>{isTa ? 'வேலை பதிவிடு' : 'Post a Job'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right — Employer Dashboard Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-[#DFD3C0] bg-[#FFFDF9] p-5 shadow-[0_20px_44px_-18px_rgba(43,20,10,0.16)] sm:p-7">
              <div className="flex items-center justify-between border-b border-[#EFE7DC] pb-4">
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-[#856B59] uppercase">
                    {isTa ? 'நிறுவனப் பலகை மாதிரி' : 'Employer Workspace Preview'}
                  </p>
                  <p className="mt-0.5 text-base font-extrabold text-[#2B140A]">
                    {isTa ? 'விண்ணப்பதாரர் மேலாண்மை' : 'Applicant Pipeline'}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFF6F0] px-2.5 py-1 text-xs font-bold text-[#2F7A4D]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isTa ? 'நேரடி' : 'Active'}
                </span>
              </div>

              {/* Pipeline summary bar */}
              <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-[#EFE7DC] bg-[#FAF6EE] p-3">
                  <p className="text-[11px] font-bold text-[#856B59] uppercase">
                    {isTa ? 'புதியவை' : 'Pending'}
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-[#995C0C]">
                    {isTa ? 'ஆய்வு' : 'To Review'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#EFE7DC] bg-[#FAF6EE] p-3">
                  <p className="text-[11px] font-bold text-[#856B59] uppercase">
                    {isTa ? 'பரிசீலனை' : 'Reviewed'}
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-[#2F7A4D]">
                    {isTa ? 'தகுதி' : 'Matched'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#EFE7DC] bg-[#FAF6EE] p-3">
                  <p className="text-[11px] font-bold text-[#856B59] uppercase">
                    {isTa ? 'தேர்வு' : 'Shortlisted'}
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-[#9E1B24]">
                    {isTa ? 'அழைப்பு' : 'Ready to Call'}
                  </p>
                </div>
              </div>

              {/* Sample applicant rows */}
              <div className="mt-4 space-y-2.5">
                {PREVIEW_APPLICANTS.map((row) => (
                  <div
                    key={row.initials}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#EFE7DC] bg-[#FFFDF9] p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F4EDE2] text-xs font-extrabold text-[#3D1E10]">
                        {row.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#2B140A]">{row.role}</p>
                        <p className="inline-flex items-center gap-1 truncate text-xs text-[#856B59]">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span>{row.area}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${row.tone}`}>
                        {row.stage}
                      </span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#2F7A4D] text-white">
                        <PhoneCall className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#EFE7DC] pt-3 text-xs text-[#664939]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Users className="h-3.5 w-3.5 text-[#9E1B24]" />
                  {isTa
                    ? 'விண்ணப்பதாரர்களை ஒரே இடத்தில் நிர்வகிக்கவும்'
                    : 'Manage openings and applicants in one clean dashboard'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HiringSimplerSection;
