import { ExternalLink, Loader2, MessageCircle, X } from 'lucide-react';
import { TN_QUALIFICATIONS } from '../../utils/constants';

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

const WhatsappAuthModals = ({
  isTa,
  waSession,
  closeWaModal,
  pendingProfileAuth,
  onboarding,
}) => {
  const {
    fullNameInput,
    setFullNameInput,
    ageInput,
    setAgeInput,
    genderInput,
    setGenderInput,
    maritalInput,
    setMaritalInput,
    districtInput,
    setDistrictInput,
    qualificationInput,
    setQualificationInput,
    companyNameInput,
    setCompanyNameInput,
    savingProfile,
    handleCompleteOnboarding,
  } = onboarding;

  return (
    <>
      {pendingProfileAuth && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#FAF6F0]/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCompleteOnboarding}
            className="clay-card my-auto w-full max-w-md p-6 text-left"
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

      {waSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#FAF6F0]/80 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl dark:bg-slate-800">
            <button
              type="button"
              onClick={closeWaModal}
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
    </>
  );
};

export default WhatsappAuthModals;
