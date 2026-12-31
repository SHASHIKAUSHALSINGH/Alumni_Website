const { escapeRegex, normalizeText, isIgnorableToken } = require('./query');

/**
 * Extracts raw employer string using canonical priority order across legacy and normalized fields.
 */
const extractEmployerRaw = (doc) => {
  if (!doc || typeof doc !== 'object') return '';
  return doc.currentCompany || doc.company || doc.companyName || '';
};

/**
 * Extracts raw location/city string using canonical priority order across legacy and normalized fields.
 */
const extractCityRaw = (doc) => {
  if (!doc || typeof doc !== 'object') return '';
  return doc.currentCity || doc.location || doc.currentLocation || '';
};

/**
 * Normalizes an employer value for filtering and aggregation without merging distinct entities.
 * Only trims/collapses whitespace, removes trailing punctuation (.,;:), and normalizes case for the key.
 * Returns { key, display } or null if empty/ignorable.
 */
const normalizeEmployer = (raw) => {
  const cleaned = normalizeText(String(raw || ''))
    .replace(/[.,;:\s]+$/, '')
    .trim();
  if (!cleaned || isIgnorableToken(cleaned) || /^[-.,;:\s/]+$/.test(cleaned)) {
    return null;
  }
  return {
    key: cleaned.toLowerCase(),
    display: cleaned
  };
};

/**
 * Normalizes a city value by taking the leading city segment before commas/bullets/pipes,
 * trimming/collapsing whitespace, stripping trailing punctuation, and lowercasing the key.
 * Returns { key, display } or null if empty/ignorable.
 */
const normalizeCity = (raw) => {
  const normalizedFull = normalizeText(String(raw || ''));
  if (!normalizedFull || isIgnorableToken(normalizedFull)) {
    return null;
  }
  const primarySegment = normalizeText(normalizedFull.split(/[,•|]/)[0])
    .replace(/[.,;:\s]+$/, '')
    .trim();
  if (!primarySegment || isIgnorableToken(primarySegment) || /^[-.,;:\s/]+$/.test(primarySegment)) {
    return null;
  }
  return {
    key: primarySegment.toLowerCase(),
    display: primarySegment
  };
};

/**
 * Builds a safe case-insensitive regex matching an employer value with optional trailing punctuation
 * and surrounding whitespace so selecting a normalized facet matches all variants that formed it.
 */
const buildNormalizedCompanyRegex = (companyInput) => {
  const norm = normalizeEmployer(companyInput);
  if (!norm) {
    return new RegExp(escapeRegex(normalizeText(String(companyInput || ''))), 'i');
  }
  const wordsPattern = norm.display
    .split(/\s+/)
    .map((part) => escapeRegex(part))
    .join('\\s+');
  return new RegExp(`^\\s*${wordsPattern}[.,;:\\s]*$`, 'i');
};

/**
 * Builds a safe case-insensitive regex matching a normalized primary city token
 * (either standalone or followed by comma/bullet/pipe/whitespace details).
 */
const buildNormalizedCityRegex = (cityInput) => {
  const norm = normalizeCity(cityInput);
  if (!norm) {
    return new RegExp(escapeRegex(normalizeText(String(cityInput || ''))), 'i');
  }
  const wordsPattern = norm.display
    .split(/\s+/)
    .map((part) => escapeRegex(part))
    .join('\\s+');
  return new RegExp(`^\\s*${wordsPattern}(?:[.,;:\\s]|[,•|]|$)`, 'i');
};

module.exports = {
  extractEmployerRaw,
  extractCityRaw,
  normalizeEmployer,
  normalizeCity,
  buildNormalizedCompanyRegex,
  buildNormalizedCityRegex
};
