import { TN_LOCATION_ALIASES } from './tnData.js';

/**
 * Lightweight, zero-dependency Bloom Filter using double-hashing (FNV-1a + DJB2).
 * Guarantees zero false negatives: if `mightContain(item)` returns `false`,
 * the item is definitely not in the indexed set.
 */
export class BloomFilter {
  constructor(size = 16384, hashCount = 4) {
    this.size = size;
    this.hashCount = hashCount;
    this.bits = new Uint8Array(Math.ceil(size / 8));
  }

  _hash1(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  _hash2(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i += 1) {
      h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    }
    return (h >>> 0) || 1;
  }

  _positions(value) {
    const key = String(value).toLowerCase().trim();
    const h1 = this._hash1(key);
    const h2 = this._hash2(key);
    const pos = new Array(this.hashCount);
    for (let i = 0; i < this.hashCount; i += 1) {
      pos[i] = (h1 + i * h2) % this.size;
    }
    return pos;
  }

  add(value) {
    if (!value) return;
    for (const bit of this._positions(value)) {
      this.bits[bit >> 3] |= 1 << (bit & 7);
    }
  }

  /**
   * Indexes a string, its word tokens, and 3-to-8 char prefixes so partial
   * prefix searches (e.g. "coi" -> "coimbatore") never false-negative.
   */
  addTextWithPrefixes(text) {
    if (!text || typeof text !== 'string') return;
    const tokens = text
      .toLowerCase()
      .split(/[\s,./()\-_]+/)
      .filter((t) => t.length >= 2);
    for (const token of tokens) {
      this.add(token);
      const maxPrefix = Math.min(token.length, 8);
      for (let len = 3; len <= maxPrefix; len += 1) {
        this.add(token.slice(0, len));
      }
    }
  }

  mightContain(value) {
    if (!value) return true;
    const key = String(value).toLowerCase().trim();
    if (key.length < 3) return true;
    for (const bit of this._positions(key)) {
      if ((this.bits[bit >> 3] & (1 << (bit & 7))) === 0) {
        return false;
      }
    }
    return true;
  }
}

let cachedFilter = null;
let lastBuiltAt = 0;
const TTL_MS = 60_000;

export const invalidateJobBloomFilter = () => {
  cachedFilter = null;
  lastBuiltAt = 0;
};

export const getJobBloomFilter = async (JobModel) => {
  const now = Date.now();
  if (cachedFilter && now - lastBuiltAt < TTL_MS) {
    return cachedFilter;
  }

  const jobs = await JobModel.find({
    isActive: true,
    approvalStatus: { $in: ['approved', null] },
  })
    .select('title location district city category skills')
    .lean();

  const bf = new BloomFilter(16384, 4);
  for (const job of jobs) {
    bf.addTextWithPrefixes(job.title);
    bf.addTextWithPrefixes(job.location);
    bf.addTextWithPrefixes(job.district);
    bf.addTextWithPrefixes(job.city);
    bf.addTextWithPrefixes(job.category);
    if (Array.isArray(job.skills)) {
      for (const skill of job.skills) bf.addTextWithPrefixes(skill);
    }
  }

  for (const alias of Object.keys(TN_LOCATION_ALIASES)) {
    bf.add(alias);
  }

  cachedFilter = bf;
  lastBuiltAt = now;
  return bf;
};
