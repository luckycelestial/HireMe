export type UserRole = 'candidate' | 'company' | 'admin';

export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  phone?: string;
  gender?: 'male' | 'female' | 'other';
  maritalStatus?: 'single' | 'married';
  age?: number;
  avatar?: string;
  location?: string;
  district?: string;
  city?: string;
  coordinates?: { lat: number; lng: number };
  qualification?: string;
  preferredLanguage?: 'en' | 'ta';
  title?: string;
  bio?: string;
  skills?: string[];
  preferredJobTitles?: string[];
  experience?: 'entry' | 'junior' | 'mid' | 'senior' | 'lead' | 'manager';
  cvUrl?: string;
  companyName?: string;
  companyLogo?: string;
  companyLocation?: string;
  companyIndustry?: string;
  verificationStatus?: 'unverified' | 'pending' | 'verified' | 'rejected';
}

export interface JobSalary {
  min?: number;
  max?: number;
  currency?: string;
  period?: 'hourly' | 'monthly' | 'yearly';
  note?: string;
  negotiable?: boolean;
}

export interface JobContactOptions {
  allowPhone?: boolean;
  phone?: string;
  allowWhatsapp?: boolean;
  whatsapp?: string;
  allowEmail?: boolean;
  email?: string;
  isWalkIn?: boolean;
  walkInAddress?: string;
  walkInTiming?: string;
}

export interface Job {
  _id: string;
  title: string;
  titleTa?: string;
  slug: string;
  description: string;
  requirements?: string;
  responsibilities?: string;
  benefits?: string;
  location: string;
  district?: string;
  city?: string;
  state?: string;
  category?: string;
  qualification?: string;
  genderPreference?: 'any' | 'male' | 'female';
  genderEligibility?: 'any' | 'male' | 'female';
  isFresherFriendly?: boolean;
  isUrgent?: boolean;
  isWalkIn?: boolean;
  shiftTiming?: string;
  perks?: {
    foodProvided?: boolean;
    accommodationProvided?: boolean;
    pfEsi?: boolean;
    travelAllowance?: boolean;
  };
  requireCv?: boolean;
  contactOptions?: JobContactOptions;
  type: 'full-time' | 'part-time' | 'remote' | 'contract' | 'internship' | 'hybrid';
  salary?: JobSalary;
  skills: string[];
  experience: string;
  education: string;
  positions?: number;
  deadline?: string;
  isActive: boolean;
  isFeatured?: boolean;
  applicationCount?: number;
  createdAt: string;
  company?: {
    _id: string;
    companyName?: string;
    companyLogo?: string;
    companyLocation?: string;
    companyIndustry?: string;
    verificationStatus?: string;
    firstName?: string;
    lastName?: string;
  };
}

export type ApplicationStatus =
  | 'pending'
  | 'contacted'
  | 'hired'
  | 'not_selected'
  | 'reviewed'
  | 'shortlisted'
  | 'interviewed'
  | 'offered'
  | 'rejected'
  | 'withdrawn';

export interface Application {
  _id: string;
  job: Pick<
    Job,
    '_id' | 'title' | 'titleTa' | 'slug' | 'location' | 'district' | 'city' | 'type' | 'salary' | 'company'
  > | null;
  cvUrl?: string;
  status: ApplicationStatus;
  statusNote?: string;
  statusHistory?: Array<{ status: string; note?: string; changedAt: string }>;
  createdAt: string;
}

export interface DistrictItem {
  name: string;
  nameTa: string;
  cities: string[];
}

export interface CategoryItem {
  value: string;
  label: string;
  labelTa: string;
}

export interface PaginationMeta {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
}
