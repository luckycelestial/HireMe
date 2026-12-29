import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  MapPin,
  GraduationCap,
  Briefcase,
  FileText,
  Upload,
  Trash2,
  ExternalLink,
  Pencil,
  Check,
  X,
  Loader2,
  Phone,
  Mail,
  LocateFixed,
  CheckCircle2,
  Heart,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import * as authService from '../../api/authService';
import * as uploadService from '../../api/uploadService';
import * as metaService from '../../api/metaService';
import { getInitials, resolveMediaUrl, decodeHtml } from '../../utils/helpers';
import {
  EXPERIENCE_LEVELS,
  JOB_TYPES,
  SALARY_CURRENCIES,
  TN_QUALIFICATIONS,
} from '../../utils/constants';
import TagInput from '../../components/common/TagInput';
import CharacterCounter from '../../components/common/CharacterCounter';

const BIO_MAX = 2000;

const POPULAR_JOB_TITLES = [
  'Showroom Sales',
  'Delivery Rider',
  'CNC Operator',
  'Driver',
  'Electrician',
  'Tailor / Garment Checker',
  'Packing Helper',
  'Billing / Cashier',
  'Security Guard',
  'Office Assistant',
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
  'Data Entry',
  'Tamil',
];

const QUALIFICATION_OPTIONS = [
  ...TN_QUALIFICATIONS.filter((q) => q.value !== 'any'),
  { value: 'other', label: 'Other' },
];

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-500/15 focus:outline-none';

const labelClass = 'mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase';

const buildForm = (u) => ({
  firstName: u?.firstName || '',
  lastName: u?.lastName || '',
  phone: u?.phone || '',
  gender: u?.gender || '',
  maritalStatus: u?.maritalStatus || '',
  age: u?.age ?? '',
  avatar: u?.avatar || '',
  district: u?.district || '',
  city: u?.city || '',
  location: u?.location || '',
  qualification: u?.qualification || '',
  title: u?.title || '',
  preferredJobTitles: Array.isArray(u?.preferredJobTitles)
    ? u.preferredJobTitles
    : u?.title
      ? [decodeHtml(u.title)]
      : [],
  bio: u?.bio || '',
  experience: u?.experience || '',
  skills: Array.isArray(u?.skills) ? u.skills : [],
  preferredTypes: Array.isArray(u?.jobPreferences?.types) ? u.jobPreferences.types : [],
  preferredLocations: Array.isArray(u?.jobPreferences?.locations)
    ? u.jobPreferences.locations
    : [],
  desiredSalaryMin: u?.desiredSalary?.min ?? '',
  desiredSalaryMax: u?.desiredSalary?.max ?? '',
  desiredSalaryCurrency: u?.desiredSalary?.currency || 'INR',
  cvUrl: u?.cvUrl || '',
});

const CandidateProfilePage = () => {
  const { user, updateUser } = useAuth();
  const { language } = usePreferences();
  const isTa = language === 'ta';

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(() => buildForm(user));
  const [initialData, setInitialData] = useState(() => buildForm(user));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [cvUploading, setCvUploading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [districts, setDistricts] = useState([]);

  const avatarInputRef = useRef(null);
  const phoneInputRef = useRef(null);
  const cvInputRef = useRef(null);

  useEffect(() => {
    metaService
      .getLocations()
      .then((res) => {
        const list = res?.data?.districts || res?.districts || [];
        setDistricts(list.map((d) => d.name));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user && !isEditing) {
      const next = buildForm(user);
      setFormData(next);
      setInitialData(next);
    }
  }, [user, isEditing]);

  // Meaningful completeness calculated strictly from persisted fields
  // (Resume CV is intentionally excluded since it is optional for local roles)
  const completeness = useMemo(() => {
    const checks = [
      { label: isTa ? 'பெயர் & தொலைபேசி' : 'Name & phone', done: Boolean(user?.firstName && user?.phone) },
      { label: isTa ? 'மாவட்டம் & நகரம்' : 'District & location', done: Boolean(user?.district || user?.location) },
      { label: isTa ? 'கல்வித் தகுதி' : 'Qualification', done: Boolean(user?.qualification && user.qualification !== 'any') },
      { label: isTa ? 'வேலைப் பிரிவு / அனுபவம்' : 'Role & experience', done: Boolean(user?.title || user?.experience) },
      { label: isTa ? 'திறன்கள்' : 'Skills', done: Boolean(user?.skills?.length > 0) },
    ];
    const completed = checks.filter((c) => c.done).length;
    const percent = Math.round((completed / checks.length) * 100);
    const missing = checks.filter((c) => !c.done).map((c) => c.label);
    return { percent, completed, total: checks.length, missing };
  }, [user, isTa]);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const togglePreferredType = (typeVal) => {
    setFormData((prev) => {
      const exists = prev.preferredTypes.includes(typeVal);
      return {
        ...prev,
        preferredTypes: exists
          ? prev.preferredTypes.filter((t) => t !== typeVal)
          : [...prev.preferredTypes, typeVal],
      };
    });
  };

  const validate = () => {
    const next = {};
    if (!formData.firstName.trim() || formData.firstName.trim().length < 2) {
      next.firstName = 'First name must be at least 2 characters.';
    }
    if (!formData.lastName.trim() || formData.lastName.trim().length < 2) {
      next.lastName = 'Last name must be at least 2 characters.';
    }
    const min = formData.desiredSalaryMin;
    const max = formData.desiredSalaryMax;
    if (min !== '' && Number(min) < 0) next.desiredSalaryMin = 'Cannot be negative.';
    if (max !== '' && Number(max) < 0) next.desiredSalaryMax = 'Cannot be negative.';
    if (min !== '' && max !== '' && Number(min) > Number(max)) {
      next.desiredSalaryMax = 'Max salary must be at least min salary.';
    }
    return next;
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    try {
      const res = await uploadService.uploadImage(file, formData.avatar);
      const url = res?.data?.url || res?.url;
      if (url) {
        const profileRes = await authService.updateProfile({ avatar: url });
        const updatedUser = profileRes?.data?.user || profileRes?.user;
        if (updatedUser) updateUser(updatedUser);
        setFormData((prev) => ({ ...prev, avatar: url }));
        setInitialData((prev) => ({ ...prev, avatar: url }));
      }
      toast.success('Profile photograph updated!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to upload photograph.');
    } finally {
      setAvatarUploading(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const handleCvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCvUploading(true);
    try {
      const res = await uploadService.uploadCV(file, formData.cvUrl);
      const url = res?.data?.url || res?.url;
      if (url) {
        const profileRes = await authService.updateProfile({ cvUrl: url });
        const updatedUser = profileRes?.data?.user || profileRes?.user;
        if (updatedUser) updateUser(updatedUser);
        setFormData((prev) => ({ ...prev, cvUrl: url }));
        setInitialData((prev) => ({ ...prev, cvUrl: url }));
      }
      toast.success('Resume uploaded (optional).');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to upload resume.');
    } finally {
      setCvUploading(false);
      if (cvInputRef.current) cvInputRef.current.value = '';
    }
  };

  const handleRemoveCv = async () => {
    try {
      const res = await authService.updateProfile({ cvUrl: '' });
      const updatedUser = res?.data?.user || res?.user;
      if (updatedUser) updateUser(updatedUser);
      setFormData((prev) => ({ ...prev, cvUrl: '' }));
      setInitialData((prev) => ({ ...prev, cvUrl: '' }));
      toast.success('Resume removed.');
    } catch {
      toast.error('Failed to remove resume.');
    }
  };

  const handleGetMyLocation = async () => {
    if (!navigator.geolocation) {
      toast.error(isTa ? 'உலாவியில் இருப்பிட சேவை இல்லை.' : 'Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    try {
      const pos = await new Promise((res, rej) =>
        navigator.geolocation.getCurrentPosition(res, rej, {
          enableHighAccuracy: true,
          timeout: 12000,
        })
      );
      const { latitude: lat, longitude: lng } = pos.coords;
      let addressStr = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      let cityStr = '';
      let districtStr = '';

      try {
        const resp = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
          { headers: { Accept: 'application/json' } }
        );
        const geo = await resp.json();
        const addr = geo?.address || {};
        cityStr = addr.town || addr.city || addr.village || addr.suburb || '';
        districtStr =
          (addr.state_district ? addr.state_district.replace(/\s+District$/i, '') : '') ||
          addr.county ||
          '';
        if (geo?.display_name) {
          addressStr = geo.display_name.split(',').slice(0, 3).join(', ');
        }
      } catch {
        // Coordinate fallback
      }

      const payload = {
        location: addressStr,
        ...(cityStr ? { city: cityStr } : {}),
        ...(districtStr ? { district: districtStr } : {}),
        coordinates: { lat, lng },
      };
      const res = await authService.updateProfile(payload);
      const updatedUser = res?.data?.user || res?.user;
      if (updatedUser) {
        updateUser(updatedUser);
        const synced = buildForm(updatedUser);
        setFormData(synced);
        setInitialData(synced);
      }
      toast.success(isTa ? 'உங்கள் இருப்பிடம் சேமிக்கப்பட்டது!' : 'Location detected and saved!');
    } catch {
      toast.error(
        isTa
          ? 'இருப்பிடத்தைப் பெற முடியவில்லை. கைமுறையாக உள்ளிடவும்.'
          : 'Could not get location. Please click Enter Manually.'
      );
    } finally {
      setLocating(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error('Please fix the highlighted fields.');
      return;
    }

    setSaving(true);
    try {
      const composedLocation =
        formData.location.trim() ||
        [formData.city.trim(), formData.district.trim()].filter(Boolean).join(', ');

      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        phone: formData.phone.trim(),
        gender: formData.gender || undefined,
        maritalStatus: formData.maritalStatus || undefined,
        age: formData.age !== '' ? Number(formData.age) : undefined,
        district: formData.district,
        city: formData.city.trim(),
        location: composedLocation,
        qualification: formData.qualification || undefined,
        title: formData.title.trim() || formData.preferredJobTitles[0] || '',
        preferredJobTitles: formData.preferredJobTitles,
        bio: formData.bio.trim(),
        experience: formData.experience || undefined,
        skills: formData.skills,
        jobPreferences: {
          types: formData.preferredTypes,
          locations: formData.preferredLocations,
        },
        desiredSalary: {
          min: formData.desiredSalaryMin !== '' ? Number(formData.desiredSalaryMin) : undefined,
          max: formData.desiredSalaryMax !== '' ? Number(formData.desiredSalaryMax) : undefined,
          currency: formData.desiredSalaryCurrency || 'INR',
        },
      };

      const res = await authService.updateProfile(payload);
      const updatedUser = res?.data?.user || res?.user;
      if (updatedUser) {
        updateUser(updatedUser);
        const synced = buildForm(updatedUser);
        setFormData(synced);
        setInitialData(synced);
      }
      setIsEditing(false);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = useCallback(() => {
    setFormData(initialData);
    setErrors({});
    setIsEditing(false);
  }, [initialData]);

  if (!user) return null;

  const qualificationLabel =
    QUALIFICATION_OPTIONS.find((q) => q.value === user.qualification)?.label ||
    user.qualification ||
    'Not specified';
  const experienceLabel =
    EXPERIENCE_LEVELS.find((l) => l.value === user.experience)?.label ||
    user.experience ||
    'Not specified';

  const hasDesiredSalary =
    user.desiredSalary &&
    (user.desiredSalary.min != null || user.desiredSalary.max != null);
  const salarySummary = hasDesiredSalary
    ? `${user.desiredSalary.currency === 'INR' ? '₹' : `${user.desiredSalary.currency || '₹'} `}${
        user.desiredSalary.min != null ? Number(user.desiredSalary.min).toLocaleString('en-IN') : '0'
      }${
        user.desiredSalary.max != null
          ? ` – ${Number(user.desiredSalary.max).toLocaleString('en-IN')}`
          : '+'
      } / mo`
    : 'Not specified';

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header Profile Identity + Completeness Card */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="relative">
              {formData.avatar ? (
                <img
                  src={resolveMediaUrl(formData.avatar)}
                  alt={`${user.firstName} ${user.lastName}`}
                  className="h-20 w-20 rounded-2xl border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-900 text-xl font-bold text-white">
                  {getInitials(user.firstName, user.lastName)}
                </div>
              )}
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                disabled={avatarUploading}
                aria-label="Upload profile photo"
                className="absolute -right-2 -bottom-2 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
              >
                {avatarUploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Camera className="h-3.5 w-3.5" />
                )}
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-bold tracking-wider text-primary-700 uppercase">
                {isTa ? 'என் சுயவிவரம்' : 'My Profile'}
              </p>
              <h1 className="mt-0.5 truncate text-2xl font-extrabold tracking-tight text-slate-950">
                {user.firstName} {user.lastName}
              </h1>
              <p className="mt-0.5 truncate text-sm font-medium text-slate-600">
                {user.title ? decodeHtml(user.title) : (isTa ? 'உங்கள் பணிப் பிரிவைச் சேர்க்கவும்' : 'Add your preferred role or trade')}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                {(user.district || user.location) && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-primary-600" />
                    {user.city && user.district
                      ? `${user.city}, ${user.district}`
                      : user.district || user.location}
                  </span>
                )}
                {user.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {user.phone}
                  </span>
                )}
              </div>
              {/* Demographics: Gender | Marital Status | Age */}
              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-primary-600" />
                  {user.gender
                    ? user.gender === 'female'
                      ? isTa ? 'பெண்' : 'Female'
                      : user.gender === 'male'
                        ? isTa ? 'ஆண்' : 'Male'
                        : isTa ? 'மற்றவை' : 'Other'
                    : isTa ? 'பாலினம் அமைக்கவில்லை' : 'Gender not set'}
                </span>
                <span className="text-slate-300">|</span>
                <span className="inline-flex items-center gap-1">
                  <Heart className="h-3.5 w-3.5 text-indigo-600" />
                  {user.maritalStatus
                    ? user.maritalStatus === 'married'
                      ? isTa ? 'திருமணமானவர்' : 'Married'
                      : isTa ? 'திருமணமாகாதவர்' : 'Single'
                    : isTa ? 'திருமண நிலை' : 'Status not set'}
                </span>
                <span className="text-slate-300">|</span>
                <span className="tabular-nums">
                  {isTa ? 'வயது: ' : 'Age: '}
                  {user.age || '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {!isEditing && (
              <Link
                to="/candidate/applications"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                {isTa ? 'விண்ணப்பித்த வேலைகள்' : 'Applied Jobs'}
              </Link>
            )}
            {isEditing ? (
              <>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary-700 px-5 text-sm font-bold text-white hover:bg-primary-800 disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      Save Changes
                    </>
                  )}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-slate-950 px-5 text-sm font-bold text-white transition-colors hover:bg-primary-700"
              >
                <Pencil className="h-4 w-4" />
                {isTa ? 'சுயவிவரத்தைத் திருத்து' : 'Edit Profile'}
              </button>
            )}
          </div>
        </div>

        {/* Profile Completeness Bar */}
        <div className="border-t border-slate-100 bg-[#FAF8F4] px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-800">
              {isTa ? 'சுயவிவர முழுமை' : 'Profile Completeness'}:{' '}
              <span className="tabular-nums text-primary-700">{completeness.percent}%</span>
            </span>
            {completeness.missing.length > 0 ? (
              <span className="text-slate-500">
                {isTa ? 'மீதமுள்ளவை' : 'Missing'}: {completeness.missing.join(', ')}
              </span>
            ) : (
              <span className="font-semibold text-emerald-700">
                {isTa ? 'உள்ளூர் வேலைகளுக்கு விண்ணப்பிக்கத் தயார்' : 'Ready for local applications'}
              </span>
            )}
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200">
            <div
              className="h-full rounded-full bg-primary-600 transition-all duration-300"
              style={{ width: `${completeness.percent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Section Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Personal Information */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
          <h2 className="mb-4 text-base font-bold text-slate-950">
            {isTa ? 'தனிப்பட்ட விவரங்கள்' : 'Personal Information'}
          </h2>
          {isEditing ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="firstName" className={labelClass}>First Name</label>
                  <input
                    id="firstName"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleFieldChange}
                    className={inputClass}
                    required
                  />
                  {errors.firstName && (
                    <p className="mt-1 text-xs text-rose-600">{errors.firstName}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="lastName" className={labelClass}>Last Name</label>
                  <input
                    id="lastName"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleFieldChange}
                    className={inputClass}
                    required
                  />
                  {errors.lastName && (
                    <p className="mt-1 text-xs text-rose-600">{errors.lastName}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="phone" className={labelClass}>{isTa ? 'கைபேசி எண்' : 'Mobile Number'}</label>
                <input
                  ref={phoneInputRef}
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleFieldChange}
                  placeholder="+91 98400 00000"
                  className={inputClass}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <span className={labelClass}>{isTa ? 'பாலினம்' : 'Gender'}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { value: 'male', label: isTa ? 'ஆண்' : 'Male' },
                      { value: 'female', label: isTa ? 'பெண்' : 'Female' },
                      { value: 'other', label: isTa ? 'மற்றவை' : 'Other' },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, gender: opt.value }))}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                          formData.gender === opt.value
                            ? 'border-primary-600 bg-primary-50 text-primary-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className={labelClass}>{isTa ? 'திருமண நிலை' : 'Marital Status'}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { value: 'single', label: isTa ? 'திருமணமாகாதவர்' : 'Single' },
                      { value: 'married', label: isTa ? 'திருமணமானவர்' : 'Married' },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, maritalStatus: opt.value }))}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                          formData.maritalStatus === opt.value
                            ? 'border-primary-600 bg-primary-50 text-primary-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="age" className={labelClass}>{isTa ? 'வயது' : 'Age'}</label>
                  <input
                    id="age"
                    name="age"
                    type="number"
                    min="14"
                    max="100"
                    value={formData.age}
                    onChange={handleFieldChange}
                    placeholder="e.g. 32"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Email Address</label>
                <input
                  type="email"
                  value={user.email || ''}
                  readOnly
                  className={`${inputClass} cursor-not-allowed bg-slate-100 text-slate-500`}
                />
              </div>
            </div>
          ) : (
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <dt className="text-slate-500">{isTa ? 'முழுப் பெயர்' : 'Full Name'}</dt>
                <dd className="font-semibold text-slate-900">
                  {user.firstName} {user.lastName}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Phone className="h-3.5 w-3.5" /> {isTa ? 'கைபேசி எண்' : 'Mobile Number'}
                  </dt>
                  <dd className="mt-0.5 whitespace-nowrap font-semibold text-slate-900">
                    {user.phone || (isTa ? 'சேர்க்கப்படவில்லை' : 'Not added')}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(true);
                    setTimeout(() => phoneInputRef.current?.focus(), 60);
                  }}
                  className="shrink-0 whitespace-nowrap text-xs font-bold text-primary-600 hover:underline"
                >
                  {isTa ? 'எண் மாற்று' : 'Change Number'}
                </button>
              </div>
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <Mail className="h-3.5 w-3.5" /> {isTa ? 'மின்னஞ்சல்' : 'Email'}
                </dt>
                <dd className="font-medium text-slate-700">{user.email}</dd>
              </div>
            </dl>
          )}
        </section>

        {/* 2. Location */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-950">
            <MapPin className="h-4.5 w-4.5 text-primary-600" />
            <span>{isTa ? 'இருப்பிடம்' : 'Location'}</span>
          </h2>
          {isEditing ? (
            <div className="space-y-4">
              <div>
                <label htmlFor="district" className={labelClass}>Tamil Nadu District</label>
                <select
                  id="district"
                  name="district"
                  value={formData.district}
                  onChange={handleFieldChange}
                  className={inputClass}
                >
                  <option value="">Select district</option>
                  {districts.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="city" className={labelClass}>City / Town / Taluk</label>
                <input
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleFieldChange}
                  placeholder="e.g. T. Nagar, Peelamedu, Tiruchengode"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="location" className={labelClass}>Area / Street Address</label>
                <input
                  id="location"
                  name="location"
                  value={formData.location}
                  onChange={handleFieldChange}
                  placeholder="Optional local area or landmark"
                  className={inputClass}
                />
              </div>
            </div>
          ) : (
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <dt className="text-slate-500">{isTa ? 'மாவட்டம்' : 'District'}</dt>
                <dd className="font-semibold text-slate-900">
                  {user.district || (isTa ? 'குறிப்பிடவில்லை' : 'Not specified')}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <dt className="text-slate-500">{isTa ? 'நகரம் / ஊர்' : 'City / Town'}</dt>
                <dd className="font-semibold text-slate-900">
                  {user.city || (isTa ? 'குறிப்பிடவில்லை' : 'Not specified')}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 pb-1">
                <dt className="text-slate-500">{isTa ? 'உங்கள் இருப்பிடம்' : 'Your Location'}</dt>
                <dd className="text-right font-medium text-slate-700">
                  {user.location || (isTa ? 'குறிப்பிடவில்லை' : 'Not specified')}
                </dd>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleGetMyLocation}
                  disabled={locating}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-primary-200 bg-primary-50/70 px-3 py-2 text-xs font-bold text-primary-700 hover:bg-primary-100 disabled:opacity-50"
                >
                  {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
                  {isTa ? 'என் இருப்பிடம் பெறு' : 'Get My Location'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {isTa ? 'கைமுறையாக உள்ளிடு' : 'Enter Manually'}
                </button>
              </div>
            </dl>
          )}
        </section>

        {/* 3. Education */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-950">
            <GraduationCap className="h-4.5 w-4.5 text-indigo-600" />
            <span>{isTa ? 'கல்வித் தகுதி' : 'Education'}</span>
          </h2>
          {isEditing ? (
            <div>
              <span className={labelClass}>{isTa ? 'அதிகபட்ச கல்வித் தகுதி' : 'Highest Qualification'}</span>
              <div className="flex flex-wrap gap-2">
                {QUALIFICATION_OPTIONS.map((q) => {
                  const selected = formData.qualification === q.value;
                  return (
                    <button
                      key={q.value}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          qualification: selected ? '' : q.value,
                        }))
                      }
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                        selected
                          ? 'border-primary-600 bg-primary-50 text-primary-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {q.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-100 bg-[#FAF8F4] p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase">Qualification</p>
              <p className="mt-1 text-base font-bold text-slate-900">{qualificationLabel}</p>
            </div>
          )}
        </section>

        {/* 4. Resume (Optional) */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-950">
                <FileText className="h-4.5 w-4.5 text-primary-600" />
                <span>{isTa ? 'ரெஸ்யூம் / CV (விருப்பம்)' : 'Resume / CV (Optional)'}</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Not required for shop, delivery, factory, or direct-call roles.
              </p>
            </div>
          </div>

          <div className="mt-4">
            {formData.cvUrl ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                <button
                  type="button"
                  onClick={() => uploadService.openSignedCv(formData.cvUrl)}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:underline"
                >
                  <FileText className="h-4 w-4" />
                  View Uploaded CV
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => cvInputRef.current?.click()}
                    disabled={cvUploading}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveCv}
                    aria-label="Remove resume"
                    className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => cvInputRef.current?.click()}
                disabled={cvUploading}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-[#FAF8F4] px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-primary-400 hover:bg-primary-50/30"
              >
                {cvUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading Resume...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Upload PDF / DOC Resume (Optional)
                  </>
                )}
              </button>
            )}
            <input
              ref={cvInputRef}
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={handleCvUpload}
              className="hidden"
            />
          </div>
        </section>
      </div>

      {/* 5. Employment Information */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
        <h2 className="mb-5 flex items-center gap-2 text-base font-bold text-slate-950">
          <Briefcase className="h-4.5 w-4.5 text-primary-600" />
          <span>{isTa ? 'வேலை விவரம் & விருப்பங்கள்' : 'Employment Information'}</span>
        </h2>

        {isEditing ? (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="title" className={labelClass}>Preferred Job Role</label>
                <input
                  id="title"
                  name="title"
                  value={formData.title}
                  onChange={handleFieldChange}
                  placeholder="e.g. Showroom Sales Executive, CNC Operator, Delivery Rider"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="experience" className={labelClass}>Fresher / Experience Level</label>
                <select
                  id="experience"
                  name="experience"
                  value={formData.experience}
                  onChange={handleFieldChange}
                  className={inputClass}
                >
                  <option value="">Select experience level</option>
                  {EXPERIENCE_LEVELS.filter((l) => l.value !== 'any').map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.value === 'entry' ? 'Fresher / Entry Level' : l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="bio" className={labelClass}>Work Summary / Bio</label>
                <CharacterCounter current={formData.bio.length} max={BIO_MAX} />
              </div>
              <textarea
                id="bio"
                name="bio"
                rows={3}
                maxLength={BIO_MAX}
                value={formData.bio}
                onChange={handleFieldChange}
                placeholder="Mention past shop/factory work, vehicle license, shift preference..."
                className={`${inputClass} resize-none`}
              />
            </div>

            <div>
              <label className={labelClass}>{isTa ? 'விரும்பும் வேலைப் பிரிவுகள்' : 'Preferred Job Title(s)'}</label>
              <TagInput
                tags={formData.preferredJobTitles}
                onChange={(preferredJobTitles) =>
                  setFormData((prev) => ({
                    ...prev,
                    preferredJobTitles,
                    title: preferredJobTitles[0] || prev.title,
                  }))
                }
                placeholder={isTa ? 'வேலைப் பிரிவு சேர்க்க (Enter)...' : 'Add preferred job title and press Enter...'}
                maxTags={15}
                suggestions={POPULAR_JOB_TITLES}
              />
            </div>

            <div>
              <label className={labelClass}>{isTa ? 'திறன்கள்' : 'Skills'}</label>
              <TagInput
                tags={formData.skills}
                onChange={(skills) => setFormData((prev) => ({ ...prev, skills }))}
                placeholder="Type a skill and press Enter..."
                maxTags={15}
                suggestions={POPULAR_SKILLS}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Preferred Locations</label>
                <TagInput
                  tags={formData.preferredLocations}
                  onChange={(preferredLocations) =>
                    setFormData((prev) => ({ ...prev, preferredLocations }))
                  }
                  placeholder="Add city or district..."
                  maxTags={8}
                  suggestions={['Chennai', 'Coimbatore', 'Tiruppur', 'Madurai', 'Salem', 'Hosur']}
                />
              </div>

              <div>
                <label className={labelClass}>Expected Monthly Salary</label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    name="desiredSalaryMin"
                    type="number"
                    min="0"
                    value={formData.desiredSalaryMin}
                    onChange={handleFieldChange}
                    placeholder="Min ₹"
                    className={inputClass}
                  />
                  <input
                    name="desiredSalaryMax"
                    type="number"
                    min="0"
                    value={formData.desiredSalaryMax}
                    onChange={handleFieldChange}
                    placeholder="Max ₹"
                    className={inputClass}
                  />
                  <select
                    name="desiredSalaryCurrency"
                    value={formData.desiredSalaryCurrency}
                    onChange={handleFieldChange}
                    className={inputClass}
                  >
                    {SALARY_CURRENCIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.value}
                      </option>
                    ))}
                  </select>
                </div>
                {(errors.desiredSalaryMin || errors.desiredSalaryMax) && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.desiredSalaryMin || errors.desiredSalaryMax}
                  </p>
                )}
              </div>
            </div>

            <div>
              <span className={labelClass}>Preferred Work Types</span>
              <div className="flex flex-wrap gap-2">
                {JOB_TYPES.map((jt) => {
                  const selected = formData.preferredTypes.includes(jt.value);
                  return (
                    <button
                      key={jt.value}
                      type="button"
                      onClick={() => togglePreferredType(jt.value)}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                        selected
                          ? 'border-primary-600 bg-primary-50 text-primary-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {jt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-[#FAF8F4] p-4">
                <p className="text-xs font-semibold text-slate-500 uppercase">Experience</p>
                <p className="mt-1 text-sm font-bold text-slate-900">{experienceLabel}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-[#FAF8F4] p-4">
                <p className="text-xs font-semibold text-slate-500 uppercase">Expected Salary</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-emerald-700">
                  {salarySummary}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-[#FAF8F4] p-4">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Preferred Locations
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {user.jobPreferences?.locations?.length
                    ? user.jobPreferences.locations.join(', ')
                    : user.district || 'Open to nearby roles'}
                </p>
              </div>
            </div>

            {user.bio && (
              <div>
                <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  About / Experience Notes
                </p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {user.bio}
                </p>
              </div>
            )}

            <div>
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                {isTa ? 'விரும்பும் வேலைப் பிரிவுகள்' : 'Preferred Job Title(s)'}
              </p>
              {(user.preferredJobTitles?.length > 0 || user.title) ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {(user.preferredJobTitles?.length > 0 ? user.preferredJobTitles : [decodeHtml(user.title)]).map((jt) => (
                    <span
                      key={jt}
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800"
                    >
                      {jt}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-sm text-slate-500">
                  {isTa ? 'இன்னும் சேர்க்கப்படவில்லை.' : 'Not added yet. Click Edit Profile to set preferred roles.'}
                </p>
              )}
            </div>

            <div>
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                {isTa ? 'திறன்கள்' : 'Skills'}
              </p>
              {user.skills?.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {user.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-slate-200 bg-[#FAF8F4] px-3 py-1 text-xs font-semibold text-slate-800"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-sm text-slate-500">
                  No skills added yet. Click Edit Profile to highlight your strengths.
                </p>
              )}
            </div>
          </div>
        )}
      </section>
      {/* Legal Disclaimer */}
      <p className="px-2 text-center text-xs text-slate-500">
        <strong className="text-slate-700">{isTa ? 'பொறுப்புத் துறப்பு: ' : 'Disclaimer: '}</strong>
        {isTa
          ? 'விவரங்களுடன் தொடர்வதன் மூலம் எங்கள் '
          : 'By proceeding with the details, you agree to our '}
        <Link to="/privacy-policy" className="font-semibold text-slate-900 underline">
          {isTa ? 'விதிமுறைகள்' : 'Terms and Conditions'}
        </Link>
        {isTa ? ' மற்றும் ' : ' and '}
        <Link to="/privacy-policy" className="font-semibold text-slate-900 underline">
          {isTa ? 'தனியுரிமைக் கொள்கையை' : 'Privacy Policy'}
        </Link>
        {isTa ? ' ஏற்கிறீர்கள்.' : '.'}
      </p>
    </form>
  );
};

export default CandidateProfilePage;
