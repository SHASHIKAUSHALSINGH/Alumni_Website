const mongoose = require('mongoose');

const SOCIAL_KEYS = ['facebook', 'twitter', 'linkedin', 'instagram', 'youtube'];

const DEFAULT_SOCIAL_LINKS = {
  facebook: '',
  twitter: '',
  linkedin: '',
  instagram: '',
  youtube: ''
};

const websiteSettingsSchema = new mongoose.Schema({
  singletonKey: {
    type: String,
    default: 'global',
    unique: true
  },
  hero: {
    badge: { type: String, trim: true, default: '' },
    headline: { type: String, trim: true, default: '' },
    subheadline: { type: String, trim: true, default: '' },
    primaryCtaText: { type: String, trim: true, default: '' },
    secondaryCtaText: { type: String, trim: true, default: '' }
  },
  registrationConfirmationText: {
    type: String,
    trim: true,
    default:
      'Your registration has been submitted successfully. Our administration team will review your details and activate your profile once verified.'
  },
  sectionVisibility: {
    showStats: { type: Boolean, default: true },
    showInstitutions: { type: Boolean, default: true },
    showFeaturedAlumni: { type: Boolean, default: true },
    showSuccessStories: { type: Boolean, default: true },
    showEvents: { type: Boolean, default: true },
    showOpportunities: { type: Boolean, default: true },
    showMentorship: { type: Boolean, default: true },
    showGallery: { type: Boolean, default: true },
    showAnnouncements: { type: Boolean, default: true }
  },
  socialLinks: {
    facebook: { type: String, trim: true, default: '' },
    twitter: { type: String, trim: true, default: '' },
    linkedin: { type: String, trim: true, default: '' },
    instagram: { type: String, trim: true, default: '' },
    youtube: { type: String, trim: true, default: '' }
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  }
}, {
  timestamps: true
});

const WebsiteSettings = mongoose.model('WebsiteSettings', websiteSettingsSchema);

module.exports = WebsiteSettings;
module.exports.SOCIAL_KEYS = SOCIAL_KEYS;
module.exports.DEFAULT_SOCIAL_LINKS = DEFAULT_SOCIAL_LINKS;
