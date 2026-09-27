"use client";

import Link from 'next/link';
import { GraduationCap, Facebook, Twitter, Linkedin, Instagram } from 'lucide-react';
import { t } from '@/lib/i18n';

export default function Footer() {
  const quickLinks = [
    { name: t('footer.links.directory'), href: '/directory' },
    { name: t('footer.links.events'), href: '/events' },
    { name: t('footer.links.achievements'), href: '/achievements' },
    { name: t('footer.links.register'), href: '/register' },
  ];

  const supportLinks = [
    { name: t('footer.links.mentorship'), href: '/mentorship' },
    { name: t('footer.links.donate'), href: '/donate' },
    { name: t('footer.links.news'), href: '/news' },
    { name: t('footer.links.contact'), href: '/contact' },
  ];

  const socialLinks = [
    { icon: Facebook, href: '#', label: t('footer.social.facebook') },
    { icon: Twitter, href: '#', label: t('footer.social.twitter') },
    { icon: Linkedin, href: '#', label: t('footer.social.linkedin') },
    { icon: Instagram, href: '#', label: t('footer.social.instagram') },
  ];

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

          {/* Connect With Us */}
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem' }}>{t('footer.connectWithUs')}</h3>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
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
                  onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#4b5563'}
                  onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#374151'}
                >
                  <social.icon style={{ width: '1.125rem', height: '1.125rem' }} />
                </a>
              ))}
            </div>
          </div>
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
