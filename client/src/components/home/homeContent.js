import {
  Truck,
  Factory,
  Store,
  Cpu,
  Briefcase,
  UtensilsCrossed,
  Stethoscope,
  HardHat,
  ShieldCheck,
  IndianRupee,
  PhoneCall,
  FileCheck2,
  Languages,
} from 'lucide-react';

export const HOME_CATEGORIES = [
  {
    id: 'delivery-logistics',
    query: 'category=delivery-logistics',
    countKeys: ['delivery-logistics'],
    icon: Truck,
    title: { en: 'Delivery & Logistics', ta: 'டெலிவரி & லாஜிஸ்டிக்ஸ்' },
    examples: {
      en: 'Riders, hub loaders, fleet & courier dispatch',
      ta: 'டெலிவரி, ஓட்டுநர் & கிடங்கு வேலைகள்',
    },
    accent: 'text-blue-700 bg-blue-50 border-blue-100',
  },
  {
    id: 'manufacturing',
    query: 'category=manufacturing',
    countKeys: ['manufacturing'],
    icon: Factory,
    title: { en: 'Manufacturing & Factory', ta: 'தொழிற்சாலை & உற்பத்தி' },
    examples: {
      en: 'Machine operators, assembly, textile & helpers',
      ta: 'இயந்திர ஆபரேட்டர், ஜவுளி & தொழிற்சாலை',
    },
    accent: 'text-amber-700 bg-amber-50 border-amber-100',
  },
  {
    id: 'retail-sales',
    query: 'category=retail-sales',
    countKeys: ['retail-sales'],
    icon: Store,
    title: { en: 'Showroom & Retail', ta: 'ஷோரூம் & விற்பனை' },
    examples: {
      en: 'Sales executives, cashiers, billing & counters',
      ta: 'விற்பனையாளர், பில்லிங் & ஷோரூம் பணி',
    },
    accent: 'text-emerald-700 bg-emerald-50 border-emerald-100',
  },
  {
    id: 'it-technical',
    query: 'category=it-software',
    countKeys: ['it-software'],
    icon: Cpu,
    title: { en: 'IT & Technical', ta: 'IT & தொழில்நுட்பம்' },
    examples: {
      en: 'System support, CCTV, lab & software roles',
      ta: 'கணினி ஆதரவு, தொழில்நுட்ப & மென்பொருள் பணி',
    },
    accent: 'text-indigo-700 bg-indigo-50 border-indigo-100',
  },
  {
    id: 'office-admin',
    query: 'category=office-admin',
    countKeys: ['office-admin'],
    icon: Briefcase,
    title: { en: 'Office & Administration', ta: 'அலுவலகம் & கணக்கு' },
    examples: {
      en: 'Accounts, front desk, Tally & back office',
      ta: 'கணக்கு, வரவேற்பு & அலுவலக உதவியாளர்',
    },
    accent: 'text-slate-700 bg-slate-100 border-slate-200',
  },
  {
    id: 'hospitality',
    query: 'category=hospitality',
    countKeys: ['hospitality'],
    icon: UtensilsCrossed,
    title: { en: 'Hospitality', ta: 'உணவகம் & விருந்தோம்பல்' },
    examples: {
      en: 'Kitchen staff, stewards, housekeeping & hotels',
      ta: 'சமையல், ஹோட்டல் சேவை & பராமரிப்பு',
    },
    accent: 'text-orange-700 bg-orange-50 border-orange-100',
  },
  {
    id: 'healthcare',
    query: 'category=healthcare',
    countKeys: ['healthcare'],
    icon: Stethoscope,
    title: { en: 'Healthcare', ta: 'மருத்துவம் & கிளினிக்' },
    examples: {
      en: 'Pharmacy assistants, clinic reception & care staff',
      ta: 'மருந்தகம், கிளினிக் உதவியாளர் & செவிலியர்',
    },
    accent: 'text-rose-700 bg-rose-50 border-rose-100',
  },
  {
    id: 'construction-trades',
    query: 'category=construction,skilled-trades',
    countKeys: ['construction', 'skilled-trades'],
    icon: HardHat,
    title: { en: 'Construction & Skilled Trades', ta: 'கட்டுமானம் & கைத்தொழில்' },
    examples: {
      en: 'Electricians, plumbers, welders & site technicians',
      ta: 'எலக்ட்ரீஷியன், பிளம்பர், வெல்டர் & கட்டுமானம்',
    },
    accent: 'text-teal-700 bg-teal-50 border-teal-100',
  },
];

export const TN_FEATURED_DISTRICTS = [
  {
    name: 'Chennai',
    ta: 'சென்னை',
    sector: { en: 'Showrooms, Logistics & Office Hubs', ta: 'ஷோரூம், டெலிவரி & அலுவலகம்' },
    statsKeys: ['Chennai'],
    query: 'district=Chennai',
  },
  {
    name: 'Coimbatore',
    ta: 'கோயம்புத்தூர்',
    sector: { en: 'Manufacturing, CNC & Engineering', ta: 'உற்பத்தி, CNC & பொறியியல்' },
    statsKeys: ['Coimbatore'],
    query: 'district=Coimbatore',
  },
  {
    name: 'Salem',
    ta: 'சேலம்',
    sector: { en: 'Steel, Textiles & Distribution', ta: 'இரும்பு, ஜவுளி & விநியோகம்' },
    statsKeys: ['Salem'],
    query: 'district=Salem',
  },
  {
    name: 'Tiruppur',
    ta: 'திருப்பூர்',
    sector: { en: 'Apparel, Garments & Export Units', ta: 'ஆடை உற்பத்தி & ஏற்றுமதி' },
    statsKeys: ['Tiruppur'],
    query: 'district=Tiruppur',
  },
  {
    name: 'Erode',
    ta: 'ஈரோடு',
    sector: { en: 'Textiles, Retail & Agro Trade', ta: 'ஜவுளி, வர்த்தகம் & விற்பனை' },
    statsKeys: ['Erode'],
    query: 'district=Erode',
  },
  {
    name: 'Madurai',
    ta: 'மதுரை',
    sector: { en: 'Retail Showrooms & Healthcare', ta: 'விற்பனையகம் & மருத்துவம்' },
    statsKeys: ['Madurai'],
    query: 'district=Madurai',
  },
  {
    name: 'Tiruchirappalli',
    ta: 'திருச்சிராப்பள்ளி',
    sector: { en: 'Fabrication, Energy & Transit', ta: 'தொழில்நுட்பம் & போக்குவரத்து' },
    statsKeys: ['Tiruchirappalli', 'Trichy'],
    query: 'district=Tiruchirappalli',
  },
  {
    name: 'Namakkal',
    ta: 'நாமக்கல்',
    sector: { en: 'Fleet Operations, Transport & Poultry', ta: 'போக்குவரத்து & லாரி சேவை' },
    statsKeys: ['Namakkal'],
    query: 'district=Namakkal',
  },
  {
    name: 'Hosur',
    ta: 'ஓசூர்',
    sector: { en: 'EV Auto, Electronics & Assembly', ta: 'ஆட்டோமொபைல் & எலக்ட்ரானிக்ஸ்' },
    statsKeys: ['Hosur / Krishnagiri', 'Hosur', 'Krishnagiri'],
    query: 'location=Hosur',
  },
];

export const SEEKER_POINTS = {
  en: [
    {
      title: 'Find nearby work first',
      detail: 'Search by town, industrial area, or district across all 38 districts.',
    },
    {
      title: 'Verified local employers',
      detail: 'Spot reviewed showrooms, workshops, and registered companies immediately.',
    },
    {
      title: 'Salary & eligibility upfront',
      detail: 'See monthly pay range, shift timings, qualification, and perks before applying.',
    },
    {
      title: 'Direct owner contact',
      detail: 'Reach HR or shop owners directly by phone or WhatsApp without waiting.',
    },
    {
      title: 'No complicated CV required',
      detail: 'Apply using basic details — designed for blue-collar and first-time applicants.',
    },
  ],
  ta: [
    {
      title: 'உங்கள் ஊருக்கு அருகில் வேலை',
      detail: '38 மாவட்டங்களிலும் நகரம் மற்றும் பகுதி வாரியாக வேலை தேடுங்கள்.',
    },
    {
      title: 'சரிபார்க்கப்பட்ட நிறுவனங்கள்',
      detail: 'நம்பகமான கடைகள், ஷோரூம்கள் மற்றும் தொழிற்சாலைகளை எளிதில் அடையாளம் காணுங்கள்.',
    },
    {
      title: 'தெளிவான சம்பளம் & தகுதி',
      detail: 'மாத சம்பளம், ஷிப்ட் நேரம் மற்றும் தகுதி விவரங்களை முன்பே பாருங்கள்.',
    },
    {
      title: 'உரிமையாளருடன் நேரடி தொடர்பு',
      detail: 'இடைத்தரகர்கள் இன்றி தொலைபேசி அல்லது வாட்ஸ்அப்பில் நேரடியாகப் பேசுங்கள்.',
    },
    {
      title: 'Resume இல்லாமலேயே விண்ணப்பிக்கலாம்',
      detail: 'சிக்கலான CV படிவங்கள் இல்லாமல் எளிய விவரங்களுடன் உடனே விண்ணப்பிக்கலாம்.',
    },
  ],
};

export const EMPLOYER_POINTS = {
  en: [
    {
      title: 'Publish openings cleanly',
      detail: 'List role title, district, salary range, qualification, and shift in minutes.',
    },
    {
      title: 'Reach local workforce faster',
      detail: 'Connect with nearby candidates ready for walk-ins, showroom, or factory work.',
    },
    {
      title: 'Receive structured applications',
      detail: 'Review applicant profiles, phone numbers, and experience in one place.',
    },
    {
      title: 'Call suitable candidates directly',
      detail: 'Enable phone, WhatsApp, or walk-in interview details right on your listing.',
    },
    {
      title: 'Manage your hiring pipeline',
      detail: 'Shortlist, update statuses, or pause filled roles whenever your team grows.',
    },
  ],
  ta: [
    {
      title: 'வேலை அறிவிப்பை எளிதில் பதிவிடலாம்',
      detail: 'பதவி, சம்பளம், மாவட்டம் மற்றும் தகுதியை சில நிமிடங்களில் வெளியிடுங்கள்.',
    },
    {
      title: 'உள்ளூர் ஊழியர்களை விரைவில் அடையலாம்',
      detail: 'அருகிலுள்ள தகுதியான வேலை தேடுபவர்களை உடனடியாகச் சென்றடையுங்கள்.',
    },
    {
      title: 'விண்ணப்பங்களை ஒழுங்காகப் பாருங்கள்',
      detail: 'விண்ணப்பதாரர்களின் விவரம் மற்றும் தொடர்பு எண்களை ஒரே இடத்தில் பெறுங்கள்.',
    },
    {
      title: 'நேரடியாக அழைத்துப் பேசுங்கள்',
      detail: 'தொலைபேசி, வாட்ஸ்அப் மற்றும் நேர்முகத் தேர்வு முகவரியை நேரடியாகக் காட்டுங்கள்.',
    },
    {
      title: 'ஆட்சேர்ப்பு நிலையை நிர்வகிக்கலாம்',
      detail: 'தகுதியானவர்களைத் தேர்வு செய்து தேவை முடிந்ததும் அறிவிப்பை நிறுத்தலாம்.',
    },
  ],
};

export const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    title: { en: 'Verified Employers', ta: 'சரிபார்க்கப்பட்ட நிறுவனங்கள்' },
    description: {
      en: 'Company verification badges clearly identify reviewed employers before you travel or share details.',
      ta: 'நீங்கள் நேர்முகத் தேர்விற்குச் செல்லும் முன்பே நிறுவனத்தின் நம்பகத்தன்மையைத் தெரிந்துகொள்ளலாம்.',
    },
  },
  {
    icon: IndianRupee,
    title: { en: 'Transparent Salary Ranges', ta: 'தெளிவான சம்பள விவரம்' },
    description: {
      en: 'Listings display clear monthly pay ranges and workplace perks like food, PF/ESI, or travel support.',
      ta: 'மாத சம்பளம் மற்றும் உணவு, PF/ESI போன்ற சலுகைகள் வெளிப்படையாகக் குறிப்பிடப்படுகின்றன.',
    },
  },
  {
    icon: PhoneCall,
    title: { en: 'Direct Employer Communication', ta: 'நிறுவனத்துடன் நேரடி தொடர்பு' },
    description: {
      en: 'Call or message hiring managers directly when enabled — no third-party commission agents.',
      ta: 'இடைத்தரகர்கள் அல்லது முகவர்கள் இல்லாமல் நிறுவனத்துடன் நேரடியாகத் தொடர்பு கொள்ளலாம்.',
    },
  },
  {
    icon: FileCheck2,
    title: { en: 'Zero Application Complexity', ta: 'எளிய விண்ணப்ப முறை' },
    description: {
      en: 'Workers can apply to local roles without needing formatted PDF resumes or desktop software.',
      ta: 'PDF Resume இல்லாமலேயே சாதாரண மொபைல் மூலமாகவும் வேலைக்கு விண்ணப்பிக்கலாம்.',
    },
  },
  {
    icon: Languages,
    title: { en: 'Tamil & English Accessibility', ta: 'தமிழ் & ஆங்கில வசதி' },
    description: {
      en: 'Built so workers across cities and towns can browse comfortably in Tamil or English anytime.',
      ta: 'தமிழ் மற்றும் ஆங்கிலம் ஆகிய இரு மொழிகளிலும் எளிதாகப் பயன்படுத்தும் வகையில் உருவாக்கப்பட்டது.',
    },
  },
];

export const formatIndianSalary = (salary) => {
  if (!salary) return null;
  const { min, max, currency = 'INR', period = 'monthly' } = salary;
  const formatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });
  const suffix = period === 'yearly' ? '/yr' : period === 'hourly' ? '/hr' : '/mo';
  if (min && max) return `${formatter.format(min)} – ${formatter.format(max)}${suffix}`;
  if (min) return `${formatter.format(min)}+${suffix}`;
  if (max) return `Up to ${formatter.format(max)}${suffix}`;
  return null;
};
