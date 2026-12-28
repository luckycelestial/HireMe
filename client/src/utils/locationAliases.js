export const TN_LOCATION_ALIASES = {
  chn: 'Chennai',
  maa: 'Chennai',
  madras: 'Chennai',
  cbe: 'Coimbatore',
  kovai: 'Coimbatore',
  mdu: 'Madurai',
  try: 'Tiruchirappalli',
  trichy: 'Tiruchirappalli',
  tiruchy: 'Tiruchirappalli',
  slm: 'Salem',
  erd: 'Erode',
  tpr: 'Tiruppur',
  tirupur: 'Tiruppur',
  vlr: 'Vellore',
  tvl: 'Tirunelveli',
  nellai: 'Tirunelveli',
  tnj: 'Thanjavur',
  tanjore: 'Thanjavur',
  tut: 'Thoothukudi',
  tuty: 'Thoothukudi',
  tuticorin: 'Thoothukudi',
  dgl: 'Dindigul',
  cgl: 'Chengalpattu',
  kpm: 'Kancheepuram',
  kanchi: 'Kancheepuram',
  nmk: 'Namakkal',
  ngl: 'Kanyakumari',
  kk: 'Kanyakumari',
  ooty: 'The Nilgiris',
  hosur: 'Hosur',
};

/**
 * Resolves Tamil Nadu city/district abbreviations (e.g. "cbe" -> "Coimbatore",
 * "chn" -> "Chennai") while leaving non-matching queries untouched.
 */
export const resolveLocationAlias = (raw) => {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  return TN_LOCATION_ALIASES[trimmed.toLowerCase()] || trimmed;
};
