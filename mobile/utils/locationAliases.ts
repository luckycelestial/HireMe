import type { DistrictItem } from '../types';

export const TN_LOCATION_ALIASES: Record<string, string> = {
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
  tcode: 'Tiruchengode',
  ngl: 'Kanyakumari',
  kk: 'Kanyakumari',
  ooty: 'The Nilgiris',
  hosur: 'Hosur',
};

export const TN_FALLBACK_DISTRICTS: string[] = [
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
];

export const BLUE_COLLAR_TITLES = [
  'Delivery Executive / Bike Rider',
  'CNC Machine Operator',
  'Electrician',
  'LMV / HMV Driver',
  'Garment Tailor',
  'AC Mechanic & Plumber',
  'Warehouse Packer & Loader',
  'Showroom Sales Girl',
  'Security Guard',
  'Hotel Cook & Kitchen Helper',
];

export function resolveLocationAlias(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  return TN_LOCATION_ALIASES[trimmed.toLowerCase()] || trimmed;
}

export interface SearchSuggestion {
  type: 'district' | 'city' | 'job';
  label: string;
  subtitle?: string;
}

export function getKeywordSuggestions(
  query: string,
  districtsData: DistrictItem[] = []
): SearchSuggestion[] {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];

  const resolved = TN_LOCATION_ALIASES[q];
  const results: SearchSuggestion[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: SearchSuggestion) => {
    const key = `${item.type}:${item.label.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      results.push(item);
    }
  };

  if (districtsData.length > 0) {
    // Match district names (including alias resolution)
    for (const d of districtsData) {
      if (
        d.name.toLowerCase().includes(q) ||
        (resolved && d.name.toLowerCase() === resolved.toLowerCase())
      ) {
        pushUnique({ type: 'district', label: d.name, subtitle: 'District' });
      }
    }

    // Match towns/cities like Tiruchengode, Pollachi, Sivakasi, etc.
    for (const d of districtsData) {
      for (const city of d.cities || []) {
        if (
          city.toLowerCase().includes(q) ||
          (resolved && city.toLowerCase() === resolved.toLowerCase())
        ) {
          pushUnique({
            type: 'city',
            label: city,
            subtitle: d.name,
          });
        }
      }
    }
  } else {
    for (const d of TN_FALLBACK_DISTRICTS) {
      if (d.toLowerCase().includes(q) || (resolved && d.toLowerCase() === resolved.toLowerCase())) {
        pushUnique({ type: 'district', label: d, subtitle: 'District' });
      }
    }
  }

  for (const title of BLUE_COLLAR_TITLES) {
    if (title.toLowerCase().includes(q)) {
      pushUnique({ type: 'job', label: title });
    }
  }

  return results.slice(0, 7);
}
