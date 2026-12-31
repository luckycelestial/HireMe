import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Loader2, MessageCircle, ExternalLink, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import * as authService from '../../api/authService';
import { TN_QUALIFICATIONS } from '../../utils/constants';
import { getDashboardRoute, getSafePostAuthRedirect } from '../../utils/routes';

const GENDER_OPTIONS = [
  { value: 'male', en: 'Male', ta: 'ஆண்' },
  { value: 'female', en: 'Female', ta: 'பெண்' },
  { value: 'other', en: 'Other', ta: 'மற்றவை' },
];

const MARITAL_OPTIONS = [
  { value: 'single', en: 'Single', ta: 'திருமணமாகாதவர்' },
  { value: 'married', en: 'Married', ta: 'திருமணமானவர்' },
];

const QUALIFICATION_OPTIONS = TN_QUALIFICATIONS.filter((q) => q.value !== 'any');

const LoginPage = () => {
  const { completeSession } = useAuth();
  const { language, setLanguage } = usePreferences();
  const isTa = language === 'ta';
  const navigate = useNavigate();
  const location = useLocation();

  const [waSession, setWaSession] = useState(null);
  const loginMode =
    new URLSearchParams(location.search).get('mode') === 'employer' ? 'employer' : 'candidate';
  const [waLoading, setWaLoading] = useState(false);

  const [pendingProfileAuth, setPendingProfileAuth] = useState(null);
  const [fullNameInput, setFullNameInput] = useState('');
  const [ageInput, setAgeInput] = useState('');
  const [genderInput, setGenderInput] = useState('');
  const [maritalInput, setMaritalInput] = useState('');
  const [districtInput, setDistrictInput] = useState('');
  const [qualificationInput, setQualificationInput] = useState('10th');
  const [companyNameInput, setCompanyNameInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const pollRef = useRef(null);

  const stopWaPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => () => stopWaPolling(), []);

  const handleAuthenticatedWhatsapp = (data) => {
    stopWaPolling();
    sessionStorage.removeItem('hireme_wa_session');
    setWaSession(null);
    const needsOnboarding =
      data.isNewUser ||
      ((data.user.firstName === 'ThiranJobs' || data.user.firstName === 'HireMe') &&
        data.user.lastName === 'User');
    if (needsOnboarding) {
      localStorage.setItem('jb_access_token', data.accessToken);
      localStorage.setItem('jb_refresh_token', data.refreshToken);
      setPendingProfileAuth({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });
    } else {
      completeSession(data.user, data.accessToken, data.refreshToken);
      toast.success(
        isTa ? 'வாட்ஸ்அப் மூலம் உள்நுழைந்தீர்கள்!' : 'Signed in via WhatsApp!',
      );
      const nextPath = getSafePostAuthRedirect(location, data.user.role);
      navigate(nextPath, { replace: true });
    }
  };

  const startPollingWhatsappSession = (session) => {
    if (!session?.configured || !session?.sessionId) return;
    pollRef.current = setInterval(async () => {
      try {
        const statusRes = await authService.getWhatsappLoginStatus(session.sessionId);
        const data = statusRes?.data;
        if (data?.status === 'authenticated' && data?.accessToken && data?.user) {
          handleAuthenticatedWhatsapp(data);
        } else if (data?.status === 'expired' || data?.status === 'consumed') {
          stopWaPolling();
          sessionStorage.removeItem('hireme_wa_session');
          toast.error(
            isTa ? 'குறியீடு காலாவதியானது. மீண்டும் முயற்சிக்கவும்.' : 'Code expired. Please try again.',
          );
          setWaSession(null);
        }
      } catch {
        // keep polling quietly until expiry
      }
    }, 2500);
  };

  const handleStartWhatsappLogin = async () => {
    setWaLoading(true);
    stopWaPolling();
    try {
      const rawSaved = sessionStorage.getItem('hireme_wa_session');
      if (rawSaved) {
        try {
          const saved = JSON.parse(rawSaved);
          if (saved?.sessionId && saved?.expiresAt && new Date(saved.expiresAt).getTime() > Date.now()) {
            const statusRes = await authService.getWhatsappLoginStatus(saved.sessionId);
            const data = statusRes?.data;
            if (data?.status === 'authenticated' && data?.accessToken && data?.user) {
              handleAuthenticatedWhatsapp(data);
              return;
            }
            if (data?.status === 'pending') {
              setWaSession(saved);
              startPollingWhatsappSession(saved);
              return;
            }
          }
        } catch {
          // fall through to creating a fresh session
        }
        sessionStorage.removeItem('hireme_wa_session');
      }

      const res = await authService.startWhatsappLogin({
        role: loginMode === 'employer' ? 'company' : 'candidate',
        preferredLanguage: language,
      });
      const session = res?.data;
      if (!session?.sessionId) throw new Error('Could not start WhatsApp verification.');
      sessionStorage.setItem('hireme_wa_session', JSON.stringify(session));
      setWaSession(session);
      startPollingWhatsappSession(session);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not start WhatsApp login.');
    } finally {
      setWaLoading(false);
    }
  };

  const handleCompleteOnboarding = async (e) => {
    e.preventDefault();
    if (!pendingProfileAuth) return;

    const trimmedName = fullNameInput.trim();
    if (trimmedName.length < 2) {
      toast.error(isTa ? 'உங்கள் பெயரை உள்ளிடவும்' : 'Please enter your name');
      return;
    }

    const isEmployer = pendingProfileAuth.user.role === 'company';
    if (isEmployer && !companyNameInput.trim()) {
      toast.error(isTa ? 'நிறுவனத்தின் பெயரை உள்ளிடவும்' : 'Please enter your company or shop name');
      return;
    }

    if (!isEmployer) {
      const parsedAge = Number(ageInput);
      if (!ageInput || Number.isNaN(parsedAge) || parsedAge < 14 || parsedAge > 100) {
        toast.error(isTa ? 'வயது 14 முதல் 100 வரை இருக்க வேண்டும்' : 'Please enter a valid age (14–100)');
        return;
      }
      if (!genderInput) {
        toast.error(isTa ? 'பாலினத்தைத் தேர்ந்தெடுக்கவும்' : 'Please select your gender');
        return;
      }
      if (!maritalInput) {
        toast.error(isTa ? 'திருமண நிலையைத் தேர்ந்தெடுக்கவும்' : 'Please select your marital status');
        return;
      }
    }

    const parts = trimmedName.split(/\s+/);
    const firstName = parts[0];
    const lastName = parts.slice(1).join(' ');

    setSavingProfile(true);
    try {
      const payload = {
        firstName,
        lastName,
        preferredLanguage: language,
      };

      if (districtInput.trim()) {
        payload.district = districtInput.trim();
        payload.location = districtInput.trim();
      }

      if (isEmployer) {
        payload.companyName = companyNameInput.trim();
      } else {
        payload.age = Number(ageInput);
        payload.gender = genderInput;
        payload.maritalStatus = maritalInput;
        if (qualificationInput) {
          payload.qualification = qualificationInput;
        }
      }

      const res = await authService.updateProfile(payload);
      const updatedUser = res?.data?.user || res?.user || { ...pendingProfileAuth.user, ...payload };
      completeSession(updatedUser, pendingProfileAuth.accessToken, pendingProfileAuth.refreshToken);
      setPendingProfileAuth(null);
      toast.success(isTa ? `வரவேற்கிறோம், ${firstName}!` : `Welcome, ${firstName}!`);
      const nextPath =
        updatedUser.role === 'company'
          ? getDashboardRoute('company')
          : getSafePostAuthRedirect(location, updatedUser.role);
      navigate(nextPath, { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not save profile');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-linear-to-br from-primary-50 to-slate-100 px-4 dark:from-slate-900 dark:to-slate-800">
      <div className="w-full max-w-[440px] rounded-2xl bg-white p-8 shadow-xl dark:bg-slate-800">
        {/* Language Prompt */}
        <div className="mb-5 flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 p-1">
          <button
            type="button"
            onClick={() => setLanguage('ta')}
            className={`flex-1 rounded-lg px-3 py-1.5 text-sm font-bold transition-colors ${
              language === 'ta'
                ? 'bg-primary-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            தமிழ்
          </button>
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`flex-1 rounded-lg px-3 py-1.5 text-sm font-bold transition-colors ${
              language === 'en'
                ? 'bg-primary-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            English
          </button>
        </div>

        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {isTa ? 'மீண்டும் வரவேற்கிறோம்' : 'Welcome Back'}
          </h1>
          <p className="mt-2 text-slate-500 dark:text-slate-400">
            {isTa
              ? 'உங்கள் ThiranJobs கணக்கில் WhatsApp மூலம் உள்நுழையவும்'
              : 'Sign in to your ThiranJobs account via WhatsApp'}
          </p>
        </div>

        <div className="space-y-4">
          <button
            type="button"
            disabled={waLoading}
            onClick={handleStartWhatsappLogin}
            className="clay-btn-green flex w-full items-center justify-center gap-2 py-3 text-sm font-bold disabled:opacity-60"
          >
            {waLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MessageCircle className="h-4.5 w-4.5" />
            )}
            <span>
              {isTa
                ? 'WhatsApp (மொபைல் எண்) மூலம் தொடரவும்'
                : 'Continue with WhatsApp (Mobile Number)'}
            </span>
          </button>
        </div>

        {pendingProfileAuth && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
            <form
              onSubmit={handleCompleteOnboarding}
              className="clay-card my-auto w-full max-w-md p-6"
            >
              <h2 className="text-lg font-extrabold text-[#3D1E10]">
                {isTa ? 'உங்கள் சுயவிவரத்தை முழுமையாக்குங்கள்' : 'Complete your profile'}
              </h2>
              <p className="mt-1 text-xs text-[#664939]">
                {isTa
                  ? 'தொடர உங்கள் அடிப்படை விவரங்களை உள்ளிடவும்.'
                  : 'Tell us a few quick details to finish setting up your account.'}
              </p>

              <div className="mt-4 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#523324]">
                    {isTa ? 'முழுப் பெயர் *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={fullNameInput}
                    onChange={(e) => setFullNameInput(e.target.value)}
                    placeholder={isTa ? 'உதா: கார்த்திக்' : 'e.g. Karthik S'}
                    className="clay-recessed w-full px-3.5 py-2.5 text-sm font-semibold text-[#3D1E10] outline-none"
                  />
                </div>

                {pendingProfileAuth.user.role === 'company' ? (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#523324]">
                        {isTa ? 'நிறுவனம் / கடையின் பெயர் *' : 'Company / Shop Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={companyNameInput}
                        onChange={(e) => setCompanyNameInput(e.target.value)}
                        placeholder={isTa ? 'உதா: ஸ்ரீ லக்ஷ்மி சில்க்ஸ்' : 'e.g. Sri Lakshmi Silks'}
                        className="clay-recessed w-full px-3.5 py-2.5 text-sm font-semibold text-[#3D1E10] outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#523324]">
                        {isTa ? 'மாவட்டம் / நகரம்' : 'District / City'}
                      </label>
                      <input
                        type="text"
                        value={districtInput}
                        onChange={(e) => setDistrictInput(e.target.value)}
                        placeholder={isTa ? 'உதா: சென்னை, கோயம்புத்தூர்' : 'e.g. Chennai, Salem'}
                        className="clay-recessed w-full px-3.5 py-2.5 text-sm font-semibold text-[#3D1E10] outline-none"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#523324]">
                          {isTa ? 'வயது *' : 'Age *'}
                        </label>
                        <input
                          type="number"
                          min={14}
                          max={100}
                          required
                          value={ageInput}
                          onChange={(e) => setAgeInput(e.target.value)}
                          placeholder="24"
                          className="clay-recessed w-full px-3.5 py-2.5 text-sm font-semibold text-[#3D1E10] outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#523324]">
                          {isTa ? 'மாவட்டம் / ஊர்' : 'District / Town'}
                        </label>
                        <input
                          type="text"
                          value={districtInput}
                          onChange={(e) => setDistrictInput(e.target.value)}
                          placeholder={isTa ? 'உதா: சேலம்' : 'e.g. Salem'}
                          className="clay-recessed w-full px-3.5 py-2.5 text-sm font-semibold text-[#3D1E10] outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#523324]">
                        {isTa ? 'பாலினம் *' : 'Gender *'}
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {GENDER_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setGenderInput(opt.value)}
                            className={`rounded-xl px-2.5 py-2 text-xs font-bold transition-colors ${
                              genderInput === opt.value
                                ? 'bg-[#9E1B24] text-white'
                                : 'bg-[#EFE6D8] text-[#523324] hover:bg-[#E5DACA]'
                            }`}
                          >
                            {isTa ? opt.ta : opt.en}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#523324]">
                        {isTa ? 'திருமண நிலை *' : 'Marital Status *'}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {MARITAL_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setMaritalInput(opt.value)}
                            className={`rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                              maritalInput === opt.value
                                ? 'bg-[#2B140A] text-white'
                                : 'bg-[#EFE6D8] text-[#523324] hover:bg-[#E5DACA]'
                            }`}
                          >
                            {isTa ? opt.ta : opt.en}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#523324]">
                        {isTa ? 'கல்வித் தகுதி' : 'Qualification'}
                      </label>
                      <select
                        value={qualificationInput}
                        onChange={(e) => setQualificationInput(e.target.value)}
                        className="clay-recessed w-full px-3.5 py-2.5 text-sm font-semibold text-[#3D1E10] outline-none"
                      >
                        {QUALIFICATION_OPTIONS.map((q) => (
                          <option key={q.value} value={q.value}>
                            {q.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="clay-btn-primary w-full py-2.5 text-sm font-bold disabled:opacity-60"
                >
                  {savingProfile
                    ? isTa
                      ? 'சேமிக்கிறது...'
                      : 'Saving...'
                    : isTa
                      ? 'சேமித்து தொடரவும்'
                      : 'Save & Continue'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Register link */}
        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          {isTa ? 'கணக்கு இல்லையா?' : "Don't have an account?"}{' '}
          <Link to="/register" className="font-semibold text-primary-600 hover:underline dark:text-primary-400">
            {isTa ? 'புதிய கணக்கு தொடங்குங்கள்' : 'Create one'}
          </Link>
        </p>

        {/* WhatsApp Verification Modal */}
        {waSession && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  stopWaPolling();
                  setWaSession(null);
                }}
                aria-label="Close"
                className="absolute top-3 right-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <MessageCircle className="h-6 w-6" />
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {isTa ? 'WhatsApp மூலம் உறுதிசெய்க' : 'Verify via WhatsApp'}
              </h3>

              {waSession.configured && waSession.waUrl ? (
                <>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    {isTa
                      ? 'கீழே உள்ள பட்டனை அழுத்தி WhatsApp-இல் இந்தக் குறியீட்டை அனுப்பவும். அனுப்பியவுடன் தானாக உள்நுழையும்.'
                      : 'Tap the button below and press Send in WhatsApp. You will be signed in automatically.'}
                  </p>
                  <div className="my-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 font-mono text-lg font-bold tracking-wider text-emerald-800">
                    {waSession.prefillText}
                  </div>
                  <a
                    href={waSession.waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
                  >
                    <span>{isTa ? 'WhatsApp திறக்கவும்' : 'Open WhatsApp & Send'}</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <p className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>{isTa ? 'உங்கள் செய்திக்காக காத்திருக்கிறது...' : 'Waiting for your WhatsApp message...'}</span>
                  </p>
                </>
              ) : (
                <p className="mt-3 text-sm text-amber-700">
                  {isTa
                    ? 'WhatsApp உள்நுழைவு இன்னும் அமைக்கப்படவில்லை.'
                    : 'WhatsApp login is not configured on the server yet.'}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
