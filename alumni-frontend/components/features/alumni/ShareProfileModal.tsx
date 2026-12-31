"use client";

import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Linkedin,
  Mail,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';

export interface ShareProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  name: string;
  subtitle?: string;
  profileUrl: string;
}

export default function ShareProfileModal({
  isOpen,
  onClose,
  name,
  subtitle,
  profileUrl,
}: ShareProfileModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const shareHeadline = subtitle ? `${name} · ${subtitle}` : name;
  const shareText = `Check out ${name}'s alumni profile${subtitle ? ` (${subtitle})` : ''}`;

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(profileUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Ignore clipboard permission failure
    }
  };

  const encodedUrl = encodeURIComponent(profileUrl);
  const encodedText = encodeURIComponent(shareText);
  const encodedWhatsapp = encodeURIComponent(`${shareText}\n${profileUrl}`);
  const encodedEmailSubject = encodeURIComponent(`${name} — Alumni Profile`);
  const encodedEmailBody = encodeURIComponent(`${shareText}\n\n${profileUrl}`);

  const channels = [
    {
      label: 'WhatsApp',
      href: `https://wa.me/?text=${encodedWhatsapp}`,
      icon: MessageCircle,
      external: true,
    },
    {
      label: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      icon: Linkedin,
      external: true,
    },
    {
      label: 'X / Post',
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      icon: Send,
      external: true,
    },
    {
      label: 'Email',
      href: `mailto:?subject=${encodedEmailSubject}&body=${encodedEmailBody}`,
      icon: Mail,
      external: false,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-alumni-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-[460px] w-full p-6 shadow-2xl border border-slate-200/80"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-sky-500 flex items-center justify-center text-white shadow-sm flex-shrink-0">
              <Share2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="share-alumni-modal-title"
                className="text-lg font-bold text-slate-950 leading-snug"
              >
                Share Alumni Details
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 truncate mt-0.5">
                {shareHeadline}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close share modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Direct Profile URL */}
        <div className="mt-6">
          <label
            htmlFor="direct-profile-url"
            className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2"
          >
            Direct Profile URL
          </label>
          <div className="flex items-center gap-2.5">
            <input
              id="direct-profile-url"
              type="text"
              readOnly
              value={profileUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-mono text-slate-700 focus:outline-none focus:border-blue-400"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer flex-shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        <hr className="my-5 border-slate-100" />

        {/* Share Directly Via */}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Share Directly Via
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {channels.map(({ label, href, icon: Icon, external }) => (
              <a
                key={label}
                href={href}
                target={external ? '_blank' : undefined}
                rel={external ? 'noopener noreferrer' : undefined}
                className="flex flex-col items-center justify-center gap-2 py-3.5 px-2 rounded-2xl border border-slate-200/90 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 hover:text-slate-950 transition-colors no-underline"
              >
                <Icon className="w-4 h-4 text-slate-700" />
                <span className="text-xs font-medium text-slate-700">{label}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
