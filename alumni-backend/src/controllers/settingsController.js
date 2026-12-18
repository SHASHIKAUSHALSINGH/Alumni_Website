const WebsiteSettings = require('../models/WebsiteSettings');
const { SOCIAL_KEYS, DEFAULT_SOCIAL_LINKS } = require('../models/WebsiteSettings');
const { logAuditEvent } = require('../services/auditLogger');
const { sendSuccess, sendError } = require('../utils/responseHelper');
const { HTTP_STATUS, ERROR_MESSAGES } = require('../constants');

const DEFAULT_SECTION_VISIBILITY = {
  showStats: true,
  showInstitutions: true,
  showFeaturedAlumni: true,
  showSuccessStories: true,
  showEvents: true,
  showOpportunities: true,
  showMentorship: true,
  showGallery: true,
  showAnnouncements: true
};

const validateHttpsSocialUrl = (rawUrl, platform) => {
  if (rawUrl === undefined || rawUrl === null) return { valid: true, value: '' };
  if (typeof rawUrl !== 'string') {
    return { valid: false, message: `${platform} URL must be a string` };
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) return { valid: true, value: '' };

  if (trimmed === '#') {
    return { valid: false, message: `${platform} URL cannot be a '#' placeholder` };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { valid: false, message: `${platform} URL must start with https://` };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return { valid: false, message: `Please provide a valid ${platform} URL` };
    }
    return { valid: true, value: parsed.toString() };
  } catch {
    return { valid: false, message: `Please provide a valid https:// URL for ${platform}` };
  }
};

const extractCleanSocialLinks = (doc) => {
  const src = doc?.socialLinks || {};
  const out = { ...DEFAULT_SOCIAL_LINKS };
  for (const key of SOCIAL_KEYS) {
    const check = validateHttpsSocialUrl(src[key], key);
    out[key] = check.valid ? check.value : '';
  }
  return out;
};

/**
 * GET /api/settings/public
 */
const getPublicSettings = async (req, res) => {
  try {
    const doc = await WebsiteSettings.findOne({ singletonKey: 'global' }).lean();
    return sendSuccess(res, {
      socialLinks: extractCleanSocialLinks(doc),
      hero: doc?.hero || {},
      registrationConfirmationText:
        doc?.registrationConfirmationText ||
        'Your registration has been submitted successfully. Our administration team will review your details and activate your profile once verified.',
      sectionVisibility: { ...DEFAULT_SECTION_VISIBILITY, ...(doc?.sectionVisibility || {}) }
    });
  } catch (err) {
    console.error('Error fetching public settings:', err);
    return sendError(res, 'Failed to fetch website settings', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * GET /api/admin/settings
 */
const getAdminSettings = async (req, res) => {
  try {
    const doc = await WebsiteSettings.findOne({ singletonKey: 'global' }).lean();
    return sendSuccess(res, {
      socialLinks: extractCleanSocialLinks(doc),
      hero: doc?.hero || {},
      registrationConfirmationText:
        doc?.registrationConfirmationText ||
        'Your registration has been submitted successfully. Our administration team will review your details and activate your profile once verified.',
      sectionVisibility: { ...DEFAULT_SECTION_VISIBILITY, ...(doc?.sectionVisibility || {}) },
      updatedAt: doc?.updatedAt || null
    });
  } catch (err) {
    console.error('Error fetching admin settings:', err);
    return sendError(res, 'Failed to fetch website settings', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * PUT /api/admin/settings - Persist validated social links, hero text, registration message, and section toggles
 */
const updateAdminSettings = async (req, res) => {
  try {
    const body = req.body || {};
    const existing = await WebsiteSettings.findOne({ singletonKey: 'global' }).lean();
    const setFields = {
      singletonKey: 'global',
      updatedBy: req.admin.id
    };

    if (body.socialLinks !== undefined) {
      const incoming = body.socialLinks;
      if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
        return sendError(
          res,
          'socialLinks object is required',
          HTTP_STATUS.BAD_REQUEST,
          [{ field: 'socialLinks', message: 'socialLinks object is required' }]
        );
      }

      const details = [];
      const nextSocialLinks = { ...DEFAULT_SOCIAL_LINKS, ...(existing?.socialLinks || {}) };
      for (const key of SOCIAL_KEYS) {
        if (Object.prototype.hasOwnProperty.call(incoming, key)) {
          const result = validateHttpsSocialUrl(incoming[key], key);
          if (!result.valid) {
            details.push({ field: `socialLinks.${key}`, message: result.message });
          } else {
            nextSocialLinks[key] = result.value;
          }
        }
      }
      if (details.length > 0) {
        return sendError(res, ERROR_MESSAGES.VALIDATION_FAILED, HTTP_STATUS.BAD_REQUEST, details);
      }
      setFields.socialLinks = nextSocialLinks;
    }

    if (body.hero && typeof body.hero === 'object' && !Array.isArray(body.hero)) {
      const heroKeys = ['badge', 'headline', 'subheadline', 'primaryCtaText', 'secondaryCtaText'];
      const nextHero = { ...(existing?.hero || {}) };
      for (const k of heroKeys) {
        if (typeof body.hero[k] === 'string') {
          nextHero[k] = body.hero[k].trim().slice(0, 400);
        }
      }
      setFields.hero = nextHero;
    }

    if (typeof body.registrationConfirmationText === 'string') {
      setFields.registrationConfirmationText = body.registrationConfirmationText.trim().slice(0, 500);
    }

    if (body.sectionVisibility && typeof body.sectionVisibility === 'object') {
      const nextVis = { ...DEFAULT_SECTION_VISIBILITY, ...(existing?.sectionVisibility || {}) };
      for (const key of Object.keys(DEFAULT_SECTION_VISIBILITY)) {
        if (typeof body.sectionVisibility[key] === 'boolean') {
          nextVis[key] = body.sectionVisibility[key];
        }
      }
      setFields.sectionVisibility = nextVis;
    }

    const updated = await WebsiteSettings.findOneAndUpdate(
      { singletonKey: 'global' },
      { $set: setFields },
      { upsert: true, new: true, runValidators: true }
    );

    await logAuditEvent({
      req,
      action: 'SETTINGS_UPDATED',
      entityType: 'WebsiteSettings',
      entityId: updated._id,
      summary: `${req.admin.username} updated global website settings`
    });

    return sendSuccess(
      res,
      {
        socialLinks: extractCleanSocialLinks(updated),
        hero: updated.hero || {},
        registrationConfirmationText: updated.registrationConfirmationText || '',
        sectionVisibility: { ...DEFAULT_SECTION_VISIBILITY, ...(updated.sectionVisibility || {}) },
        updatedAt: updated.updatedAt
      },
      HTTP_STATUS.OK,
      'Website settings updated successfully'
    );
  } catch (err) {
    console.error('Error updating website settings:', err);
    return sendError(res, 'Failed to update website settings', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

module.exports = {
  validateHttpsSocialUrl,
  getPublicSettings,
  getAdminSettings,
  updateAdminSettings
};
