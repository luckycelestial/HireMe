import { useEffect, useState } from 'react';
import { getAllJobs, getJobStats } from '../../api/jobService';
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
  const [stats, setStats] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadHomepageData = async () => {
      const [statsResult, jobsResult] = await Promise.allSettled([
        getJobStats(),
        getAllJobs({ limit: 6, sort: 'newest' }),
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
  }, []);

  return (
    <div className="bg-white text-slate-900">
      <HeroSection language={language} stats={stats} spotlightJob={jobs[0] || null} />
      <CategoryDiscoverySection language={language} stats={stats} />
      <LocationDiscoverySection language={language} stats={stats} />
      <FeaturedJobsSection language={language} jobs={jobs} loading={jobsLoading} />
      <MarketplaceSidesSection language={language} />
      <TrustAndMissionSection language={language} stats={stats} />
      <FinalCtaSection language={language} />
    </div>
  );
};

export default AboutPage;
