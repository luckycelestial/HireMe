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
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [waLoading, setWaLoading] = useState(false);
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
              completeSession(data.user, data.accessToken, data.refreshToken);
              toast.success(
                isTa ? 'வாட்ஸ்அப் மூலம் உள்நுழைந்தீர்கள்!' : 'Signed in via WhatsApp!'
              );
              const nextPath = data.isNewUser
                ? '/settings/profile'
                : location.state?.from?.pathname || DASHBOARD_ROUTES[data.user.role] || '/';
              navigate(nextPath, { replace: true });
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
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [shakeForm, setShakeForm] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(formData);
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
            <button
              type="button"
              disabled={isLoading || waLoading}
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

            <button
              type="button"
              onClick={() => setShowEmailForm((prev) => !prev)}
              className="w-full text-center text-xs font-semibold text-[#664939] underline-offset-2 hover:text-[#3D1E10] hover:underline"
            >
              {showEmailForm
                ? isTa
                  ? 'மின்னஞ்சல் உள்நுழைவை மறை'
                  : 'Hide Email & Password'
                : isTa
                  ? 'அல்லது மின்னஞ்சல் மூலம் உள்நுழையவும்'
                  : 'Or sign in with Email & Password'}
            </button>

            {showEmailForm && (
              <form onSubmit={handleSubmit} className="space-y-5 border-t border-[#E4D8C3] pt-4">
          {/* Email */}
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              {isTa ? 'மின்னஞ்சல்' : 'Email'}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="email"
                name="email"
                type="email"
                required
                aria-required="true"
                autoComplete="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-600 dark:bg-slate-700 dark:text-white dark:placeholder-slate-400 dark:focus:border-primary-400"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {isTa ? 'கடவுச்சொல்' : 'Password'}
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300"
              >
                {isTa ? 'கடவுச்சொல் மறந்ததா?' : 'Forgot password?'}
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                aria-required="true"
                autoComplete="current-password"
                placeholder={isTa ? 'கடவுச்சொல்லை உள்ளிடவும்' : 'Enter your password'}
                value={formData.password}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-slate-600 dark:bg-slate-700 dark:text-white dark:placeholder-slate-400 dark:focus:border-primary-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Remember me */}
          <label
            htmlFor="rememberMe"
            className="flex cursor-pointer select-none items-center gap-2 text-sm text-slate-600 dark:text-slate-300"
          >
            <input
              id="rememberMe"
              name="rememberMe"
              type="checkbox"
              checked={formData.rememberMe}
              onChange={handleChange}
              className="h-4 w-4 cursor-pointer rounded border-slate-300 text-primary-600 focus:ring-2 focus:ring-primary-500/40 dark:border-slate-600 dark:bg-slate-700"
            />
            <span>{isTa ? '30 நாட்களுக்கு நினைவில் வைத்திரு' : 'Remember me for 30 days'}</span>
          </label>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500/50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            {isLoading
              ? isTa
                ? 'உள்நுழைகிறது...'
                : 'Signing in...'
              : isTa
                ? 'உள்நுழை'
                : 'Sign In'}
          </button>
            </form>
            )}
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
