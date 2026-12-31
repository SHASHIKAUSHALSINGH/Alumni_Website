"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Eye, Globe, Loader2, Save, Sparkles } from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { SocialLinks, WebsiteSettingsData } from '@/types';

const SECTION_TOGGLES: Array<{
  key: keyof NonNullable<WebsiteSettingsData['sectionVisibility']>;
  label: string;
}> = [
  { key: 'showStats', label: 'Show Network Statistics' },
  { key: 'showInstitutions', label: 'Show Institutions Grid' },
  { key: 'showFeaturedAlumni', label: 'Show Featured Alumni' },
  { key: 'showSuccessStories', label: 'Show Success Stories' },
  { key: 'showEvents', label: 'Show Upcoming Events' },
  { key: 'showOpportunities', label: 'Show Opportunities' },
  { key: 'showMentorship', label: 'Show Mentorship Highlight' },
  { key: 'showAnnouncements', label: 'Show Announcements' },
  { key: 'showGallery', label: 'Show Campus Gallery' },
];

const SOCIAL_FIELDS: Array<{
  key: keyof SocialLinks;
  label: string;
  placeholder: string;
}> = [
  { key: 'linkedin', label: 'LinkedIn URL', placeholder: 'https://www.linkedin.com/school/...' },
  { key: 'twitter', label: 'X / Twitter URL', placeholder: 'https://x.com/...' },
  { key: 'facebook', label: 'Facebook URL', placeholder: 'https://www.facebook.com/...' },
  { key: 'instagram', label: 'Instagram URL', placeholder: 'https://www.instagram.com/...' },
  { key: 'youtube', label: 'YouTube URL', placeholder: 'https://www.youtube.com/...' },
];

export default function AdminSettingsPage() {
  const router = useRouter();
  const [socialLinks, setSocialLinks] = useState<SocialLinks>({
    facebook: '',
    twitter: '',
    linkedin: '',
    instagram: '',
    youtube: '',
  });
  const [hero, setHero] = useState<NonNullable<WebsiteSettingsData['hero']>>({
    badge: '',
    headline: '',
    subheadline: '',
    primaryCtaText: '',
    secondaryCtaText: '',
  });
  const [registrationConfirmationText, setRegistrationConfirmationText] = useState('');
  const [sectionVisibility, setSectionVisibility] = useState<
    NonNullable<WebsiteSettingsData['sectionVisibility']>
  >({
    showStats: true,
    showInstitutions: true,
    showFeaturedAlumni: true,
    showSuccessStories: true,
    showEvents: true,
    showOpportunities: true,
    showMentorship: true,
    showGallery: true,
    showAnnouncements: true,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }

    adminApi
      .getSettings(token)
      .then((res) => {
        if (res?.data?.socialLinks) {
          setSocialLinks({
            facebook: res.data.socialLinks.facebook || '',
            twitter: res.data.socialLinks.twitter || '',
            linkedin: res.data.socialLinks.linkedin || '',
            instagram: res.data.socialLinks.instagram || '',
            youtube: res.data.socialLinks.youtube || '',
          });
        }
        if (res?.data?.hero) {
          setHero({
            badge: res.data.hero.badge || '',
            headline: res.data.hero.headline || '',
            subheadline: res.data.hero.subheadline || '',
            primaryCtaText: res.data.hero.primaryCtaText || '',
            secondaryCtaText: res.data.hero.secondaryCtaText || '',
          });
        }
        if (typeof res?.data?.registrationConfirmationText === 'string') {
          setRegistrationConfirmationText(res.data.registrationConfirmationText);
        }
        if (res?.data?.sectionVisibility) {
          setSectionVisibility((prev) => ({
            ...prev,
            ...res.data.sectionVisibility,
          }));
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load website settings');
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [router]);

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }

    setIsSaving(true);
    setError(null);
    setSavedMessage(null);

    try {
      const res = await adminApi.updateSettings(
        {
          socialLinks,
          hero,
          registrationConfirmationText,
          sectionVisibility,
        },
        token
      );
      if (res?.data?.socialLinks) {
        setSocialLinks(res.data.socialLinks);
      }
      setSavedMessage('Website settings, hero copy, section visibility, and social links updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '880px', margin: '0 auto' }}>
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ color: 'white', fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>
          Website Settings
        </h1>
        <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>
          Configure homepage hero copy, registration confirmation message, homepage section visibility, and official social links.
        </p>
      </div>

      {error && (
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#fca5a5',
            padding: '0.875rem 1rem',
            borderRadius: '12px',
            marginBottom: '1.25rem',
            fontSize: '0.875rem',
          }}
        >
          {error}
        </div>
      )}

      {savedMessage && (
        <div
          style={{
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: '#6ee7b7',
            padding: '0.875rem 1rem',
            borderRadius: '12px',
            marginBottom: '1.25rem',
            fontSize: '0.875rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <CheckCircle2 style={{ width: '16px', height: '16px', flexShrink: 0 }} />
          <span>{savedMessage}</span>
        </div>
      )}

      <div
        style={{
          background: 'rgba(30, 41, 59, 0.5)',
          backdropFilter: 'blur(12px)',
          borderRadius: '14px',
          padding: '1.5rem',
          border: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
            <Loader2 style={{ width: '28px', height: '28px', color: '#60a5fa', margin: '0 auto 0.5rem', animation: 'spin 1s linear infinite' }} />
            <p>Loading settings...</p>
          </div>
        ) : (
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'white', fontWeight: 600, fontSize: '0.95rem' }}>
              <Globe style={{ width: '18px', height: '18px', color: '#60a5fa' }} />
              <span>Official Social Media Links (HTTPS only)</span>
            </div>

            {SOCIAL_FIELDS.map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`social-${field.key}`}
                  style={{ display: 'block', color: '#cbd5e1', fontSize: '0.82rem', fontWeight: 500, marginBottom: '0.4rem' }}
                >
                  {field.label}
                </label>
                <input
                  id={`social-${field.key}`}
                  type="url"
                  value={socialLinks[field.key] || ''}
                  onChange={(e) =>
                    setSocialLinks((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                  placeholder={field.placeholder}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.875rem',
                    borderRadius: '10px',
                    background: 'rgba(15, 23, 42, 0.65)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    color: '#f8fafc',
                    fontSize: '0.875rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            ))}

            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'white', fontWeight: 600, fontSize: '0.95rem' }}>
                <Sparkles style={{ width: '18px', height: '18px', color: '#a78bfa' }} />
                <span>Homepage Hero &amp; Registration Messaging</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.875rem' }}>
                <div>
                  <label htmlFor="hero-badge" style={{ display: 'block', color: '#cbd5e1', fontSize: '0.82rem', fontWeight: 500, marginBottom: '0.35rem' }}>
                    Hero Badge Text
                  </label>
                  <input
                    id="hero-badge"
                    type="text"
                    value={hero.badge || ''}
                    onChange={(e) => setHero((prev) => ({ ...prev, badge: e.target.value }))}
                    placeholder="Azamgarh Government Polytechnics Alumni Portal"
                    style={{
                      width: '100%', padding: '0.6rem 0.85rem', borderRadius: '10px',
                      background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255,255,255,0.1)',
                      color: '#f8fafc', fontSize: '0.875rem', outline: 'none', boxSizing: 'border-box',
                    }}
                  />
                </div>
                <div>
                  <label htmlFor="hero-headline" style={{ display: 'block', color: '#cbd5e1', fontSize: '0.82rem', fontWeight: 500, marginBottom: '0.35rem' }}>
                    Hero Headline
                  </label>
                  <input
                    id="hero-headline"
                    type="text"
                    value={hero.headline || ''}
                    onChange={(e) => setHero((prev) => ({ ...prev, headline: e.target.value }))}
                    placeholder="Connecting Alumni. Sustaining Excellence."
                    style={{
                      width: '100%', padding: '0.6rem 0.85rem', borderRadius: '10px',
                      background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255,255,255,0.1)',
                      color: '#f8fafc', fontSize: '0.875rem', outline: 'none', boxSizing: 'border-box',
                    }}
                  />
                </div>
                <div>
                  <label htmlFor="hero-primary-cta" style={{ display: 'block', color: '#cbd5e1', fontSize: '0.82rem', fontWeight: 500, marginBottom: '0.35rem' }}>
                    Primary CTA Label
                  </label>
                  <input
                    id="hero-primary-cta"
                    type="text"
                    value={hero.primaryCtaText || ''}
                    onChange={(e) => setHero((prev) => ({ ...prev, primaryCtaText: e.target.value }))}
                    placeholder="Join Us"
                    style={{
                      width: '100%', padding: '0.6rem 0.85rem', borderRadius: '10px',
                      background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255,255,255,0.1)',
                      color: '#f8fafc', fontSize: '0.875rem', outline: 'none', boxSizing: 'border-box',
                    }}
                  />
                </div>
                <div>
                  <label htmlFor="hero-secondary-cta" style={{ display: 'block', color: '#cbd5e1', fontSize: '0.82rem', fontWeight: 500, marginBottom: '0.35rem' }}>
                    Secondary CTA Label
                  </label>
                  <input
                    id="hero-secondary-cta"
                    type="text"
                    value={hero.secondaryCtaText || ''}
                    onChange={(e) => setHero((prev) => ({ ...prev, secondaryCtaText: e.target.value }))}
                    placeholder="Search Alumni"
                    style={{
                      width: '100%', padding: '0.6rem 0.85rem', borderRadius: '10px',
                      background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255,255,255,0.1)',
                      color: '#f8fafc', fontSize: '0.875rem', outline: 'none', boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="hero-subheadline" style={{ display: 'block', color: '#cbd5e1', fontSize: '0.82rem', fontWeight: 500, marginBottom: '0.35rem' }}>
                  Hero Subheadline
                </label>
                <textarea
                  id="hero-subheadline"
                  rows={2}
                  value={hero.subheadline || ''}
                  onChange={(e) => setHero((prev) => ({ ...prev, subheadline: e.target.value }))}
                  style={{
                    width: '100%', padding: '0.6rem 0.85rem', borderRadius: '10px',
                    background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255,255,255,0.1)',
                    color: '#f8fafc', fontSize: '0.875rem', outline: 'none', boxSizing: 'border-box',
                  }}
                />
              </div>
              <div>
                <label htmlFor="reg-confirmation" style={{ display: 'block', color: '#cbd5e1', fontSize: '0.82rem', fontWeight: 500, marginBottom: '0.35rem' }}>
                  Registration Confirmation Notice
                </label>
                <textarea
                  id="reg-confirmation"
                  rows={2}
                  value={registrationConfirmationText}
                  onChange={(e) => setRegistrationConfirmationText(e.target.value)}
                  style={{
                    width: '100%', padding: '0.6rem 0.85rem', borderRadius: '10px',
                    background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(255,255,255,0.1)',
                    color: '#f8fafc', fontSize: '0.875rem', outline: 'none', boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>

            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'white', fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.75rem' }}>
                <Eye style={{ width: '18px', height: '18px', color: '#34d399' }} />
                <span>Homepage Section Visibility</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.65rem' }}>
                {SECTION_TOGGLES.map((toggle) => (
                  <label
                    key={toggle.key}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.6rem',
                      color: '#e2e8f0', fontSize: '0.83rem', padding: '0.55rem 0.75rem',
                      background: 'rgba(15, 23, 42, 0.45)', borderRadius: '8px',
                      border: '1px solid rgba(255,255,255,0.06)', cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={sectionVisibility[toggle.key] !== false}
                      onChange={(e) =>
                        setSectionVisibility((prev) => ({
                          ...prev,
                          [toggle.key]: e.target.checked,
                        }))
                      }
                    />
                    <span>{toggle.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ paddingTop: '0.5rem' }}>
              <button
                type="submit"
                disabled={isSaving}
                style={{
                  padding: '0.65rem 1.25rem',
                  borderRadius: '10px',
                  background: isSaving ? '#3b82f680' : '#3b82f6',
                  border: 'none',
                  color: 'white',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                {isSaving ? (
                  <Loader2 style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} />
                ) : (
                  <Save style={{ width: '16px', height: '16px' }} />
                )}
                <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
