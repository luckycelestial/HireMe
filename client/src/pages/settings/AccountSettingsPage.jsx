import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Languages,
  Shield,
  UserCheck,
  Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import * as authService from '../../api/authService';
import ConfirmModal from '../../components/common/ConfirmModal';
import NotificationSettingsPage from './NotificationSettingsPage';

const AccountSettingsPage = () => {
  const { user, isCompany, isCandidate, logout, logoutAll, updateUser } = useAuth();
  const { language, setLanguage } = usePreferences();
  const navigate = useNavigate();
  const isTa = language === 'ta';

  const [savingLang, setSavingLang] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [jobCount, setJobCount] = useState(0);
  const [applicationCount, setApplicationCount] = useState(0);

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const res = await authService.getMe();
        const me = res?.data?.user || res?.user;
        const activeJobCount = res?.data?.activeJobCount ?? res?.activeJobCount ?? 0;
        const appCount = res?.data?.applicationCount ?? res?.applicationCount ?? 0;
        if (isCompany) setJobCount(activeJobCount);
        if (isCandidate) setApplicationCount(appCount);
        if (me) updateUser(me);
      } catch {
        // Non-critical
      }
    };
    fetchCounts();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLanguageSelect = async (lang) => {
    if (lang === language) return;
    setLanguage(lang);
    setSavingLang(true);
    try {
      const res = await authService.updateProfile({ preferredLanguage: lang });
      const updatedUser = res?.data?.user || res?.user;
      if (updatedUser) updateUser(updatedUser);
      toast.success(lang === 'ta' ? 'மொழி தமிழ் என மாற்றப்பட்டது' : 'Language switched to English');
    } catch {
      toast.success(lang === 'ta' ? 'மொழி தமிழ் என மாற்றப்பட்டது' : 'Language switched to English');
    } finally {
      setSavingLang(false);
    }
  };

  const handleDeleteAccount = async (password) => {
    setDeleting(true);
    try {
      await authService.deleteAccount({ password });
      setDeleteModalOpen(false);
      await logout();
      navigate('/');
      toast.success('Account deleted.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to delete account.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Account Information */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-950">
              <Mail className="h-4.5 w-4.5 text-primary-600" />
              <span>{isTa ? 'கணக்கு விவரங்கள்' : 'Account Information'}</span>
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {isTa
                ? 'உங்கள் பதிவு செய்யப்பட்ட மின்னஞ்சல் மற்றும் கணக்கு வகை.'
                : 'Your login email and registered account role.'}
            </p>
          </div>
          {isCandidate && (
            <Link
              to="/candidate/profile"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <UserCheck className="h-3.5 w-3.5 text-primary-600" />
              {isTa ? 'சுயவிவரத்தைத் திருத்து' : 'Edit Work Profile'}
            </Link>
          )}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-[#FAF8F4] p-4">
            <p className="text-xs font-semibold text-slate-500 uppercase">
              {user?.email?.endsWith('@phone.hireme.local') || !user?.email
                ? isTa
                  ? 'கைபேசி எண்'
                  : 'Mobile Number'
                : isTa
                  ? 'மின்னஞ்சல் முகவரி'
                  : 'Email Address'}
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {user?.email?.endsWith('@phone.hireme.local')
                ? user?.phone || '—'
                : user?.email || user?.phone || '—'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-[#FAF8F4] p-4">
            <p className="text-xs font-semibold text-slate-500 uppercase">
              {isTa ? 'கணக்கு வகை' : 'Account Role'}
            </p>
            <p className="mt-1 text-sm font-bold capitalize text-slate-900">
              {user?.role === 'candidate'
                ? isTa
                  ? 'வேலை தேடுநர் (Candidate)'
                  : 'Job Seeker (Candidate)'
                : user?.role || 'User'}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Language Preference */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-950">
              <Languages className="h-4.5 w-4.5 text-primary-600" />
              <span>{isTa ? 'மொழி விருப்பம்' : 'Language Preference'}</span>
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {isTa
                ? 'ஆங்கிலம் மற்றும் தமிழ் இடையே எப்போது வேண்டுமானாலும் மாற்றலாம்.'
                : 'Choose whether ThiranJobs displays labels in English or தமிழ்.'}
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              disabled={savingLang}
              onClick={() => handleLanguageSelect('en')}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                language === 'en'
                  ? 'bg-white text-slate-950 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English
            </button>
            <button
              type="button"
              disabled={savingLang}
              onClick={() => handleLanguageSelect('ta')}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                language === 'ta'
                  ? 'bg-white text-slate-950 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              தமிழ் (Tamil)
            </button>
          </div>
        </div>
      </section>

      {/* 3. Notification Preferences */}
      <div id="notifications">
        <NotificationSettingsPage />
      </div>

      {/* 4. Active Session / Sign Out */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-slate-950">
            {isTa ? 'அமர்வு & வெளியேறுதல்' : 'Sessions & Sign Out'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Sign out of this browser or revoke access across all signed-in devices.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={logoutAll}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Sign Out All Devices
          </button>
          <button
            type="button"
            onClick={logout}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-slate-950 px-4 text-xs font-bold text-white hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            {isTa ? 'வெளியேறு' : 'Log Out'}
          </button>
        </div>
      </section>

      {/* 6. Account Deletion */}
      <section className="rounded-2xl border border-rose-200 bg-rose-50/30 p-6">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-rose-600" />
          <h2 className="text-base font-bold text-rose-800">Delete Account</h2>
        </div>
        <p className="mt-2 text-sm text-slate-700">
          Permanently remove your profile
          {isCompany && (
            <>
              , {jobCount} job listing{jobCount !== 1 ? 's' : ''}, and related applications
            </>
          )}
          {isCandidate && (
            <>
              , {applicationCount} application{applicationCount !== 1 ? 's' : ''}, and all saved jobs
            </>
          )}
          . This action cannot be undone.
        </p>

        <button
          type="button"
          onClick={() => setDeleteModalOpen(true)}
          className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-rose-600 px-4 text-xs font-bold text-white transition-colors hover:bg-rose-700"
        >
          Delete My Account
        </button>
      </section>

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDeleteAccount}
        title="Delete Account Permanently"
        message="Enter your current password to confirm permanent account deletion."
        confirmText="Delete Permanently"
        variant="danger"
        requirePassword
        isLoading={deleting}
      />
    </div>
  );
};

export default AccountSettingsPage;
