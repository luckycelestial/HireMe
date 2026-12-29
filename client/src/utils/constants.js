export const JOB_TYPES = [
  { value: 'full-time', label: 'Full Time', labelTa: 'முழு நேரம்' },
  { value: 'part-time', label: 'Part Time', labelTa: 'பகுதி நேரம்' },
  { value: 'remote', label: 'Remote', labelTa: 'வீட்டிலிருந்தே' },
  { value: 'hybrid', label: 'Hybrid', labelTa: 'ஹைப்ரிட்' },
  { value: 'contract', label: 'Contract', labelTa: 'ஒப்பந்தம்' },
  { value: 'internship', label: 'Internship', labelTa: 'பயிற்சி' },
];

export const EXPERIENCE_LEVELS = [
  { value: 'entry', label: 'Entry Level', labelTa: 'தொடக்க நிலை' },
  { value: 'junior', label: 'Junior', labelTa: 'ஜூனியர்' },
  { value: 'mid', label: 'Mid Level', labelTa: 'நடுத்தர நிலை' },
  { value: 'senior', label: 'Senior', labelTa: 'சீனியர்' },
  { value: 'lead', label: 'Lead', labelTa: 'தலைமை' },
  { value: 'manager', label: 'Manager', labelTa: 'மேலாளர்' },
  { value: 'any', label: 'Any Level', labelTa: 'எந்த நிலையும்' },
];

export const EDUCATION_LEVELS = [
  { value: 'none', label: 'No Requirement' },
  { value: 'high-school', label: 'High School' },
  { value: 'bachelor', label: "Bachelor's Degree" },
  { value: 'master', label: "Master's Degree" },
  { value: 'any', label: 'Any' },
];

export const APPLICATION_STATUSES = [
  { value: 'pending', label: 'Applied', labelTa: 'விண்ணப்பித்தது', color: 'warning' },
  { value: 'contacted', label: 'Contacted / Interview', labelTa: 'தொடர்பு / நேர்முகம்', color: 'info' },
  { value: 'hired', label: 'Hired', labelTa: 'பணியமர்த்தல்', color: 'success' },
  { value: 'not_selected', label: 'Not Selected', labelTa: 'தேர்வாகவில்லை', color: 'danger' },
  { value: 'withdrawn', label: 'Withdrawn', labelTa: 'திரும்பப் பெற்றது', color: 'default' },
  // Legacy statuses kept for display of older records
  { value: 'reviewed', label: 'Reviewed', labelTa: 'பரிசீலனை', color: 'info' },
  { value: 'shortlisted', label: 'Shortlisted', labelTa: 'தேர்வுப் பட்டியல்', color: 'primary' },
  { value: 'interviewed', label: 'Interviewed', labelTa: 'நேர்முகம்', color: 'primary' },
  { value: 'offered', label: 'Offered', labelTa: 'வேலை வாய்ப்பு', color: 'success' },
  { value: 'rejected', label: 'Not Selected', labelTa: 'தேர்வாகவில்லை', color: 'danger' },
];

export const COMPANY_SIZES = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'];

export const COMPANY_INDUSTRIES = [
  { value: 'technology', label: 'Technology' },
  { value: 'finance', label: 'Finance' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'education', label: 'Education' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'retail', label: 'Retail' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'consulting', label: 'Consulting' },
  { value: 'media', label: 'Media & Entertainment' },
  { value: 'other', label: 'Other' },
];

export const SORT_OPTIONS = [
  { value: 'nearest', label: 'Nearest First', labelTa: 'அருகிலுள்ளவை முதலில்' },
  { value: 'newest', label: 'Newest First', labelTa: 'புதியவை முதலில்' },
  { value: 'oldest', label: 'Oldest First', labelTa: 'பழையவை முதலில்' },
  { value: 'salary-high', label: 'Highest Salary', labelTa: 'அதிக சம்பளம்' },
  { value: 'salary-low', label: 'Lowest Salary', labelTa: 'குறைந்த சம்பளம்' },
  { value: 'deadline', label: 'Deadline Soon', labelTa: 'முடியும் தேதி அருகில்' },
  { value: 'most-applied', label: 'Most Applied', labelTa: 'அதிக விண்ணப்பங்கள்' },
  { value: 'most-viewed', label: 'Most Viewed', labelTa: 'அதிக பார்வைகள்' },
];

export const POSTED_WITHIN_OPTIONS = [
  { value: '24h', label: 'Last 24 Hours' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
];

export const SALARY_CURRENCIES = [
  { value: 'INR', label: 'INR (₹)' },
  { value: 'USD', label: 'USD ($)' },
  { value: 'EUR', label: 'EUR (€)' },
  { value: 'GBP', label: 'GBP (£)' },
  { value: 'TRY', label: 'TRY (₺)' },
];

export const TN_JOB_CATEGORIES = [
  { value: 'skilled-trades', label: 'Skilled Trades (Electrician, Plumber)' },
  { value: 'delivery-logistics', label: 'Delivery & Driver' },
  { value: 'manufacturing', label: 'Factory & Manufacturing' },
  { value: 'retail-sales', label: 'Shop & Retail Sales' },
  { value: 'construction', label: 'Construction & Civil' },
  { value: 'hospitality', label: 'Hotel & Food' },
  { value: 'office-admin', label: 'Office & Accounts' },
  { value: 'healthcare', label: 'Healthcare & Clinic' },
  { value: 'education', label: 'Teaching & Tuition' },
  { value: 'it-software', label: 'IT & Computer' },
  { value: 'other', label: 'Other Local Jobs' },
];

export const TN_QUALIFICATIONS = [
  { value: 'any', label: 'Any Qualification' },
  { value: 'below-10th', label: 'Below 10th' },
  { value: '10th', label: '10th Pass (SSLC)' },
  { value: '12th', label: '12th Pass (HSC)' },
  { value: 'iti', label: 'ITI' },
  { value: 'diploma', label: 'Diploma / Polytechnic' },
  { value: 'ug', label: 'Undergraduate / Degree' },
  { value: 'pg', label: 'Postgraduate / Master' },
];

export const REPORT_REASONS = [
  { value: 'fake-job', label: 'Fake Job / Misleading Info' },
  { value: 'scam-fee', label: 'Asking for Money / Scam' },
  { value: 'wrong-salary', label: 'Wrong Salary / Terms' },
  { value: 'expired', label: 'Position Already Filled' },
  { value: 'inappropriate', label: 'Inappropriate Content' },
  { value: 'other', label: 'Other' },
];

export const SALARY_PERIODS = [
  { value: 'hourly', label: 'Hourly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

export const STATUS_TRANSITIONS = {
  pending: ['contacted', 'hired', 'not_selected'],
  contacted: ['hired', 'not_selected'],
  reviewed: ['contacted', 'hired', 'not_selected'],
  shortlisted: ['contacted', 'hired', 'not_selected'],
  interviewed: ['contacted', 'hired', 'not_selected'],
  offered: ['hired', 'not_selected'],
  hired: [],
  not_selected: [],
  rejected: [],
  withdrawn: [],
};
