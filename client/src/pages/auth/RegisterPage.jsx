import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { User, Building2, ArrowRight, Check, MessageCircle, Loader2 } from 'lucide-react';
import { usePreferences } from '../../hooks/usePreferences';
import { useWhatsappAuth } from '../../hooks/useWhatsappAuth';
import WhatsappAuthModals from '../../components/auth/WhatsappAuthModals';

const ROLE_CARDS = [
  {
    value: 'candidate',
    titleEn: 'Job Seeker',
    titleTa: 'வேலை தேடுபவர்',
    descriptionEn: 'Browse local jobs, apply without a CV, and contact employers directly.',
    descriptionTa: 'உள்ளூர் வேலைகளைப் பார்த்து நேரடியாக விண்ணப்பிக்கவும்.',
    icon: User,
  },
  {
    value: 'company',
    titleEn: 'Employer',
    titleTa: 'நிறுவனம் / உரிமையாளர்',
    descriptionEn: 'Post openings, reach local candidates, and manage applicants.',
    descriptionTa: 'வேலை அறிவிப்புகளை வெளியிட்டு பணியாளர்களைத் தேர்ந்தெடுக்கவும்.',
    icon: Building2,
  },
];

const RegisterPage = () => {
  const [searchParams] = useSearchParams();
  const { language, setLanguage } = usePreferences();
  const isTa = language === 'ta';

  const roleParam = searchParams.get('role');
  const [role, setRole] = useState(
    roleParam && ['candidate', 'company'].includes(roleParam) ? roleParam : 'candidate',
  );

  const {
    waSession,
    waLoading,
    startWhatsappAuth,
    closeWaModal,
    pendingProfileAuth,
    onboarding,
  } = useWhatsappAuth(role);

  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-linear-to-br from-primary-50 to-slate-100 px-4 py-12 dark:from-slate-900 dark:to-slate-800">
      <div className="w-full max-w-[460px] rounded-2xl bg-white p-8 shadow-xl dark:bg-slate-800">
        {/* Language selector */}
        <div className="mb-5 flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 p-1">
          <button
            type="button"
            onClick={() => setLanguage('ta')}
            className={`flex-1 rounded-lg px-3 py-1.5 text-sm font-bold transition-colors ${
              isTa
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
              !isTa
                ? 'bg-primary-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            English
          </button>
        </div>

        {/* Heading */}
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {isTa ? 'ThiranJobs-இல் இணையுங்கள்' : 'Join ThiranJobs'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {isTa
              ? 'நீங்கள் வேலை தேடுபவரா அல்லது நிறுவனமா என்பதைத் தேர்ந்தெடுக்கவும்'
              : 'Choose how you want to use ThiranJobs — verify with WhatsApp'}
          </p>
        </div>

        {/* Role Selector */}
        <div className="space-y-3">
          {ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            const isSelected = role === card.value;
            return (
              <button
                key={card.value}
                type="button"
                onClick={() => setRole(card.value)}
                className={`group flex w-full items-center gap-4 rounded-xl border-2 p-4 text-left transition-all ${
                  isSelected
                    ? 'border-primary-500 bg-primary-50 shadow-sm dark:border-primary-400 dark:bg-primary-900/20'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-600 dark:bg-slate-700'
                }`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    isSelected
                      ? 'bg-primary-100 text-primary-600 dark:bg-primary-800 dark:text-primary-300'
                      : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200 dark:bg-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {isTa ? card.titleTa : card.titleEn}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {isTa ? card.descriptionTa : card.descriptionEn}
                  </p>
                </div>
                {isSelected && (
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-500 text-white">
                    <Check className="h-4 w-4" />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={waLoading}
          onClick={() => startWhatsappAuth(role)}
          className="clay-btn-green mt-6 flex w-full items-center justify-center gap-2 py-3 text-sm font-bold disabled:opacity-60"
        >
          {waLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <MessageCircle className="h-4.5 w-4.5" />
          )}
          <span>
            {isTa
              ? 'WhatsApp மூலம் தொடரவும்'
              : 'Continue with WhatsApp (Mobile Number)'}
          </span>
          <ArrowRight className="h-4 w-4" />
        </button>

        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          {isTa ? 'ஏற்கனவே கணக்கு உள்ளதா?' : 'Already have an account?'}{' '}
          <Link to="/login" className="font-semibold text-primary-600 hover:underline">
            {isTa ? 'உள்நுழைக' : 'Sign in'}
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

export default RegisterPage;
