import { Link, useLocation } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { usePreferences } from '../../hooks/usePreferences';
import BrandLogo from '../common/BrandLogo';

const Footer = () => {
  const { language } = usePreferences();
  const { pathname } = useLocation();
  const isTa = language === 'ta';

  return (
    <footer
      className={`border-t border-stone-200 bg-[#FAF6EE] text-[#664939] ${
        pathname === '/' ? '' : 'pb-16 lg:pb-0'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <BrandLogo to="/" variant="footer" />

            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#664939]">
              {isTa
                ? 'தமிழ்நாட்டின் 38 மாவட்டங்களிலும் உள்ள உள்ளூர் பணியாளர்களையும் நம்பகமான நிறுவனங்களையும் நேரடியாக இணைக்கும் வேலைவாய்ப்பு தளம்.'
                : 'A direct local employment marketplace built for Tamil Nadu — connecting workers and local employers across all 38 districts.'}
            </p>

            <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#856B59]">
              <MapPin className="h-3.5 w-3.5 text-[#9E1B24]" />
              <span>
                {isTa
                  ? 'தமிழ்நாடு • 38 மாவட்டங்கள்'
                  : 'Tamil Nadu • Serving all 38 districts'}
              </span>
            </p>
          </div>

          {/* 4 Structured Link Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            <div>
              <h3 className="text-xs font-bold tracking-wider text-[#2B140A] uppercase">
                {isTa ? 'வேலை தேடுபவர்கள்' : 'Job Seekers'}
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                <li>
                  <Link to="/jobs" className="transition-colors hover:text-[#9E1B24]">
                    {isTa ? 'வேலைகள் பார்' : 'Explore Jobs'}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/jobs?fresher=true"
                    className="transition-colors hover:text-[#9E1B24]"
                  >
                    {isTa ? 'Fresher வேலைகள்' : 'Fresher Roles'}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/register?role=candidate"
                    className="transition-colors hover:text-[#9E1B24]"
                  >
                    {isTa ? 'கணக்கு தொடங்கு' : 'Create Profile'}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold tracking-wider text-[#2B140A] uppercase">
                {isTa ? 'நிறுவனங்கள்' : 'Employers'}
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                <li>
                  <Link
                    to="/register?role=company"
                    className="transition-colors hover:text-[#9E1B24]"
                  >
                    {isTa ? 'வேலை பதிவிடு' : 'Post a Job'}
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="transition-colors hover:text-[#9E1B24]">
                    {isTa ? 'நிறுவன உள்நுழைவு' : 'Employer Sign In'}
                  </Link>
                </li>
                <li>
                  <a href="/#plans" className="transition-colors hover:text-[#9E1B24]">
                    {isTa ? 'விளம்பரத் திட்டங்கள்' : 'Employer Pricing'}
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold tracking-wider text-[#2B140A] uppercase">
                {isTa ? 'நிறுவனம்' : 'Company'}
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                <li>
                  <Link to="/about" className="transition-colors hover:text-[#9E1B24]">
                    {isTa ? 'எங்களை பற்றி' : 'About ThiranJobs'}
                  </Link>
                </li>
                <li>
                  <a href="/#locations" className="transition-colors hover:text-[#9E1B24]">
                    {isTa ? 'மாவட்டங்கள்' : 'Districts'}
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold tracking-wider text-[#2B140A] uppercase">
                {isTa ? 'ஆதரவு & சட்டம்' : 'Support & Legal'}
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                <li>
                  <Link to="/contact" className="transition-colors hover:text-[#9E1B24]">
                    {isTa ? 'தொடர்புக்கு' : 'Contact Support'}
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="transition-colors hover:text-[#9E1B24]">
                    {isTa ? 'தனியுரிமை கொள்கை' : 'Privacy Policy'}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#E5DACA] pt-6 text-xs text-[#856B59] sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} ThiranJobs Tamil Nadu.{' '}
            {isTa ? 'அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.' : 'All rights reserved.'}
          </p>
          <p>{isTa ? 'தமிழ் & ஆங்கிலத்தில் கிடைக்கிறது' : 'Available in English & தமிழ்'}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
