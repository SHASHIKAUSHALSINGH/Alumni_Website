"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { GraduationCap, Facebook, Twitter, Linkedin, Instagram, Youtube } from 'lucide-react';
import { settingsApi } from '@/lib/api';
import { t } from '@/lib/i18n';
import type { SocialLinks } from '@/types';

function isSafeHttpsUrl(url?: string): url is string {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export default function Footer() {
  const quickLinks = [
    { name: t('footer.links.directory') || 'Alumni Directory', href: '/search' },
    { name: 'Success Stories', href: '/success-stories' },
    { name: 'Jobs & Internships', href: '/opportunities' },
    { name: 'Events', href: '/events' },
    { name: t('footer.links.register') || 'Register', href: '/register' },
  ];

  const supportLinks = [
    { name: 'Mentorship', href: '/mentorship' },
    { name: 'Institutions', href: '/institution' },
    { name: t('footer.links.contact') || 'Contact Us', href: '/contact' },
    { name: 'Privacy Policy', href: '/privacy-policy' },
    { name: 'Terms of Use', href: '/terms' },
  ];

  const [configuredSocials, setConfiguredSocials] = useState<SocialLinks>({});

  useEffect(() => {
    const controller = new AbortController();
    settingsApi
      .getPublic(controller.signal)
      .then((res) => {
        if (res?.data?.socialLinks) {
          setConfiguredSocials(res.data.socialLinks);
        }
      })
      .catch(() => {
        // Hide social icons gracefully when settings are unavailable
      });

    return () => controller.abort();
  }, []);

  const socialLinks = [
    { icon: Facebook, href: configuredSocials.facebook, label: t('footer.social.facebook') || 'Facebook' },
    { icon: Twitter, href: configuredSocials.twitter, label: t('footer.social.twitter') || 'Twitter' },
    { icon: Linkedin, href: configuredSocials.linkedin, label: t('footer.social.linkedin') || 'LinkedIn' },
    { icon: Instagram, href: configuredSocials.instagram, label: t('footer.social.instagram') || 'Instagram' },
    { icon: Youtube, href: configuredSocials.youtube, label: 'YouTube' },
  ].filter((item): item is { icon: typeof Facebook; href: string; label: string } =>
    isSafeHttpsUrl(item.href)
  );

  return (
    <footer style={{ backgroundColor: '#1f2937', color: 'white' }}>
      <div style={{ maxWidth: '80rem', margin: '0 auto', padding: '4rem 1rem 2rem' }}>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
          gap: '2rem',
          marginBottom: '3rem'
        }}>
          {/* Brand */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <div style={{ 
                background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', 
                padding: '0.5rem', 
                borderRadius: '0.5rem' 
              }}>
                <GraduationCap style={{ width: '24px', height: '24px', color: 'white' }} />
              </div>
              <span style={{ fontSize: '1.25rem', fontWeight: '600' }}>{t('app.title')}</span>
            </div>
            <p style={{ color: '#9ca3af', fontSize: '0.875rem', lineHeight: '1.6', whiteSpace: 'pre-line' }}>
              {t('footer.brandDescription')}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem' }}>{t('footer.quickLinks')}</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {quickLinks.map((link) => (
                <li key={link.name} style={{ marginBottom: '0.5rem' }}>
                  <Link 
                    href={link.href}
                    style={{ 
                      color: '#9ca3af', 
                      textDecoration: 'none', 
                      fontSize: '0.875rem',
                      transition: 'color 0.2s'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.color = 'white'}
                    onMouseOut={(e) => e.currentTarget.style.color = '#9ca3af'}
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem' }}>{t('footer.support')}</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {supportLinks.map((link) => (
                <li key={link.name} style={{ marginBottom: '0.5rem' }}>
                  <Link 
                    href={link.href}
                    style={{ 
                      color: '#9ca3af', 
                      textDecoration: 'none', 
                      fontSize: '0.875rem',
                      transition: 'color 0.2s'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.color = 'white'}
                    onMouseOut={(e) => e.currentTarget.style.color = '#9ca3af'}
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect With Us — shown only when valid external social URLs are configured */}
          {socialLinks.length > 0 && (
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem' }}>{t('footer.connectWithUs')}</h3>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    style={{
                      width: '2.5rem',
                      height: '2.5rem',
                      backgroundColor: '#374151',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      transition: 'background-color 0.2s'
                    }}
                    onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#4b5563'; }}
                    onMouseOut={(e) => { e.currentTarget.style.backgroundColor = '#374151'; }}
                  >
                    <social.icon style={{ width: '1.125rem', height: '1.125rem' }} />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Copyright */}
        <div style={{ 
          borderTop: '1px solid #374151', 
          paddingTop: '1.5rem',
          textAlign: 'center',
          color: '#9ca3af',
          fontSize: '0.875rem'
        }}>
          {t('app.copyright', { year: new Date().getFullYear() })}
        </div>
      </div>
    </footer>
  );
}
