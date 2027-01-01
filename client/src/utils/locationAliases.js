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

export const TN_SEARCH_DISTRICTS = [
  'Chennai',
  'Coimbatore',
  'Madurai',
  'Tiruchirappalli',
  'Salem',
  'Tiruppur',
  'Erode',
  'Vellore',
  'Thoothukudi',
  'Dindigul',
  'Thanjavur',
  'Chengalpattu',
  'Kancheepuram',
  'Tirunelveli',
  'Hosur / Krishnagiri',
  'Namakkal',
  'Karur',
  'Cuddalore',
  'Kanyakumari',
  'The Nilgiris',
];

export const TN_ALL_DISTRICTS = [
  'Chennai',
  'Coimbatore',
  'Madurai',
  'Tiruchirappalli',
  'Salem',
  'Tirunelveli',
  'Tiruppur',
  'Erode',
  'Vellore',
  'Thoothukudi',
  'Dindigul',
  'Thanjavur',
  'Chengalpattu',
  'Kancheepuram',
  'Tiruvallur',
  'Hosur / Krishnagiri',
  'Dharmapuri',
  'Cuddalore',
  'Villupuram',
  'Kallakurichi',
  'Ranipet',
  'Tirupattur',
  'Tiruvannamalai',
  'Namakkal',
  'Karur',
  'Nagapattinam',
  'Mayiladuthurai',
  'Tiruvarur',
  'Pudukkottai',
  'Sivaganga',
  'Ramanathapuram',
  'Virudhunagar',
  'Theni',
  'Tenkasi',
  'Kanyakumari',
  'The Nilgiris',
  'Ariyalur',
  'Perambalur',
  'Puducherry',
];

export const BLUE_COLLAR_TITLES = [
  'Delivery Executive / Bike Rider',
  'CNC Machine Operator',
  'Electrician',
  'LMV / HMV Driver',
  'Garment Tailor',
  'AC Mechanic & Plumber',
  'Warehouse Packer & Loader',
  'Showroom Sales & Billing',
  'Security Guard',
  'Hotel Cook & Kitchen Helper',
  'Civil Site Supervisor',
  'Office & Tally Assistant',
  'Clinic & Pharmacy Helper',
];

export const getLocationSuggestions = (query) => {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const resolved = TN_LOCATION_ALIASES[q];
  const matches = TN_SEARCH_DISTRICTS.filter((d) => d.toLowerCase().includes(q));
  if (resolved && !matches.includes(resolved)) {
    return [resolved, ...matches].slice(0, 6);
  }
  return matches.slice(0, 6);
};

export const getKeywordSuggestions = (query) => {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const locMatches = getLocationSuggestions(q).map((loc) => ({ type: 'district', label: loc }));
  const titleMatches = BLUE_COLLAR_TITLES.filter((t) => t.toLowerCase().includes(q)).map((t) => ({
    type: 'job',
    label: t,
  }));
  return [...locMatches, ...titleMatches].slice(0, 6);
};
