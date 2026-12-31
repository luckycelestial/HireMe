import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getAllJobs, getJobStats, getJobTeasers } from '../../api/jobService';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import HeroSection from '../../components/home/HeroSection';
import CategoryDiscoverySection from '../../components/home/CategoryDiscoverySection';
import LocationDiscoverySection from '../../components/home/LocationDiscoverySection';
import FeaturedJobsSection from '../../components/home/FeaturedJobsSection';
import MarketplaceSidesSection from '../../components/home/MarketplaceSidesSection';
import TrustAndMissionSection from '../../components/home/TrustAndMissionSection';
import PricingPlansSection from '../../components/home/PricingPlansSection';
import FinalCtaSection from '../../components/home/FinalCtaSection';

const AboutPage = () => {
  const { language, setLanguage } = usePreferences();
  const { isAuthenticated } = useAuth();
  const [showLangPrompt, setShowLangPrompt] = useState(
    () => typeof window !== 'undefined' && !localStorage.getItem('jb_lang'),
  );
  const [stats, setStats] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadHomepageData = async () => {
      const jobsPromise = isAuthenticated
        ? getAllJobs({ limit: 6, sort: 'newest' })
        : getJobTeasers({ limit: 6 });

      const [statsResult, jobsResult] = await Promise.allSettled([
        getJobStats(),
        jobsPromise,
      ]);

      if (!active) return;

      if (statsResult.status === 'fulfilled') {
        setStats(statsResult.value?.data || null);
      }

      if (jobsResult.status === 'fulfilled') {
        setJobs(Array.isArray(jobsResult.value?.data) ? jobsResult.value.data : []);
      }

      setJobsLoading(false);
    };

    loadHomepageData();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const chooseLanguage = (lang) => {
    setLanguage(lang);
    setShowLangPrompt(false);
  };

  return (
    <div className="bg-white text-slate-900">
      {showLangPrompt &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="landing-lang-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B140A]/55 p-4"
          >
            <div className="clay-card w-full max-w-md p-7 text-center">
              <p className="text-xs font-bold tracking-wider text-[#9E1B24] uppercase">
                ThiranJobs Tamil Nadu
              </p>
              <h2
                id="landing-lang-title"
                className="mt-2 text-xl font-extrabold text-[#3D1E10]"
              >
                உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்
              </h2>
              <p className="mt-1 text-sm font-medium text-[#664939]">
                Choose your preferred language to continue
              </p>
              <div className="mt-6 grid grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => chooseLanguage('ta')}
                  className="clay-btn-primary py-3.5 text-base font-bold"
                >
                  தமிழ்
                  <span className="mt-0.5 block text-xs font-medium opacity-90">Tamil</span>
                </button>
                <button
                  type="button"
                  onClick={() => chooseLanguage('en')}
                  className="clay-btn-cream py-3.5 text-base font-bold"
                >
                  English
                  <span className="mt-0.5 block text-xs font-medium text-[#664939]">ஆங்கிலம்</span>
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
      <HeroSection
        language={language}
        stats={stats}
        spotlightJob={isAuthenticated ? jobs[0] || null : null}
      />
      <CategoryDiscoverySection language={language} stats={stats} />
      <LocationDiscoverySection language={language} stats={stats} />
      <FeaturedJobsSection
        language={language}
        jobs={jobs}
        loading={jobsLoading}
        isTeaser={!isAuthenticated}
      />
      <MarketplaceSidesSection language={language} />
      <TrustAndMissionSection language={language} stats={stats} />
      <PricingPlansSection language={language} />
      <FinalCtaSection language={language} />
    </div>
  );
};

export default AboutPage;
