const crypto = require('crypto');

const slugify = (text) => {
  const base = String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return base || 'item';
};

const createUniqueSlug = async (Model, title, extraFilter = {}) => {
  const base = slugify(title);
  let candidate = base;
  let exists = await Model.exists({ ...extraFilter, slug: candidate });
  let attempts = 0;

  while (exists && attempts < 10) {
    const suffix = crypto.randomBytes(2).toString('hex');
    candidate = `${base}-${suffix}`;
    exists = await Model.exists({ ...extraFilter, slug: candidate });
    attempts += 1;
  }

  return candidate;
};

module.exports = {
  slugify,
  createUniqueSlug
};
