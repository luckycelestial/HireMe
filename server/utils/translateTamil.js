const ROLE_GLOSSARY = [
  [/showroom sales/gi, 'ஷோரூம் விற்பனை'],
  [/sales girl/gi, 'விற்பனைப் பெண்'],
  [/sales executive/gi, 'விற்பனை அதிகாரி'],
  [/sales/gi, 'விற்பனை'],
  [/delivery executive/gi, 'டெலிவரி ஊழியர்'],
  [/delivery rider/gi, 'டெலிவரி ரைடர்'],
  [/delivery/gi, 'டெலிவரி'],
  [/bike rider/gi, 'பைக் ரைடர்'],
  [/cnc machine operator/gi, 'சிஎன்சி இயந்திர இயக்குநர்'],
  [/cnc operator/gi, 'சிஎன்சி ஆபரேட்டர்'],
  [/lathe turner/gi, 'லேத் டர்னர்'],
  [/ladies tailor/gi, 'பெண்கள் தையல்காரர்'],
  [/garment checker/gi, 'ஆடை சரிபார்ப்பாளர்'],
  [/tailor/gi, 'தையல்காரர்'],
  [/security guard/gi, 'பாதுகாவலர்'],
  [/gate supervisor/gi, 'கேட் மேற்பார்வையாளர்'],
  [/billing cashier/gi, 'பில்லிங் காசாளர்'],
  [/receptionist/gi, 'வரவேற்பாளர்'],
  [/cashier/gi, 'காசாளர்'],
  [/billing/gi, 'பில்லிங்'],
  [/ac mechanic/gi, 'ஏசி மெக்கானிக்'],
  [/plumbing technician/gi, 'பிளம்பிங் டெக்னீஷியன்'],
  [/plumber/gi, 'பிளம்பர்'],
  [/electrician/gi, 'எலக்ட்ரீஷியன்'],
  [/maintenance tech/gi, 'பராமரிப்பு தொழில்நுட்பர்'],
  [/commercial driver/gi, 'வணிக ஓட்டுநர்'],
  [/driver/gi, 'ஓட்டுநர்'],
  [/office assistant/gi, 'அலுவலக உதவியாளர்'],
  [/tally accounts/gi, 'டேலி கணக்கு'],
  [/accounts/gi, 'கணக்கு'],
  [/welder/gi, 'வெல்டர்'],
  [/helper/gi, 'உதவியாளர்'],
  [/packing/gi, 'பேக்கிங்'],
  [/technician/gi, 'டெக்னீஷியன்'],
  [/mechanic/gi, 'மெக்கானிக்'],
  [/supervisor/gi, 'மேற்பார்வையாளர்'],
  [/operator/gi, 'ஆபரேட்டர்'],
  [/developer/gi, 'டெவலப்பர்'],
  [/manager/gi, 'மேலாளர்'],
  [/female/gi, 'பெண்'],
  [/male/gi, 'ஆண்'],
];

export function fallbackTranslateToTamil(text) {
  if (!text || typeof text !== 'string') return '';
  let result = text.trim();
  for (const [pattern, replacement] of ROLE_GLOSSARY) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

/**
 * Translates an English job title to Tamil once at write time.
 * Falls back to the built-in Tamil Nadu role glossary if offline/rate-limited.
 */
export async function translateJobTitleToTamil(title) {
  if (!title || typeof title !== 'string') return '';
  const trimmed = title.trim();
  if (!trimmed) return '';
  // Skip if already contains Tamil characters
  if (/[\u0B80-\u0BFF]/.test(trimmed)) return trimmed;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ta&dt=t&q=${encodeURIComponent(trimmed)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const translated = Array.isArray(data?.[0])
        ? data[0].map((part) => part?.[0] || '').join('').trim()
        : '';
      if (translated && /[\u0B80-\u0BFF]/.test(translated)) {
        return translated;
      }
    }
  } catch {
    // Use local role glossary fallback
  }

  return fallbackTranslateToTamil(trimmed);
}
