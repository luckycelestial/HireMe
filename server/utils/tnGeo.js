/**
 * Tamil Nadu 38-District Geospatial Coordinates & Border Adjacency Graph.
 * Supports Tier 1 (Haversine km distance) and Tier 2 (BFS district hop) sorting.
 */

export const TN_DISTRICT_COORDS = {
  Chennai: [13.0827, 80.2707],
  Coimbatore: [11.0168, 76.9558],
  Madurai: [9.9252, 78.1198],
  Tiruchirappalli: [10.7905, 78.7047],
  Salem: [11.6643, 78.146],
  Tirunelveli: [8.7139, 77.7567],
  Tiruppur: [11.1085, 77.3411],
  Erode: [11.341, 77.7172],
  Vellore: [12.9165, 79.1325],
  Thoothukudi: [8.7642, 78.1348],
  Dindigul: [10.3673, 77.9803],
  Thanjavur: [10.787, 79.1378],
  Chengalpattu: [12.6819, 79.9888],
  Kancheepuram: [12.8342, 79.7036],
  Tiruvallur: [13.1438, 79.9089],
  'Hosur / Krishnagiri': [12.5186, 78.2137],
  Dharmapuri: [12.1211, 78.1582],
  Cuddalore: [11.748, 79.7714],
  Villupuram: [11.9401, 79.4861],
  Kallakurichi: [11.7384, 78.9639],
  Ranipet: [12.927, 79.333],
  Tirupattur: [12.495, 78.567],
  Tiruvannamalai: [12.2253, 79.0747],
  Namakkal: [11.2189, 78.1674],
  Karur: [10.9601, 78.0766],
  Nagapattinam: [10.7672, 79.8449],
  Mayiladuthurai: [11.1018, 79.652],
  Tiruvarur: [10.7726, 79.6368],
  Pudukkottai: [10.3833, 78.8001],
  Sivaganga: [9.8433, 78.4809],
  Ramanathapuram: [9.3639, 78.8395],
  Virudhunagar: [9.5872, 77.9514],
  Theni: [10.0104, 77.4768],
  Tenkasi: [8.959, 77.3152],
  Kanyakumari: [8.0883, 77.5385],
  'The Nilgiris': [11.4916, 76.7337],
  Ariyalur: [11.14, 79.0786],
  Perambalur: [11.2342, 78.8807],
};

export const TN_DISTRICT_GRAPH = {
  Chennai: ['Tiruvallur', 'Kancheepuram', 'Chengalpattu'],
  Tiruvallur: ['Chennai', 'Kancheepuram', 'Ranipet'],
  Kancheepuram: ['Chennai', 'Tiruvallur', 'Chengalpattu', 'Ranipet', 'Tiruvannamalai'],
  Chengalpattu: ['Chennai', 'Kancheepuram', 'Tiruvannamalai', 'Villupuram'],
  Ranipet: ['Tiruvallur', 'Kancheepuram', 'Vellore', 'Tiruvannamalai'],
  Vellore: ['Ranipet', 'Tirupattur', 'Tiruvannamalai'],
  Tirupattur: ['Vellore', 'Tiruvannamalai', 'Hosur / Krishnagiri', 'Dharmapuri'],
  'Hosur / Krishnagiri': ['Tirupattur', 'Dharmapuri', 'Tiruvannamalai'],
  Dharmapuri: ['Hosur / Krishnagiri', 'Tirupattur', 'Tiruvannamalai', 'Salem', 'Erode'],
  Tiruvannamalai: ['Kancheepuram', 'Chengalpattu', 'Villupuram', 'Kallakurichi', 'Dharmapuri', 'Tirupattur', 'Vellore', 'Ranipet'],
  Villupuram: ['Chengalpattu', 'Tiruvannamalai', 'Kallakurichi', 'Cuddalore'],
  Kallakurichi: ['Tiruvannamalai', 'Villupuram', 'Cuddalore', 'Perambalur', 'Salem'],
  Cuddalore: ['Villupuram', 'Kallakurichi', 'Perambalur', 'Ariyalur', 'Mayiladuthurai'],
  Salem: ['Dharmapuri', 'Kallakurichi', 'Perambalur', 'Tiruchirappalli', 'Namakkal', 'Erode'],
  Namakkal: ['Salem', 'Erode', 'Karur', 'Tiruchirappalli', 'Perambalur'],
  Erode: ['The Nilgiris', 'Coimbatore', 'Tiruppur', 'Karur', 'Namakkal', 'Salem', 'Dharmapuri'],
  'The Nilgiris': ['Coimbatore', 'Erode'],
  Coimbatore: ['The Nilgiris', 'Erode', 'Tiruppur'],
  Tiruppur: ['Coimbatore', 'Erode', 'Karur', 'Dindigul'],
  Karur: ['Erode', 'Namakkal', 'Tiruchirappalli', 'Dindigul', 'Tiruppur'],
  Tiruchirappalli: ['Salem', 'Namakkal', 'Karur', 'Dindigul', 'Pudukkottai', 'Thanjavur', 'Ariyalur', 'Perambalur'],
  Perambalur: ['Salem', 'Kallakurichi', 'Cuddalore', 'Ariyalur', 'Tiruchirappalli', 'Namakkal'],
  Ariyalur: ['Cuddalore', 'Perambalur', 'Tiruchirappalli', 'Thanjavur', 'Mayiladuthurai'],
  Mayiladuthurai: ['Cuddalore', 'Ariyalur', 'Thanjavur', 'Tiruvarur', 'Nagapattinam'],
  Nagapattinam: ['Mayiladuthurai', 'Tiruvarur'],
  Tiruvarur: ['Mayiladuthurai', 'Nagapattinam', 'Thanjavur'],
  Thanjavur: ['Ariyalur', 'Tiruchirappalli', 'Pudukkottai', 'Tiruvarur', 'Mayiladuthurai'],
  Pudukkottai: ['Tiruchirappalli', 'Thanjavur', 'Sivaganga', 'Ramanathapuram'],
  Dindigul: ['Tiruppur', 'Karur', 'Tiruchirappalli', 'Madurai', 'Theni'],
  Theni: ['Dindigul', 'Madurai', 'Virudhunagar'],
  Madurai: ['Dindigul', 'Theni', 'Virudhunagar', 'Sivaganga'],
  Sivaganga: ['Pudukkottai', 'Madurai', 'Virudhunagar', 'Ramanathapuram'],
  Ramanathapuram: ['Pudukkottai', 'Sivaganga', 'Virudhunagar', 'Thoothukudi'],
  Virudhunagar: ['Theni', 'Madurai', 'Sivaganga', 'Ramanathapuram', 'Thoothukudi', 'Tirunelveli', 'Tenkasi'],
  Tenkasi: ['Virudhunagar', 'Tirunelveli'],
  Tirunelveli: ['Tenkasi', 'Virudhunagar', 'Thoothukudi', 'Kanyakumari'],
  Thoothukudi: ['Ramanathapuram', 'Virudhunagar', 'Tirunelveli'],
  Kanyakumari: ['Tirunelveli'],
};

const toRad = (deg) => (deg * Math.PI) / 180;

export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function normalizeDistrictName(raw) {
  const q = String(raw || '').trim().toLowerCase();
  if (!q) return '';
  const keys = Object.keys(TN_DISTRICT_COORDS);
  return (
    keys.find((k) => k.toLowerCase() === q) ||
    keys.find((k) => q.includes(k.toLowerCase())) ||
    ''
  );
}

/**
 * Computes BFS hop distance from originDistrict across the 38-district border graph.
 */
export function buildDistrictHopMap(originDistrict) {
  const normalized = normalizeDistrictName(originDistrict);
  const hops = new Map();
  if (!normalized) return hops;

  const queue = [[normalized, 1]];
  hops.set(normalized, 1);

  while (queue.length > 0) {
    const [curr, dist] = queue.shift();
    for (const neighbor of TN_DISTRICT_GRAPH[curr] || []) {
      if (!hops.has(neighbor)) {
        hops.set(neighbor, dist + 1);
        queue.push([neighbor, dist + 1]);
      }
    }
  }
  return hops;
}

export function scoreJobProximity(job, { originDistrict, originCity, lat, lng, hopMap }) {
  const jobCity = String(job.city || '').trim().toLowerCase();
  const jobDist = normalizeDistrictName(job.district || job.location);

  let hopRank = 99;
  if (originCity && jobCity && jobCity === originCity.toLowerCase()) {
    hopRank = 0;
  } else if (jobDist && hopMap?.has(jobDist)) {
    hopRank = hopMap.get(jobDist);
  }

  let distanceKm = null;
  const targetCoords = jobDist ? TN_DISTRICT_COORDS[jobDist] : null;
  const originCoords =
    Number.isFinite(lat) && Number.isFinite(lng)
      ? [lat, lng]
      : originDistrict && TN_DISTRICT_COORDS[originDistrict]
        ? TN_DISTRICT_COORDS[originDistrict]
        : null;

  if (originCoords && targetCoords) {
    distanceKm = Math.round(haversineKm(originCoords[0], originCoords[1], targetCoords[0], targetCoords[1]));
  }

  return { hopRank, distanceKm };
}
