import { Link, useLocation } from 'react-router-dom';
import { Loader2, MessageCircle } from 'lucide-react';
import { usePreferences } from '../../hooks/usePreferences';
import { useWhatsappAuth } from '../../hooks/useWhatsappAuth';
import WhatsappAuthModals from '../../components/auth/WhatsappAuthModals';

const LoginPage = () => {
  const { language, setLanguage } = usePreferences();
  const isTa = language === 'ta';
  const location = useLocation();
  const loginMode =
    new URLSearchParams(location.search).get('mode') === 'employer' ? 'company' : 'candidate';

  const {
    waSession,
    waLoading,
    startWhatsappAuth,
    closeWaModal,
    pendingProfileAuth,
    onboarding,
  } = useWhatsappAuth(loginMode);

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
            onClick={() => startWhatsappAuth(loginMode)}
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

        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          {isTa ? 'கணக்கு இல்லையா?' : "Don't have an account?"}{' '}
          <Link to="/register" className="font-semibold text-primary-600 hover:underline dark:text-primary-400">
            {isTa ? 'புதிய கணக்கு தொடங்குங்கள்' : 'Create one'}
          </Link>
        </p>

        <WhatsappAuthModals
          isTa={isTa}
          waSession={waSession}
          closeWaModal={closeWaModal}
          pendingProfileAuth={pendingProfileAuth}
          onboarding={onboarding}
        />
      </div>
    </div>
  );
};

export default LoginPage;
