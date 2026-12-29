import { useEffect, useState } from 'react';
import { getAllJobs, getJobStats, getJobTeasers } from '../../api/jobService';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import HeroSection from '../../components/home/HeroSection';
import CategoryDiscoverySection from '../../components/home/CategoryDiscoverySection';
import LocationDiscoverySection from '../../components/home/LocationDiscoverySection';
import FeaturedJobsSection from '../../components/home/FeaturedJobsSection';
import MarketplaceSidesSection from '../../components/home/MarketplaceSidesSection';
import TrustAndMissionSection from '../../components/home/TrustAndMissionSection';
import FinalCtaSection from '../../components/home/FinalCtaSection';

const AboutPage = () => {
  const { language } = usePreferences();
  const { isAuthenticated } = useAuth();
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

  return (
    <div className="bg-white text-slate-900">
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
      <FinalCtaSection language={language} />
    </div>
  );
};

export default AboutPage;
