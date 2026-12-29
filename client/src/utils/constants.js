export const JOB_TYPES = [
  { value: 'full-time', label: 'Full Time' },
  { value: 'part-time', label: 'Part Time' },
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'contract', label: 'Contract' },
  { value: 'internship', label: 'Internship' },
];

export const EXPERIENCE_LEVELS = [
  { value: 'entry', label: 'Entry Level' },
  { value: 'junior', label: 'Junior' },
  { value: 'mid', label: 'Mid Level' },
  { value: 'senior', label: 'Senior' },
  { value: 'lead', label: 'Lead' },
  { value: 'manager', label: 'Manager' },
  { value: 'any', label: 'Any Level' },
];

export const EDUCATION_LEVELS = [
  { value: 'none', label: 'No Requirement' },
  { value: 'high-school', label: 'High School' },
  { value: 'associate', label: 'Associate Degree' },
  { value: 'bachelor', label: "Bachelor's Degree" },
  { value: 'master', label: "Master's Degree" },
  { value: 'doctorate', label: 'Doctorate' },
  { value: 'any', label: 'Any' },
];

export const APPLICATION_STATUSES = [
  { value: 'pending', label: 'Pending', color: 'warning' },
  { value: 'reviewed', label: 'Reviewed', color: 'info' },
  { value: 'shortlisted', label: 'Shortlisted', color: 'primary' },
  { value: 'interviewed', label: 'Interviewed', color: 'primary' },
  { value: 'offered', label: 'Offered', color: 'success' },
  { value: 'hired', label: 'Hired', color: 'success' },
  { value: 'rejected', label: 'Rejected', color: 'danger' },
  { value: 'withdrawn', label: 'Withdrawn', color: 'default' },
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
  { value: 'nearest', label: 'Nearest First' },
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'salary-high', label: 'Highest Salary' },
  { value: 'salary-low', label: 'Lowest Salary' },
  { value: 'deadline', label: 'Deadline Soon' },
  { value: 'most-applied', label: 'Most Applied' },
  { value: 'most-viewed', label: 'Most Viewed' },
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
  { value: 'doctorate', label: 'Doctorate / PhD' },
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
  pending: ['reviewed', 'rejected'],
  reviewed: ['shortlisted', 'rejected'],
  shortlisted: ['interviewed', 'rejected'],
  interviewed: ['offered', 'rejected'],
  offered: ['hired', 'rejected'],
  hired: [],
  rejected: [],
  withdrawn: [],
};
