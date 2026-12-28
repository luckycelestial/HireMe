export const WEB_TRANSLATIONS = {
  en: {
    findJobs: 'Find Jobs',
    heroTitlePrefix: 'Find Your Perfect',
    heroTitleAccent: 'Tamil Nadu Job',
    heroSubtitle:
      'Connect with local employers across all 38 districts — IT, manufacturing, delivery, retail, skilled trades & fresher roles.',
    searchPlaceholder: 'Job title, skill, or cbe / chn',
    locationPlaceholder: 'District or city (e.g. Chennai, cbe)',
    searchJobs: 'Search Jobs',
    quickFilters: 'Quick Filters',
    fresherJobs: 'Fresher Jobs',
    tenthTwelfth: '10th / 12th Pass',
    itiDiploma: 'ITI / Diploma',
    partTime: 'Part Time',
    browseDistricts: 'Browse by Tamil Nadu District',
    viewAllDistricts: 'All Districts',
    exploreCategories: 'Explore by Job Category',
    exploreCategoriesSub: 'Local opportunities across Tamil Nadu',
    featuredJobs: 'Featured Opportunities',
    featuredJobsSub: 'Explore hand-picked positions from active employers',
    viewAllJobs: 'View All Jobs',
    howItWorks: 'How It Works',
    filters: 'Filters',
    clearAll: 'Clear all',
  },
  ta: {
    findJobs: 'வேலைகள் தேடு',
    heroTitlePrefix: 'உங்கள் தகுதிக்கு ஏற்ற',
    heroTitleAccent: 'தமிழ்நாடு வேலைகள்',
    heroSubtitle:
      '38 மாவட்டங்களிலும் உள்ள உள்ளூர் வேலைவாய்ப்புகள் — ஐடி, தொழிற்சாலை, டெலிவரி, விற்பனை, தொழில்நுட்பம் & புதியவர்கள்.',
    searchPlaceholder: 'வேலை, திறன் அல்லது cbe / chn',
    locationPlaceholder: 'மாவட்டம் அல்லது நகரம் (எ.கா. சென்னை)',
    searchJobs: 'வேலை தேடு',
    quickFilters: 'விரைவு வடிகட்டி',
    fresherJobs: 'அனுபவமற்றோர் (Fresher)',
    tenthTwelfth: '10th / 12th தேர்ச்சி',
    itiDiploma: 'ITI / டிப்ளமோ',
    partTime: 'பகுதி நேர வேலை',
    browseDistricts: 'தமிழ்நாடு மாவட்ட வாரியான வேலைகள்',
    viewAllDistricts: 'அனைத்து மாவட்டங்கள்',
    exploreCategories: 'வேலை பிரிவுகள்',
    exploreCategoriesSub: 'தமிழ்நாடு முழுவதும் உள்ள உள்ளூர் வாய்ப்புகள்',
    featuredJobs: 'சிறப்பு வேலை வாய்ப்புகள்',
    featuredJobsSub: 'முன்னணி நிறுவனங்களின் சமீபத்திய வேலைகள்',
    viewAllJobs: 'அனைத்து வேலைகளையும் பார்',
    howItWorks: 'எப்படி செயல்படுகிறது',
    filters: 'வடிகட்டி',
    clearAll: 'அனைத்தையும் அழி',
  },
};

export const useT = (language) => {
  const dict = WEB_TRANSLATIONS[language] || WEB_TRANSLATIONS.en;
  return (key) => dict[key] || WEB_TRANSLATIONS.en[key] || key;
};
