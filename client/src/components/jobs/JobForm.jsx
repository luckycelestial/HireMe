import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Save,
  X,
  ArrowRight,
  ArrowLeft,
  Check,
  MapPin,
  Phone,
  MessageCircle,
  GraduationCap,
  Briefcase,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  JOB_TYPES,
  EXPERIENCE_LEVELS,
  EDUCATION_LEVELS,
  SALARY_CURRENCIES,
  SALARY_PERIODS,
  TN_JOB_CATEGORIES,
  TN_QUALIFICATIONS,
} from '../../utils/constants';
import * as metaService from '../../api/metaService';
import { useAuth } from '../../hooks/useAuth';
import { formatSalary, getInitials } from '../../utils/helpers';
import GenderIcon from '../common/GenderIcon';
import TagInput from '../common/TagInput';
import CharacterCounter from '../common/CharacterCounter';
import Spinner from '../common/Spinner';

const DESCRIPTION_MAX = 5000;
const TEXTAREA_MAX = 3000;
const DRAFT_KEY = 'jb_job_draft';
const AUTO_SAVE_INTERVAL = 30_000;

const STEPS = [
  { id: 1, label: 'Job Details', subtitle: 'Role, location & type' },
  { id: 2, label: 'Requirements & Salary', subtitle: 'Wage, skills & eligibility' },
  { id: 3, label: 'Screening & Contact', subtitle: 'Perks, phone & questions' },
  { id: 4, label: 'Review & Publish', subtitle: 'Verify before going live' },
];

const POPULAR_SKILLS = [
  'Customer Service',
  'Sales',
  'Billing',
  'Inventory',
  'Delivery',
  'Two-Wheeler Driving',
  'Four-Wheeler Driving',
  'CNC Operating',
  'Electrician',
  'Plumbing',
  'Welding',
  'Tailoring',
  'Housekeeping',
  'Data Entry',
  'Tamil',
];

const SHIFT_OPTIONS = [
  { value: 'day', label: 'Day Shift' },
  { value: 'night', label: 'Night Shift' },
  { value: 'rotational', label: 'Rotational' },
  { value: 'flexible', label: 'Flexible' },
];

const INITIAL_STATE = {
  title: '',
  description: '',
  requirements: '',
  responsibilities: '',
  benefits: '',
  type: 'full-time',
  location: '',
  district: '',
  city: '',
  category: 'retail-sales',
  qualification: '10th',
  isFresherFriendly: true,
  isUrgent: false,
  shift: 'day',
  genderPreference: 'any',
  perks: {
    foodProvided: false,
    accommodationProvided: false,
    pfEsi: false,
    travelAllowance: false,
  },
  requireCv: false,
  contactOptions: {
    allowPhone: true,
    phone: '',
    allowWhatsapp: true,
    whatsapp: '',
    isWalkIn: false,
    walkInAddress: '',
    walkInTiming: '',
  },
  experience: 'entry',
  education: 'any',
  department: '',
  positions: 1,
  salary: { min: 12000, max: 20000, currency: 'INR', period: 'monthly', note: '', negotiable: false },
  skills: [],
  deadline: '',
};

const buildInitialState = (data) => {
  if (!data) return { ...INITIAL_STATE };
  return {
    title: data.title || '',
    titleTa: data.titleTa || '',
    description: data.description || '',
    requirements: data.requirements || '',
    responsibilities: data.responsibilities || '',
    benefits: data.benefits || '',
    type: data.type || 'full-time',
    location: data.location || '',
    district: data.district || '',
    city: data.city || '',
    category: data.category || 'other',
    qualification: data.qualification || 'any',
    isFresherFriendly: Boolean(data.isFresherFriendly),
    isUrgent: Boolean(data.isUrgent),
    shift: data.shift || 'day',
    genderPreference: data.genderPreference || 'any',
    perks: {
      foodProvided: Boolean(data.perks?.foodProvided),
      accommodationProvided: Boolean(data.perks?.accommodationProvided),
      pfEsi: Boolean(data.perks?.pfEsi),
      travelAllowance: Boolean(data.perks?.travelAllowance),
    },
    requireCv: Boolean(data.requireCv),
    contactOptions: {
      allowPhone: Boolean(data.contactOptions?.allowPhone),
      phone: data.contactOptions?.phone || '',
      allowWhatsapp: Boolean(data.contactOptions?.allowWhatsapp),
      whatsapp: data.contactOptions?.whatsapp || '',
      isWalkIn: Boolean(data.contactOptions?.isWalkIn),
      walkInAddress: data.contactOptions?.walkInAddress || '',
      walkInTiming: data.contactOptions?.walkInTiming || '',
    },
    experience: data.experience || data.experienceLevel || 'entry',
    education: data.education || data.educationLevel || 'any',
    department: data.department || '',
    positions: data.positions || 1,
    salary: {
      min: data.salary?.min ?? '',
      max: data.salary?.max ?? '',
      currency: data.salary?.currency || 'INR',
      period: data.salary?.period || 'monthly',
      note: data.salary?.note || '',
      negotiable: Boolean(data.salary?.negotiable),
    },
    skills: data.skills || [],
    deadline: data.deadline ? data.deadline.slice(0, 10) : '',
  };
};

const validate = (form) => {
  const errors = {};
  if (!form.title.trim() || form.title.trim().length < 3) {
    errors.title = 'Job title must be at least 3 characters';
  }
  if (!form.description.trim()) {
    errors.description = 'Description is required';
  } else if (form.description.trim().length < 50) {
    errors.description = `Add at least ${50 - form.description.trim().length} more characters (minimum 50)`;
  }
  if (!form.type) errors.type = 'Job type is required';
  if (!form.location.trim()) errors.location = 'Area / landmark location is required';

  if (form.deadline) {
    const deadlineDate = new Date(form.deadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (deadlineDate <= today) errors.deadline = 'Deadline must be a future date';
  }

  if (!form.salary.negotiable) {
    if (!form.salary.min && !form.salary.max) {
      errors.salaryMin = 'Provide a salary amount or select "As per experience / Interview"';
    } else if (form.salary.min && form.salary.max && Number(form.salary.min) > Number(form.salary.max)) {
      errors.salaryMin = 'Minimum salary cannot exceed maximum salary';
    }
  }
  return errors;
};

const JobForm = ({ mode = 'create', initialData, onSubmit, isLoading = false }) => {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(() => buildInitialState(initialData));
  const [touched, setTouched] = useState({});
  const [showDraftPrompt, setShowDraftPrompt] = useState(() => {
    if (mode !== 'create') return false;
    try {
      return Boolean(localStorage.getItem(DRAFT_KEY));
    } catch {
      return false;
    }
  });
  const [districts, setDistricts] = useState([]);
  const autoSaveRef = useRef(null);

  useEffect(() => {
    metaService
      .getLocations()
      .then((res) => setDistricts(res?.data?.districts || res?.districts || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (mode !== 'create') return;
    autoSaveRef.current = setInterval(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
      } catch {
        /* noop */
      }
    }, AUTO_SAVE_INTERVAL);
    return () => clearInterval(autoSaveRef.current);
  }, [form, mode]);

  const [prevInitialData, setPrevInitialData] = useState(initialData);
  if (initialData !== prevInitialData) {
    setPrevInitialData(initialData);
    if (initialData) setForm(buildInitialState(initialData));
  }

  const restoreDraft = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY));
      if (saved) setForm(saved);
    } catch {
      /* noop */
    }
    setShowDraftPrompt(false);
  };

  const dismissDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
    setShowDraftPrompt(false);
  };

  const handleChange = useCallback((field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setTouched((prev) => ({ ...prev, [field]: true }));
  }, []);

  const handleSalaryChange = useCallback((field, value) => {
    setForm((prev) => ({
      ...prev,
      salary: { ...prev.salary, [field]: value },
    }));
  }, []);

  const handlePerkChange = useCallback((key, val) => {
    setForm((prev) => ({ ...prev, perks: { ...prev.perks, [key]: val } }));
  }, []);

  const handleContactChange = useCallback((key, val) => {
    setForm((prev) => ({
      ...prev,
      contactOptions: { ...prev.contactOptions, [key]: val },
    }));
  }, []);

  const errors = useMemo(() => validate(form), [form]);

  const goToStep = (nextStep) => {
    if (nextStep > step && step === 1) {
      setTouched((prev) => ({
        ...prev,
        title: true,
        type: true,
        location: true,
        description: true,
      }));
      if (errors.title || errors.type || errors.location || errors.description) {
        return;
      }
    }
    if (nextStep > step && step === 2) {
      setTouched((prev) => ({ ...prev, salaryMin: true, deadline: true }));
      if (errors.salaryMin || errors.deadline) {
        return;
      }
    }
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched({
      title: true,
      description: true,
      type: true,
      location: true,
      salaryMin: true,
      deadline: true,
    });

    if (Object.keys(errors).length > 0) {
      if (errors.title || errors.type || errors.location || errors.description) setStep(1);
      else setStep(2);
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      requirements: form.requirements.trim() || undefined,
      responsibilities: form.responsibilities.trim() || undefined,
      benefits: form.benefits.trim() || undefined,
      type: form.type,
      location: form.location.trim(),
      district: form.district || undefined,
      city: form.city.trim() || undefined,
      category: form.category || undefined,
      qualification: form.qualification || undefined,
      isFresherFriendly: form.isFresherFriendly,
      isUrgent: form.isUrgent,
      shift: form.shift,
      genderPreference: form.genderPreference,
      perks: form.perks,
      requireCv: form.requireCv,
      contactOptions: form.contactOptions,
      experience: form.experience || undefined,
      education: form.education || undefined,
      department: form.department.trim() || undefined,
      positions: Number(form.positions) || 1,
      salary: {
        min: form.salary.negotiable ? undefined : (form.salary.min ? Number(form.salary.min) : undefined),
        max: form.salary.negotiable ? undefined : (form.salary.max ? Number(form.salary.max) : undefined),
        currency: form.salary.currency || 'INR',
        period: form.salary.period || 'monthly',
        note: form.salary.note?.trim() || undefined,
        negotiable: Boolean(form.salary.negotiable),
      },
      skills: form.skills,
      deadline: form.deadline || undefined,
    };

    if (mode === 'create') localStorage.removeItem(DRAFT_KEY);
    onSubmit(payload);
  };

  const inputBase =
    'w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/15 focus:outline-none';
  const labelClass = 'mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase';
  const fieldError = (field) =>
    touched[field] && errors[field] ? (
      <p className="mt-1 text-xs font-medium text-rose-600">{errors[field]}</p>
    ) : null;

  // Live preview derivations
  const companyName = user?.companyName || 'Your Business';
  const previewLocation =
    form.district && form.city
      ? `${form.city}, ${form.district}`
      : form.district || form.location || 'Salem, Tamil Nadu';
  const previewQual =
    TN_QUALIFICATIONS.find((q) => q.value === form.qualification)?.label || 'Any Qual.';
  const previewGender =
    form.genderPreference === 'female'
      ? 'Women Only'
      : form.genderPreference === 'male'
        ? 'Men Only'
        : 'All Candidates';
  const previewSalary = formatSalary(
    form.salary.min || form.salary.max
      ? {
          min: Number(form.salary.min) || undefined,
          max: Number(form.salary.max) || undefined,
          currency: form.salary.currency || 'INR',
          period: form.salary.period || 'monthly',
          note: form.salary.note?.trim() || undefined,
        }
      : null,
  );

  return (
    <div className="space-y-6">
      {/* Saved Draft Banner */}
      {showDraftPrompt && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-5 py-3.5">
          <p className="text-sm font-medium text-blue-900">
            You have an unsaved job draft from earlier.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={restoreDraft}
              className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
            >
              Resume Draft
            </button>
            <button
              type="button"
              onClick={dismissDraft}
              className="rounded-lg border border-blue-300 px-3.5 py-1.5 text-xs font-bold text-blue-800 hover:bg-blue-100"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* Visual Wizard Stepper */}
      <nav aria-label="Job posting steps" className="clay-card p-4">
        <ol className="grid gap-3 sm:grid-cols-4">
          {STEPS.map((s) => {
            const active = step === s.id;
            const completed = step > s.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => goToStep(s.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                    active
                      ? 'border-blue-600 bg-blue-50/70'
                      : completed
                        ? 'border-emerald-200 bg-emerald-50/50'
                        : 'border-slate-100 bg-slate-50/60 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                      active
                        ? 'bg-blue-600 text-white'
                        : completed
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {completed ? <Check className="h-4 w-4" /> : s.id}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`truncate text-xs font-bold ${
                        active ? 'text-blue-900' : 'text-slate-900'
                      }`}
                    >
                      {s.label}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">{s.subtitle}</p>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Main Split: Wizard Form (Left) + Real-Time Local Card Preview (Right) */}
      <form onSubmit={handleSubmit} noValidate className="grid gap-7 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* STEP 1: JOB DETAILS */}
          {step === 1 && (
            <section className="space-y-5 clay-card p-6">
              <div>
                <h2 className="text-lg font-bold text-slate-950">Step 1: Job Details</h2>
                <p className="text-xs text-slate-500">
                  Clear role titles and local landmarks help nearby workers find you quickly.
                </p>
              </div>

              <div>
                <label htmlFor="title" className={labelClass}>
                  Job Title <span className="text-rose-500">*</span>
                </label>
                <input
                  id="title"
                  value={form.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  placeholder="e.g. Showroom Sales Executive, CNC Lathe Operator, Delivery Rider"
                  className={inputBase}
                />
                {fieldError('title')}
              </div>

              <div>
                <label htmlFor="titleTa" className={labelClass}>
                  Tamil Job Title (Optional — auto-translated if blank)
                </label>
                <input
                  id="titleTa"
                  value={form.titleTa || ''}
                  onChange={(e) => handleChange('titleTa', e.target.value)}
                  placeholder="e.g. ஷோரூம் விற்பனை அதிகாரி (leave blank for automatic translation)"
                  className={inputBase}
                />
              </div>

              {/* Predefined Work Type Tags */}
              <div>
                <span className={labelClass}>
                  Employment Type <span className="text-rose-500">*</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {JOB_TYPES.map((jt) => {
                    const selected = form.type === jt.value;
                    return (
                      <button
                        key={jt.value}
                        type="button"
                        onClick={() => handleChange('type', jt.value)}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                          selected
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {jt.label}
                      </button>
                    );
                  })}
                </div>
                {fieldError('type')}
              </div>

              {/* Shift Tags & Urgency */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <span className={labelClass}>Shift Timing</span>
                  <div className="flex flex-wrap gap-1.5">
                    {SHIFT_OPTIONS.map((sh) => (
                      <button
                        key={sh.value}
                        type="button"
                        onClick={() => handleChange('shift', sh.value)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                          form.shift === sh.value
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {sh.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-end">
                  <label className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs font-bold text-amber-900">
                    <input
                      type="checkbox"
                      checked={form.isUrgent}
                      onChange={(e) => handleChange('isUrgent', e.target.checked)}
                      className="h-4 w-4 rounded border-amber-400 text-amber-600"
                    />
                    <span>Mark as Urgent Hiring</span>
                  </label>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="category" className={labelClass}>Category</label>
                  <select
                    id="category"
                    value={form.category}
                    onChange={(e) => handleChange('category', e.target.value)}
                    className={inputBase}
                  >
                    {TN_JOB_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="department" className={labelClass}>Department (optional)</label>
                  <input
                    id="department"
                    value={form.department}
                    onChange={(e) => handleChange('department', e.target.value)}
                    placeholder="e.g. Sales Floor, Production, Dispatch"
                    className={inputBase}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="district" className={labelClass}>Tamil Nadu District</label>
                  <select
                    id="district"
                    value={form.district}
                    onChange={(e) => handleChange('district', e.target.value)}
                    className={inputBase}
                  >
                    <option value="">Select district</option>
                    {districts.map((d) => (
                      <option key={d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="city" className={labelClass}>Town / Area</label>
                  <input
                    id="city"
                    value={form.city}
                    onChange={(e) => handleChange('city', e.target.value)}
                    placeholder="e.g. T. Nagar, Tiruchengode, Guindy"
                    className={inputBase}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="location" className={labelClass}>
                  Full Street / Landmark Location <span className="text-rose-500">*</span>
                </label>
                <input
                  id="location"
                  value={form.location}
                  onChange={(e) => handleChange('location', e.target.value)}
                  placeholder="e.g. Opposite Old Bus Stand, Salem"
                  className={inputBase}
                />
                <p className="mt-1 text-xs text-slate-500">
                  Tip: Suggest local landmarks or nearby bus stops so local workers know commute time.
                </p>
                {fieldError('location')}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="description" className={labelClass}>
                    Job Description <span className="text-rose-500">*</span>
                  </label>
                  <CharacterCounter current={form.description.length} max={DESCRIPTION_MAX} />
                </div>
                <textarea
                  id="description"
                  rows={4}
                  maxLength={DESCRIPTION_MAX}
                  value={form.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  placeholder="Describe daily duties, working hours, salary payout schedule, and workplace environment..."
                  className={`${inputBase} resize-none`}
                />
                {fieldError('description')}
              </div>
            </section>
          )}

          {/* STEP 2: REQUIREMENTS & SALARY */}
          {step === 2 && (
            <section className="space-y-5 clay-card p-6">
              <div>
                <h2 className="text-lg font-bold text-slate-950">Step 2: Requirements &amp; Salary</h2>
                <p className="text-xs text-slate-500">
                  Transparent salary ranges receive more local responses.
                </p>
              </div>

              {/* Salary Inputs + Negotiable Option */}
              <div className="clay-recessed p-4 space-y-4">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={Boolean(form.salary.negotiable)}
                    onChange={(e) => handleSalaryChange('negotiable', e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-primary-700 focus:ring-primary-500"
                  />
                  <span>As per experience / Interview</span>
                </label>

                {!form.salary.negotiable && (
                  <div className="grid gap-3 sm:grid-cols-4">
                    <div>
                      <label className={labelClass}>Min Pay</label>
                      <input
                        type="number"
                        min="0"
                        value={form.salary.min}
                        onChange={(e) => handleSalaryChange('min', e.target.value)}
                        className={inputBase}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Max Pay</label>
                      <input
                        type="number"
                        min="0"
                        value={form.salary.max}
                        onChange={(e) => handleSalaryChange('max', e.target.value)}
                        className={inputBase}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Currency</label>
                      <select
                        value={form.salary.currency}
                        onChange={(e) => handleSalaryChange('currency', e.target.value)}
                        className={inputBase}
                      >
                        {SALARY_CURRENCIES.map((c) => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Period</label>
                      <select
                        value={form.salary.period}
                        onChange={(e) => handleSalaryChange('period', e.target.value)}
                        className={inputBase}
                      >
                        {SALARY_PERIODS.map((p) => (
                          <option key={p.value} value={p.value}>{p.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
                {fieldError('salaryMin')}

                <div>
                  <label className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase">
                    Incentives / Bonus / Extra Pay (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={form.salary.note || ''}
                    onChange={(e) => handleSalaryChange('note', e.target.value)}
                    placeholder="e.g. + Weekly incentives, festival bonus, petrol allowance"
                    className={inputBase}
                  />
                </div>

                {form.salary.period === 'monthly' && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
                        <span>Quick Min Wage Slider</span>
                        <span>₹{(Number(form.salary.min) || 0).toLocaleString('en-IN')}</span>
                      </div>
                      <input
                        type="range"
                        min="5000"
                        max="60000"
                        step="1000"
                        value={Math.min(60000, Math.max(5000, Number(form.salary.min) || 12000))}
                        onChange={(e) => handleSalaryChange('min', Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
                        <span>Quick Max Wage Slider</span>
                        <span>₹{(Number(form.salary.max) || 0).toLocaleString('en-IN')}</span>
                      </div>
                      <input
                        type="range"
                        min="5000"
                        max="80000"
                        step="1000"
                        value={Math.min(80000, Math.max(5000, Number(form.salary.max) || 20000))}
                        onChange={(e) => handleSalaryChange('max', Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </div>
                  </div>
                )}
                {fieldError('salaryMin')}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="qualification" className={labelClass}>Minimum Qualification</label>
                  <select
                    id="qualification"
                    value={form.qualification}
                    onChange={(e) => handleChange('qualification', e.target.value)}
                    className={inputBase}
                  >
                    {TN_QUALIFICATIONS.map((q) => (
                      <option key={q.value} value={q.value}>{q.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="experience" className={labelClass}>Experience Level</label>
                  <select
                    id="experience"
                    value={form.experience}
                    onChange={(e) => handleChange('experience', e.target.value)}
                    className={inputBase}
                  >
                    {EXPERIENCE_LEVELS.map((l) => (
                      <option key={l.value} value={l.value}>{l.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="genderPreference" className={labelClass}>Gender Preference</label>
                  <select
                    id="genderPreference"
                    value={form.genderPreference}
                    onChange={(e) => handleChange('genderPreference', e.target.value)}
                    className={inputBase}
                  >
                    <option value="any">Male &amp; Female (Any)</option>
                    <option value="female">Female Only (Women / Sales Girl)</option>
                    <option value="male">Male Only</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="education" className={labelClass}>Degree Classification</label>
                  <select
                    id="education"
                    value={form.education}
                    onChange={(e) => handleChange('education', e.target.value)}
                    className={inputBase}
                  >
                    {EDUCATION_LEVELS.map((l) => (
                      <option key={l.value} value={l.value}>{l.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="positions" className={labelClass}>Number of Vacancies</label>
                  <input
                    id="positions"
                    type="number"
                    min="1"
                    max="100"
                    value={form.positions}
                    onChange={(e) => handleChange('positions', e.target.value)}
                    className={inputBase}
                  />
                </div>
                <div>
                  <label htmlFor="deadline" className={labelClass}>Application Deadline</label>
                  <input
                    id="deadline"
                    type="date"
                    value={form.deadline}
                    onChange={(e) => handleChange('deadline', e.target.value)}
                    className={inputBase}
                  />
                  {fieldError('deadline')}
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm font-semibold text-emerald-900">
                <input
                  type="checkbox"
                  checked={form.isFresherFriendly}
                  onChange={(e) => handleChange('isFresherFriendly', e.target.checked)}
                  className="h-4 w-4 rounded border-emerald-400 text-emerald-600"
                />
                <span>Freshers &amp; first-time applicants can apply</span>
              </label>

              <div>
                <label className={labelClass}>Key Skills</label>
                <TagInput
                  tags={form.skills}
                  onChange={(val) => handleChange('skills', val)}
                  placeholder="Add skill tags (e.g. Billing, Tamil, License)..."
                  maxTags={15}
                  suggestions={POPULAR_SKILLS}
                />
              </div>
            </section>
          )}

          {/* STEP 3: SCREENING & CONTACT */}
          {step === 3 && (
            <section className="space-y-5 clay-card p-6">
              <div>
                <h2 className="text-lg font-bold text-slate-950">
                  Step 3: Screening, Perks &amp; Direct Contact
                </h2>
                <p className="text-xs text-slate-500">
                  Enable phone, WhatsApp, and walk-in instructions to hire local staff faster.
                </p>
              </div>

              {/* Perks */}
              <div>
                <span className={labelClass}>Workplace Facilities &amp; Perks</span>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {[
                    { key: 'foodProvided', label: 'Free Food / Canteen' },
                    { key: 'accommodationProvided', label: 'Room / Hostel Provided' },
                    { key: 'pfEsi', label: 'PF / ESI Coverage' },
                    { key: 'travelAllowance', label: 'Travel / Petrol Allowance' },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-800"
                    >
                      <input
                        type="checkbox"
                        checked={form.perks[item.key]}
                        onChange={(e) => handlePerkChange(item.key, e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Contact Options */}
              <div className="space-y-3 clay-recessed p-4">
                <span className={labelClass}>Candidate Contact Options</span>

                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={!form.requireCv}
                    onChange={(e) => handleChange('requireCv', !e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  <span>No Resume / CV Required (Recommended for local workers)</span>
                </label>

                <div className="grid gap-3 pt-2 sm:grid-cols-2">
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.contactOptions.allowPhone}
                        onChange={(e) => handleContactChange('allowPhone', e.target.checked)}
                        className="h-4 w-4 rounded text-blue-600"
                      />
                      Allow Direct HR Call
                    </label>
                    {form.contactOptions.allowPhone && (
                      <input
                        type="tel"
                        value={form.contactOptions.phone}
                        onChange={(e) => handleContactChange('phone', e.target.value)}
                        placeholder="+91 98400 12345"
                        className={inputBase}
                      />
                    )}
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-800">
                      <input
                        type="checkbox"
                        checked={form.contactOptions.allowWhatsapp}
                        onChange={(e) => handleContactChange('allowWhatsapp', e.target.checked)}
                        className="h-4 w-4 rounded text-emerald-600"
                      />
                      Allow WhatsApp Messages
                    </label>
                    {form.contactOptions.allowWhatsapp && (
                      <input
                        type="tel"
                        value={form.contactOptions.whatsapp}
                        onChange={(e) => handleContactChange('whatsapp', e.target.value)}
                        placeholder="+91 98400 12345"
                        className={inputBase}
                      />
                    )}
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={form.contactOptions.isWalkIn}
                      onChange={(e) => handleContactChange('isWalkIn', e.target.checked)}
                      className="h-4 w-4 rounded text-amber-600"
                    />
                    Host Direct Walk-In Interviews
                  </label>
                  {form.contactOptions.isWalkIn && (
                    <div className="grid gap-3 pt-1 sm:grid-cols-2">
                      <input
                        value={form.contactOptions.walkInAddress}
                        onChange={(e) => handleContactChange('walkInAddress', e.target.value)}
                        placeholder="Walk-in address / landmark"
                        className={inputBase}
                      />
                      <input
                        value={form.contactOptions.walkInTiming}
                        onChange={(e) => handleContactChange('walkInTiming', e.target.value)}
                        placeholder="e.g. Mon–Sat, 10 AM – 4 PM"
                        className={inputBase}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Screening Requirements / Responsibilities / Extra Benefits */}
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="requirements" className={labelClass}>
                    Screening Questions &amp; Document Checklist
                  </label>
                  <CharacterCounter current={form.requirements.length} max={TEXTAREA_MAX} />
                </div>
                <textarea
                  id="requirements"
                  rows={3}
                  maxLength={TEXTAREA_MAX}
                  value={form.requirements}
                  onChange={(e) => handleChange('requirements', e.target.value)}
                  placeholder="e.g. Valid Aadhaar card, Two-wheeler driving license, conversational Tamil..."
                  className={`${inputBase} resize-none`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="responsibilities" className={labelClass}>
                    Key Daily Responsibilities (optional)
                  </label>
                  <CharacterCounter current={form.responsibilities.length} max={TEXTAREA_MAX} />
                </div>
                <textarea
                  id="responsibilities"
                  rows={3}
                  maxLength={TEXTAREA_MAX}
                  value={form.responsibilities}
                  onChange={(e) => handleChange('responsibilities', e.target.value)}
                  placeholder="List core daily tasks clearly..."
                  className={`${inputBase} resize-none`}
                />
              </div>
            </section>
          )}

          {/* STEP 4: REVIEW & PUBLISH */}
          {step === 4 && (
            <section className="space-y-5 clay-card p-6">
              <div>
                <h2 className="text-lg font-bold text-slate-950">Step 4: Review &amp; Publish</h2>
                <p className="text-xs text-slate-500">
                  Double-check your listing details before publishing live to Tamil Nadu candidates.
                </p>
              </div>

              <dl className="grid gap-3 clay-recessed p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-bold text-slate-500 uppercase">Job Title</dt>
                  <dd className="mt-0.5 font-bold text-slate-950">{form.title || 'Missing'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-slate-500 uppercase">Salary</dt>
                  <dd className="mt-0.5 font-bold text-emerald-700">{previewSalary}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-slate-500 uppercase">Location</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">{previewLocation}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold text-slate-500 uppercase">Eligibility</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">
                    {previewQual} • {previewGender}
                  </dd>
                </div>
              </dl>

              {Object.keys(errors).length > 0 && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
                  <p className="font-bold">Please resolve before publishing:</p>
                  <ul className="mt-1.5 list-disc pl-4 space-y-1">
                    {Object.values(errors).map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-xs text-blue-900">
                <p className="font-bold">Description Preview</p>
                <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-700">
                  {form.description || 'No description entered yet.'}
                </p>
              </div>
            </section>
          )}

          {/* Stepper Navigation Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 clay-card px-5 py-4">
            <div className="flex items-center gap-2">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => goToStep(step - 1)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
              ) : (
                <Link
                  to="/company/jobs"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </Link>
              )}
            </div>

            <div className="flex items-center gap-2">
              {step < 4 ? (
                <button
                  type="button"
                  onClick={() => goToStep(step + 1)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white transition-colors hover:bg-blue-700"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isLoading ? (
                    <>
                      <Spinner size="sm" />
                      {mode === 'edit' ? 'Saving...' : 'Publishing...'}
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      {mode === 'edit' ? 'Save Changes' : 'Publish Job Listing'}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT STICKY REAL-TIME SEEKER PREVIEW */}
        <aside className="lg:col-span-5">
          <div className="clay-card p-5 lg:sticky lg:top-20">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-600" />
                <span className="text-xs font-bold tracking-wider text-slate-900 uppercase">
                  Live Seeker Card Preview
                </span>
              </div>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                Mobile &amp; Web
              </span>
            </div>

            {/* Mirrored JobCard Look */}
            <div className="overflow-hidden clay-card shadow-xs">
              <div className="p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700">
                    {getInitials(companyName, '')}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-semibold text-slate-700">
                        {companyName}
                      </p>
                      {user?.verificationStatus === 'verified' && (
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      )}
                    </div>
                    <p className="text-xs text-slate-400">Just now</p>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {form.isUrgent && (
                    <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                      Urgent
                    </span>
                  )}
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    {JOB_TYPES.find((t) => t.value === form.type)?.label || 'Full Time'}
                  </span>
                </div>

                <h3 className="mt-2 text-lg leading-snug font-bold text-slate-950">
                  {form.title || 'Showroom Sales Executive — Saree Counter'}
                </h3>

                <p className="mt-2 text-lg font-extrabold tabular-nums text-emerald-700">
                  {previewSalary}
                </p>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <MapPin className="h-3.5 w-3.5 text-blue-600" />
                      {previewLocation}
                    </span>
                    {form.genderPreference !== 'any' && (
                      <span className="inline-flex items-center gap-1 font-semibold text-pink-700">
                        <GenderIcon gender={form.genderPreference} className="h-3.5 w-3.5" />
                        {previewGender}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                      {form.isFresherFriendly ? 'Fresher Friendly' : 'Experienced'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <GraduationCap className="h-3.5 w-3.5 text-slate-400" />
                      {previewQual}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3">
                <span className="inline-flex min-h-9 items-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800">
                  Details
                </span>
                {form.contactOptions.allowPhone && (
                  <span className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white">
                    <Phone className="h-3.5 w-3.5" />
                    Call HR
                  </span>
                )}
                {form.contactOptions.allowWhatsapp && (
                  <span className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-white px-3 text-xs font-bold text-emerald-700">
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </span>
                )}
              </div>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
};

export default JobForm;
