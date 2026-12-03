const mongoose = require('mongoose');

/**
 * AppConfig — key-value store for app-wide settings that can be updated without redeploying.
 *
 * Usage:
 *   // In MongoDB, one document per key:
 *   { key: "internalTestingCompanyIds", values: ["PG9VJ27Q...", "7IlT9P1b..."] }
 *
 *   // In code:
 *   const ids = await AppConfig.getValues('internalTestingCompanyIds');
 */
const appConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    values: {
      type: [String],
      default: [],
    },
    // Optional key→value map for configs that need pairs rather than a flat list,
    // e.g. locationCompanyOverride: { "<locationId>": "<companyId>" }. Stored as a
    // Mixed object so any string→string mapping can be added from the DB without a
    // schema change or redeploy. `values` and `map` are independent; a key may use either.
    map: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    description: {
      type: String,
      default: '',
    },
  },
  { timestamps: true },
);

// In-memory cache: { key: { values, expiresAt } }
const cache = {};
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Get values for a config key (cached for 5 minutes)
 */
appConfigSchema.statics.getValues = async function (key, fallback = []) {
  const now = Date.now();
  if (cache[key] && cache[key].expiresAt > now) {
    return cache[key].values;
  }

  const doc = await this.findOne({ key }).lean();
  const values = doc?.values || fallback;

  cache[key] = { values, expiresAt: now + CACHE_TTL_MS };
  return values;
};

/**
 * Check if a value exists in a config key's list
 */
appConfigSchema.statics.hasValue = async function (key, value) {
  const values = await this.getValues(key);
  return values.includes(value);
};

/**
 * Get the key→value map for a config key (cached for 5 minutes), e.g.
 * locationCompanyOverride. Returns {} when the key or its map is absent.
 */
appConfigSchema.statics.getMap = async function (key, fallback = {}) {
  const cacheKey = `map:${key}`;
  const now = Date.now();
  if (cache[cacheKey] && cache[cacheKey].expiresAt > now) {
    return cache[cacheKey].values;
  }

  const doc = await this.findOne({ key }).lean();
  const map = (doc && doc.map && typeof doc.map === 'object') ? doc.map : fallback;

  cache[cacheKey] = { values: map, expiresAt: now + CACHE_TTL_MS };
  return map;
};

/**
 * Clear cache for a key (or all keys)
 */
appConfigSchema.statics.clearCache = function (key) {
  if (key) {
    delete cache[key];
    delete cache[`map:${key}`];
  } else {
    Object.keys(cache).forEach((k) => delete cache[k]);
  }
};

module.exports = mongoose.model('AppConfig', appConfigSchema);
