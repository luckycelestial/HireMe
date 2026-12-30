import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Loader2, User, Building2, ShieldCheck, MessageCircle, ExternalLink, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { usePreferences } from '../../hooks/usePreferences';
import * as authService from '../../api/authService';

const DASHBOARD_ROUTES = {
  candidate: '/jobs',
  company: '/company/dashboard',
  admin: '/admin/dashboard',
};

const DEMO_ACCOUNTS = [
  {
    role: 'candidate',
    label: 'Candidate',
    email: 'ayse@jobboard.com',
    password: 'Demo123!',
    icon: User,
  },
  {
    role: 'company',
    label: 'Company',
    email: 'technova@jobboard.com',
    password: 'Demo123!',
    icon: Building2,
  },
  {
    role: 'admin',
    label: 'Admin',
    email: 'admin@jobboard.com',
    password: 'Admin123!',
    icon: ShieldCheck,
  },
];

const LoginPage = () => {
  const { login, updateUser, completeSession } = useAuth();
  const { language, setLanguage } = usePreferences();
  const isTa = language === 'ta';
  const navigate = useNavigate();
  const location = useLocation();
  const [waSession, setWaSession] = useState(null);
  const [loginMode, setLoginMode] = useState(() =>
    new URLSearchParams(location.search).get('mode') === 'employer' ? 'employer' : 'candidate',
  );
  const [waLoading, setWaLoading] = useState(false);
  const [pendingNameAuth, setPendingNameAuth] = useState(null);
  const [fullNameInput, setFullNameInput] = useState('');
  const [companyNameInput, setCompanyNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const pollRef = useRef(null);

  const stopWaPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => () => stopWaPolling(), []);

  const handleStartWhatsappLogin = async () => {
    setWaLoading(true);
    stopWaPolling();
    try {
      const res = await authService.startWhatsappLogin({
        role: loginMode === 'employer' ? 'company' : 'candidate',
        preferredLanguage: language,
      });
      const session = res?.data;
      if (!session?.sessionId) throw new Error('Could not start WhatsApp verification.');
      setWaSession(session);

      if (session.configured && session.sessionId) {
        pollRef.current = setInterval(async () => {
          try {
            const statusRes = await authService.getWhatsappLoginStatus(session.sessionId);
            const data = statusRes?.data;
            if (data?.status === 'authenticated' && data?.accessToken && data?.user) {
              stopWaPolling();
              setWaSession(null);
              const needsName =
                data.isNewUser ||
                (data.user.firstName === 'HireMe' && data.user.lastName === 'User');
              if (needsName) {
                localStorage.setItem('jb_access_token', data.accessToken);
                localStorage.setItem('jb_refresh_token', data.refreshToken);
                setPendingNameAuth({
                  user: data.user,
                  accessToken: data.accessToken,
                  refreshToken: data.refreshToken,
                });
              } else {
                completeSession(data.user, data.accessToken, data.refreshToken);
                toast.success(
                  isTa ? 'வாட்ஸ்அப் மூலம் உள்நுழைந்தீர்கள்!' : 'Signed in via WhatsApp!'
                );
                const nextPath =
                  location.state?.from?.pathname || DASHBOARD_ROUTES[data.user.role] || '/';
                navigate(nextPath, { replace: true });
              }
            } else if (data?.status === 'expired' || data?.status === 'consumed') {
              stopWaPolling();
              toast.error(
                isTa ? 'குறியீடு காலாவதியானது. மீண்டும் முயற்சிக்கவும்.' : 'Code expired. Please try again.'
              );
              setWaSession(null);
            }
          } catch {
            // keep polling quietly until expiry
          }
        }, 2500);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not start WhatsApp login.');
    } finally {
      setWaLoading(false);
    }
  };

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [shakeForm, setShakeForm] = useState(false);

  const triggerShake = () => {
    setShakeForm(true);
    setTimeout(() => setShakeForm(false), 500);
  };

  const performLogin = async (credentials) => {
    setIsLoading(true);

    try {
      const data = await login(credentials);
      const user = data.user;
      if (user?.preferredLanguage !== language) {
        authService.updateProfile({ preferredLanguage: language }).then((res) => {
          const updated = res?.data?.user || res?.user;
          if (updated) updateUser(updated);
        }).catch(() => {});
      }
      toast.success(isTa ? `வரவேற்கிறோம், ${user.firstName}!` : `Welcome back, ${user.firstName}!`);

      const redirectTo = location.state?.from?.pathname
        || DASHBOARD_ROUTES[user.role]
        || '/';
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.message ||
        (isTa ? 'உள்நுழைவு தோல்வியடைந்தது. மீண்டும் முயற்சிக்கவும்.' : 'Login failed. Please try again.');
      toast.error(message);
      triggerShake();
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async (account) => {
    const credentials = {
      email: account.email,
      password: account.password,
      rememberMe: formData.rememberMe,
    };
    setFormData(credentials);
    await performLogin(credentials);
  };

  const handleCompleteName = async (e) => {
    e.preventDefault();
    if (!pendingNameAuth) return;
    const trimmed = fullNameInput.trim();
    if (trimmed.length < 2) {
      toast.error(isTa ? 'உங்கள் பெயரை உள்ளிடவும்' : 'Please enter your name');
      return;
    }
    const parts = trimmed.split(/\s+/);
    const firstName = parts[0];
    const lastName = parts.slice(1).join(' ') || '.';
    setSavingName(true);
    try {
      const payload = { firstName, lastName };
      if (pendingNameAuth.user.role === 'company' && companyNameInput.trim()) {
        payload.companyName = companyNameInput.trim();
      }
      const res = await authService.updateProfile(payload);
      const updatedUser = res?.data?.user || res?.user || { ...pendingNameAuth.user, ...payload };
      completeSession(updatedUser, pendingNameAuth.accessToken, pendingNameAuth.refreshToken);
      setPendingNameAuth(null);
      toast.success(isTa ? `வரவேற்கிறோம், ${firstName}!` : `Welcome, ${firstName}!`);
      const nextPath =
        updatedUser.role === 'company'
          ? '/company/dashboard'
          : location.state?.from?.pathname || DASHBOARD_ROUTES[updatedUser.role] || '/jobs';
      navigate(nextPath, { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not save name');
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-linear-to-br from-primary-50 to-slate-100 px-4 dark:from-slate-900 dark:to-slate-800">
      <div
        className={`w-full max-w-[440px] rounded-2xl bg-white p-8 shadow-xl dark:bg-slate-800 ${shakeForm ? 'animate-shake' : ''}`}
      >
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
            {isTa ? 'உங்கள் HireMe கணக்கில் உள்நுழையவும்' : 'Sign in to your HireMe account'}
          </p>
        </div>

        {/* Role Mode Switch: Job Seeker (Mobile Only) vs Employer/Admin */}
        <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-xl bg-[#EFE6D8] p-1">
          <button
            type="button"
            onClick={() => setLoginMode('candidate')}
            className={`rounded-lg px-3 py-2 text-xs font-bold transition-all sm:text-sm ${
              loginMode === 'candidate'
                ? 'bg-[#9E1B24] text-white shadow-sm'
                : 'text-[#664939] hover:text-[#3D1E10]'
            }`}
          >
            {isTa ? 'வேலை தேடுபவர்' : 'Job Seeker'}
          </button>
          <button
            type="button"
            onClick={() => setLoginMode('employer')}
            className={`rounded-lg px-3 py-2 text-xs font-bold transition-all sm:text-sm ${
              loginMode === 'employer'
                ? 'bg-[#3D1E10] text-white shadow-sm'
                : 'text-[#664939] hover:text-[#3D1E10]'
            }`}
          >
            {isTa ? 'நிறுவனம் / நிர்வாகி' : 'Employer / Admin'}
          </button>
        </div>

        {loginMode === 'candidate' ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#F5EFE4] p-4 text-center">
              <p className="text-sm font-semibold text-[#3D1E10]">
                {isTa
                  ? 'மின்னஞ்சல் அல்லது கடவுச்சொல் தேவையில்லை'
                  : 'No email or password needed'}
              </p>
              <p className="mt-1 text-xs text-[#664939]">
                {isTa
                  ? 'உங்கள் மொபைல் எண்ணை WhatsApp மூலம் உறுதிசெய்து உடனே உள்நுழையுங்கள்.'
                  : 'Verify your mobile number via WhatsApp to sign in or create your account instantly.'}
              </p>
            </div>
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
                {isTa ? 'WhatsApp மூலம் தொடரவும்' : 'Continue with WhatsApp'}
              </span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#F5EFE4] p-4 text-center">
              <p className="text-sm font-semibold text-[#3D1E10]">
                {isTa
                  ? 'நிறுவனம் / நிர்வாகி உள்நுழைவு'
                  : 'Employer / Admin Sign In'}
              </p>
              <p className="mt-1 text-xs text-[#664939]">
                {isTa
                  ? 'உங்கள் மொபைல் எண்ணை WhatsApp மூலம் உறுதிசெய்து உள்நுழையவும்.'
                  : 'Verify your mobile number via WhatsApp — no password needed.'}
              </p>
            </div>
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
                  ? 'WhatsApp (மொபைல் எண்) மூலம் உள்நுழைவு'
                  : 'Continue with WhatsApp (Mobile Number)'}
              </span>
            </button>
          </div>
        )}

        {pendingNameAuth && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form
              onSubmit={handleCompleteName}
              className="clay-card w-full max-w-sm p-6"
            >
              <h2 className="text-lg font-extrabold text-[#3D1E10]">
                {isTa ? 'உங்கள் பெயர் என்ன?' : 'What is your name?'}
              </h2>
              <p className="mt-1 text-xs text-[#664939]">
                {isTa
                  ? 'தொடர உங்கள் பெயரை உள்ளிடவும்.'
                  : 'Enter your name to finish setting up your account.'}
              </p>
              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  required
                  autoFocus
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  placeholder={isTa ? 'உங்கள் பெயர் (உதா: கார்த்திக்)' : 'Your full name'}
                  className="clay-recessed w-full px-3.5 py-2.5 text-sm font-semibold text-[#3D1E10] outline-none"
                />
                {pendingNameAuth.user.role === 'company' && (
                  <input
                    type="text"
                    required
                    value={companyNameInput}
                    onChange={(e) => setCompanyNameInput(e.target.value)}
                    placeholder={isTa ? 'நிறுவனத்தின் பெயர்' : 'Company / Shop name'}
                    className="clay-recessed w-full px-3.5 py-2.5 text-sm font-semibold text-[#3D1E10] outline-none"
                  />
                )}
                <button
                  type="submit"
                  disabled={savingName}
                  className="clay-btn-primary w-full py-2.5 text-sm font-bold disabled:opacity-60"
                >
                  {savingName ? (isTa ? 'சேமிக்கிறது...' : 'Saving...') : isTa ? 'தொடரவும்' : 'Continue'}
                </button>
              </div>
            </form>
          </div>
        )}

        {waSession && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  stopWaPolling();
                  setWaSession(null);
                }}
                className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
              <h2 className="text-lg font-bold text-slate-900">
                {isTa ? 'WhatsApp சரிபார்ப்பு' : 'Verify via WhatsApp'}
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                {isTa
                  ? 'கீழே உள்ள குறியீட்டை எங்கள் WhatsApp எண்ணிற்கு அனுப்பவும். உடனடியாக உள்நுழையலாம்.'
                  : 'Send the prefilled code below to our WhatsApp number — you will be signed in automatically.'}
              </p>
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center">
                <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
                  {isTa ? 'அனுப்ப வேண்டிய செய்தி' : 'Message to send'}
                </p>
                <p className="mt-1 text-2xl font-extrabold tracking-widest text-emerald-900">
                  {waSession.prefillText}
                </p>
              </div>
              {waSession.configured && waSession.waUrl ? (
                <>
                  <a
                    href={waSession.waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {isTa ? 'WhatsApp திறக்க' : 'Open WhatsApp'}
                  </a>
                  <p className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                    {isTa ? 'உங்கள் செய்திக்காகக் காத்திருக்கிறது...' : 'Waiting for your WhatsApp message...'}
                  </p>
                </>
              ) : (
                <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                  {isTa
                    ? 'WhatsApp வணிக எண் இன்னும் இணைக்கப்படவில்லை. WHATSAPP_BUSINESS_NUMBER அமைக்கவும்.'
                    : 'Set WHATSAPP_BUSINESS_NUMBER, WHATSAPP_VERIFY_TOKEN, and WHATSAPP_APP_SECRET in server/.env to enable live WhatsApp sign-in.'}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Demo Login */}
        <div className="mt-6">
          <div className="relative flex items-center justify-center">
            <div className="w-full border-t border-slate-200 dark:border-slate-700" />
            <span className="shrink-0 whitespace-nowrap bg-white px-3 text-xs font-medium uppercase tracking-wider text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              {isTa ? 'விரைவு டெமோ உள்நுழைவு' : 'Quick Demo Login'}
            </span>
            <div className="w-full border-t border-slate-200 dark:border-slate-700" />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {DEMO_ACCOUNTS.map((account) => {
              const Icon = account.icon;
              const labelTa =
                account.role === 'candidate'
                  ? 'வேலை தேடுநர்'
                  : account.role === 'company'
                    ? 'நிறுவனம்'
                    : 'நிர்வாகி';
              return (
                <button
                  key={account.role}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleDemoLogin(account)}
                  className="flex flex-col items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-primary-400 hover:bg-primary-50 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-700/50 dark:text-slate-200 dark:hover:border-primary-500 dark:hover:bg-primary-900/20 dark:hover:text-primary-300"
                >
                  <Icon className="h-4 w-4" />
                  <span>{isTa ? labelTa : account.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer link */}
        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          {isTa ? 'கணக்கு இல்லையா?' : "Don't have an account?"}{' '}
          <Link
            to="/register"
            className="font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300"
          >
            {isTa ? 'புதிய கணக்கு உருவாக்கு' : 'Create one'}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
