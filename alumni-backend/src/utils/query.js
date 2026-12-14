const IGNORABLE_TOKENS = new Set([
  '',
  'na',
  'n/a',
  'nan',
  'null',
  'none',
  'no',
  '-',
  '--',
  '.',
  'nil',
  'not applicable',
  'unknown'
]);

const escapeRegex = (value) => {
  if (typeof value !== 'string') return '';
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const normalizeText = (value) => {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ');
};

const isIgnorableToken = (value) => {
  const normalized = normalizeText(value).toLowerCase();
  return IGNORABLE_TOKENS.has(normalized);
};

/**
 * Recursively checks whether an input object contains any keys starting with '$'
 * or nested query objects where plain strings are expected (prevents NoSQL injection).
 */
const hasNoSqlOperator = (obj) => {
  if (!obj || typeof obj !== 'object') return false;

  for (const [key, val] of Object.entries(obj)) {
    if (key.startsWith('$') || key.includes('[$')) return true;
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      return true;
    }
    if (Array.isArray(val) && val.some((item) => item !== null && typeof item === 'object')) {
      return true;
    }
  }
  return false;
};

const parsePagination = (query = {}, { defaultLimit = 12, maxLimit = 50 } = {}) => {
  const rawPage = Number.parseInt(String(query.page ?? '1'), 10);
  const rawLimit = Number.parseInt(String(query.limit ?? String(defaultLimit)), 10);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit >= 1
    ? Math.min(rawLimit, maxLimit)
    : defaultLimit;

  return {
    page,
    limit,
    skip: (page - 1) * limit
  };
};

const pickSort = (
  sortBy,
  sortOrder,
  allowedFields = ['createdAt', 'name', 'batch', 'passoutYear'],
  defaultField = 'createdAt',
  defaultOrder = 'desc'
) => {
  const safeField = typeof sortBy === 'string' && allowedFields.includes(sortBy)
    ? sortBy
    : defaultField;

  const normalizedOrder = typeof sortOrder === 'string' ? sortOrder.toLowerCase() : defaultOrder;
  const direction = normalizedOrder === 'asc' ? 1 : -1;

  return {
    [safeField]: direction,
    _id: direction
  };
};

module.exports = {
  IGNORABLE_TOKENS,
  escapeRegex,
  normalizeText,
  isIgnorableToken,
  hasNoSqlOperator,
  parsePagination,
  pickSort
};
