"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUp, GraduationCap } from "lucide-react";
import { settingsApi } from "@/lib/api";
import type { SocialLinks } from "@/types";

function isSafeHttpsUrl(url?: string): url is string {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

// Default live social links (can also be overridden from Admin Website Settings)
const DEFAULT_SOCIAL_LINKS = {
  facebook:
    "https://www.facebook.com/groups/1239473877860430/?ref=share&mibextid=NSMWBT",
  instagram:
    "https://www.instagram.com/sbpgp.gpb.alumni?igsi=MTJ3aW8zbmF4aGNmbQ==",
  youtube:
    "https://youtube.com/@gpa_alumni_world_wide_star?si=Zih4JZHWcbR0xIY_",
};

function FacebookLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.84c0-2.52 1.49-3.91 3.78-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.44 2.91h-2.34V22c4.78-.76 8.43-4.92 8.43-9.94Z" />
    </svg>
  );
}

function InstagramLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.43.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.43.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.43-.36-1.06-.41-2.23C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.43-.16 1.06-.36 2.23-.41 1.27-.06 1.65-.07 4.85-.07Zm0-2.16C8.74 0 8.33.01 7.05.07 5.78.13 4.9.33 4.14.63a5.88 5.88 0 0 0-2.12 1.38A5.88 5.88 0 0 0 .63 4.14C.33 4.9.13 5.78.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.27.26 2.15.56 2.91a5.88 5.88 0 0 0 1.39 2.12 5.88 5.88 0 0 0 2.12 1.39c.76.3 1.64.5 2.91.56 1.28.06 1.69.07 4.95.07s3.67-.01 4.95-.07c1.27-.06 2.15-.26 2.91-.56a5.88 5.88 0 0 0 2.12-1.39 5.88 5.88 0 0 0 1.39-2.12c.3-.76.5-1.64.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.27-.26-2.15-.56-2.91a5.88 5.88 0 0 0-1.39-2.12A5.88 5.88 0 0 0 19.86.63c-.76-.3-1.64-.5-2.91-.56C15.67.01 15.26 0 12 0Zm0 5.84A6.16 6.16 0 1 0 18.16 12 6.16 6.16 0 0 0 12 5.84Zm0 10.16A4 4 0 1 1 16 12a4 4 0 0 1-4 4Zm7.85-10.4a1.44 1.44 0 1 1-1.44-1.44 1.44 1.44 0 0 1 1.44 1.44Z" />
    </svg>
  );
}

function YouTubeLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.08 0 12 0 12s0 3.92.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.92 24 12 24 12s0-3.92-.5-5.81ZM9.55 15.57V8.43L15.82 12l-6.27 3.57Z" />
    </svg>
  );
}

const EXPLORE_LINKS = [
  { name: "Alumni Directory", href: "/search" },
  { name: "Institutions", href: "/institution" },
  { name: "Contact Us", href: "/contact" },
  // { name: "Success Stories", href: "/success-stories" },
  // { name: "Events", href: "/events" },
];

// Commented out for now — uncomment to restore the ENGAGE column
// const ENGAGE_LINKS = [
//   { name: "Mentorship", href: "/mentorship" },
//   { name: "Jobs & Internships", href: "/opportunities" },
//   { name: "Contact Us", href: "/contact" },
//   { name: "Update Profile", href: "/register" },
// ];

const CAMPUS_LEGAL_LINKS = [
  { name: "SBP GP Azamgarh", href: "/institution/sbp-azamgarh" },
  { name: "GP Bhilihili", href: "/institution/gp-bhilihili" },
  { name: "Privacy Policy", href: "/privacy-policy" },
  { name: "Terms of Use", href: "/terms" },
];

const LINK_CLASS =
  "text-sm text-white/65 hover:text-white hover:translate-x-0.5 transition-all duration-200 inline-block no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-xs";

const HEADING_CLASS =
  "text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40 mb-4";

const SOCIAL_BASE_CLASS =
  "w-9 h-9 rounded-full border border-white/12 bg-white/[0.03] text-white/65 transition-all duration-200 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50";

export default function Footer() {
  const [configuredSocials, setConfiguredSocials] = useState<SocialLinks>({});
  const currentYear = new Date().getFullYear();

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
        // Gracefully use default social links when settings are unavailable
      });

    return () => controller.abort();
  }, []);

  const socialItems = [
    {
      label: "Facebook",
      icon: FacebookLogo,
      href: isSafeHttpsUrl(configuredSocials.facebook)
        ? configuredSocials.facebook
        : DEFAULT_SOCIAL_LINKS.facebook,
      hoverClass:
        "hover:text-[#1877F2] hover:border-[#1877F2]/50 hover:bg-[#1877F2]/10",
    },
    {
      label: "Instagram",
      icon: InstagramLogo,
      href: isSafeHttpsUrl(configuredSocials.instagram)
        ? configuredSocials.instagram
        : DEFAULT_SOCIAL_LINKS.instagram,
      hoverClass:
        "hover:text-[#E4405F] hover:border-[#E4405F]/50 hover:bg-[#E4405F]/10",
    },
    {
      label: "YouTube",
      icon: YouTubeLogo,
      href: isSafeHttpsUrl(configuredSocials.youtube)
        ? configuredSocials.youtube
        : DEFAULT_SOCIAL_LINKS.youtube,
      hoverClass:
        "hover:text-[#FF0000] hover:border-[#FF0000]/50 hover:bg-[#FF0000]/10",
    },
  ];

  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative overflow-hidden bg-[#050507] text-white min-h-[540px] lg:min-h-[600px] flex flex-col justify-between">
      {/* Background Layer: Glowing Tree & Concentric Rings */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none select-none overflow-hidden"
      >
        <img
          src="/images/footer-tree.jpg"
          alt=""
          loading="lazy"
          className="w-full h-full object-cover object-[center_75%] scale-[1.06]"
        />

        {/* Top protective scrim: high-contrast darkness behind navigation & brand */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#050507] via-[#050507]/85 via-40% to-transparent" />

        {/* Bottom edge scrim: strictly behind the legal bar so middle artwork stays unobstructed */}
        <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-black/95 via-black/50 to-transparent" />

        {/* Subtle side vignettes for ultra-wide viewports */}
        <div className="absolute inset-y-0 left-0 w-16 sm:w-28 bg-gradient-to-r from-[#050507] to-transparent" />
        <div className="absolute inset-y-0 right-0 w-16 sm:w-28 bg-gradient-to-l from-[#050507] to-transparent" />

        {/* Clean bottom-right corner mask to hide the small watermark */}
        <div className="absolute bottom-0 right-0 w-28 h-24 bg-[radial-gradient(ellipse_at_bottom_right,#050507_45%,transparent_75%)]" />
      </div>

      {/* Zone 1: Top Content Area */}
      <div className="relative z-10 max-w-6xl mx-auto w-full px-4 sm:px-6 pt-16 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left Brand Column & Closing CTA */}
          <div className="lg:col-span-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-white no-underline group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-lg"
            >
              <span className="w-8 h-8 rounded-full bg-white text-[#050507] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <GraduationCap className="w-4.5 h-4.5" />
              </span>
              <span className="text-xl font-semibold text-white tracking-tight">
                AlumniNetwork
              </span>
            </Link>

            <p className="text-white/90 font-medium text-base mt-3">
              Rooted in Azamgarh. Reaching the world.
            </p>
            <p className="text-sm text-white/55 leading-relaxed max-w-sm mt-1.5">
              The official graduate network of Savitri Bai Phule GP &amp; GP
              Bhilihili—uniting engineers across industry, infrastructure, and
              public service.
            </p>

            {/* Elevated Primary CTA */}
            <div>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-full bg-white text-[#050507] text-sm font-semibold hover:bg-white/90 hover:-translate-y-0.5 transition-all duration-200 shadow-[0_0_24px_rgba(255,255,255,0.12)] no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              >
                <span>Claim Your Profile</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Social Brand Logos: Facebook, Instagram, YouTube */}
            <div className="mt-5 flex items-center gap-2.5">
              {socialItems.map(({ label, icon: Icon, href, hoverClass }) =>
                isSafeHttpsUrl(href) ? (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className={`${SOCIAL_BASE_CLASS} ${hoverClass}`}
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                ) : (
                  <button
                    key={label}
                    type="button"
                    aria-label={`${label} (Coming soon)`}
                    aria-disabled="true"
                    title={`${label} — Coming soon`}
                    className={`${SOCIAL_BASE_CLASS} ${hoverClass} opacity-65 cursor-not-allowed`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                )
              )}
            </div>
          </div>

          {/* Right Balanced 2-Column Navigation */}
          <div className="lg:col-span-7 flex flex-wrap justify-start lg:justify-end gap-12 sm:gap-16">
            <div>
              <h3 className={HEADING_CLASS}>EXPLORE</h3>
              <ul className="space-y-3 list-none p-0 m-0">
                {EXPLORE_LINKS.map((link) => (
                  <li key={link.name}>
                    <Link href={link.href} className={LINK_CLASS}>
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Commented out ENGAGE column (Mentorship, Jobs & Internships, Update Profile)
            <div>
              <h3 className={HEADING_CLASS}>ENGAGE</h3>
              <ul className="space-y-3 list-none p-0 m-0">
                {ENGAGE_LINKS.map((link) => (
                  <li key={link.name}>
                    <Link href={link.href} className={LINK_CLASS}>
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            */}

            <div>
              <h3 className={HEADING_CLASS}>CAMPUSES &amp; LEGAL</h3>
              <ul className="space-y-3 list-none p-0 m-0">
                {CAMPUS_LEGAL_LINKS.map((link) => (
                  <li key={link.name}>
                    <Link href={link.href} className={LINK_CLASS}>
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Zone 2: Open Middle Breathing Space (Zero text covering the glowing tree & rings) */}
      <div
        aria-hidden="true"
        className="relative z-10 min-h-[140px] md:min-h-[180px] pointer-events-none"
      />

      {/* Zone 3: Absolute Bottom Legal Bar */}
      <div className="relative z-10 border-t border-white/10">
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/55">
          <p className="text-center sm:text-left">
            Made by{" "}
            <Link
              href="/alumni/mvl1q71xtp"
              className="text-white/85 hover:text-white underline decoration-white/25 hover:decoration-white underline-offset-4 transition-colors font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-xs"
            >
              Shashi Kaushal Singh
            </Link>
          </p>

          <div className="flex items-center gap-4">
            <span>© {currentYear} AlumniNetwork. All rights reserved.</span>
            <span aria-hidden="true" className="text-white/30">
              •
            </span>
            <button
              type="button"
              onClick={handleBackToTop}
              className="text-white/65 hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-xs"
            >
              <span>Back to top</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
