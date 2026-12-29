import { Link, useLocation } from 'react-router-dom';
import { Briefcase, MapPin } from 'lucide-react';
import { usePreferences } from '../../hooks/usePreferences';

const Footer = () => {
  const { pathname } = useLocation();
  const { language } = usePreferences();
  const isTa = language === 'ta';
  const hasBottomBarGap = pathname !== '/';

  return (
    <footer
      className={`border-t border-stone-200 bg-[#FAF8F4] text-slate-700 ${
        hasBottomBarGap ? 'pb-20 lg:pb-0' : ''
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 text-white">
                <Briefcase className="h-4 w-4" />
              </span>
              <span className="text-lg font-extrabold tracking-tight text-slate-950">
                HireMe
              </span>
              <span className="rounded bg-stone-200/80 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-slate-700 uppercase">
                TN
              </span>
            </Link>

            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
              {isTa
                ? 'தமிழ்நாட்டின் 38 மாவட்டங்களிலும் உள்ள உள்ளூர் பணியாளர்களையும் நம்பகமான நிறுவனங்களையும் நேரடியாக இணைக்கும் வேலைவாய்ப்பு தளம்.'
                : 'A direct local employment marketplace built for Tamil Nadu — connecting workers and local employers across all 38 districts.'}
            </p>

            <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-primary-600" />
              <span>
                {isTa
                  ? 'தமிழ்நாடு • சென்னை, கோவை, மதுரை, திருப்பூர் மற்றும் 38 மாவட்டங்கள்'
                  : 'Tamil Nadu • Serving all 38 districts'}
              </span>
            </p>
          </div>

          {/* Navigation Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="text-xs font-bold tracking-wider text-slate-950 uppercase">
                {isTa ? 'வேலை தேடுபவர்கள்' : 'Job Seekers'}
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                <li>
                  <Link to="/jobs" className="text-slate-600 transition-colors hover:text-primary-700">
                    {isTa ? 'அனைத்து வேலைகள்' : 'Browse Jobs'}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/jobs?fresher=true"
                    className="text-slate-600 transition-colors hover:text-primary-700"
                  >
                    {isTa ? 'Fresher வேலைகள்' : 'Fresher Roles'}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/jobs?walkIn=true"
                    className="text-slate-600 transition-colors hover:text-primary-700"
                  >
                    {isTa ? 'நேர்முகத் தேர்வு' : 'Walk-in Jobs'}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/register?role=candidate"
                    className="text-slate-600 transition-colors hover:text-primary-700"
                  >
                    {isTa ? 'வேலை தேடுபவர் பதிவு' : 'Create Profile'}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold tracking-wider text-slate-950 uppercase">
                {isTa ? 'நிறுவனங்கள்' : 'Employers'}
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                <li>
                  <Link
                    to="/register?role=company"
                    className="text-slate-600 transition-colors hover:text-primary-700"
                  >
                    {isTa ? 'நிறுவன பதிவு' : 'Register Employer'}
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="text-slate-600 transition-colors hover:text-primary-700">
                    {isTa ? 'நிறுவன உள்நுழைவு' : 'Employer Sign In'}
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="text-slate-600 transition-colors hover:text-primary-700">
                    {isTa ? 'ஆதரவு & உதவி' : 'Hiring Support'}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="text-xs font-bold tracking-wider text-slate-950 uppercase">
                {isTa ? 'தளம்' : 'Platform'}
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                <li>
                  <Link to="/about" className="text-slate-600 transition-colors hover:text-primary-700">
                    {isTa ? 'எங்களை பற்றி' : 'About HireMe'}
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="text-slate-600 transition-colors hover:text-primary-700">
                    {isTa ? 'தொடர்புக்கு' : 'Contact'}
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="text-slate-600 transition-colors hover:text-primary-700">
                    {isTa ? 'தனியுரிமை கொள்கை' : 'Privacy Policy'}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-stone-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} HireMe Tamil Nadu.{' '}
            {isTa ? 'அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.' : 'All rights reserved.'}
          </p>
          <p>
            {isTa
              ? 'தமிழ் & ஆங்கிலத்தில் கிடைக்கிறது'
              : 'Available in English & தமிழ்'}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
