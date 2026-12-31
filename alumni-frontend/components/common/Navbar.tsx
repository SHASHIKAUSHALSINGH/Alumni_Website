"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowRight, GraduationCap, Menu, X } from "lucide-react";

interface NavItem {
  name: string;
  path: string;
}

const NAV_ITEMS: NavItem[] = [
  { name: "Home", path: "/" },
  { name: "Directory", path: "/search" },
  { name: "Institutions", path: "/institution" },
  // Temporarily hidden — to be implemented later:
  // { name: "Stories", path: "/success-stories" },
  // { name: "Opportunities", path: "/opportunities" },
  // { name: "Events", path: "/events" },
  // { name: "Mentorship", path: "/mentorship" },
];

const SECTION_LABELS: Record<string, string> = {
  "hero-banner": "Overview",
  "stats-counter": "Metrics",
  "featured-alumni": "Featured",
  "overview-section": "Overview",
  "principal-section": "Principal",
  "departments-section": "Departments",
  "facilities-section": "Facilities",
  "gallery-section": "Gallery",
  "milestones-section": "Milestones",
  "contact-section": "Contact",
  "sources-section": "Sources",
};

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCondensed, setIsCondensed] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSectionLabel, setActiveSectionLabel] = useState<string>("");
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    let rafId = 0;

    const updateScrollState = () => {
      const y = window.scrollY || 0;
      setIsCondensed(y > 48);

      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
      setScrollProgress(progress);

      // Scroll-spy for visible page sections (id or data-purpose)
      const sections = Array.from(
        document.querySelectorAll<HTMLElement>(
          "section[id], section[data-purpose]"
        )
      );
      if (sections.length === 0 || y < 80) {
        setActiveSectionLabel("");
        return;
      }

      const probeY = y + 160;
      let currentLabel = "";
      for (const sec of sections) {
        const key = sec.id || sec.dataset.purpose || "";
        const label = SECTION_LABELS[key];
        if (!label) continue;
        const top = sec.getBoundingClientRect().top + y;
        if (top <= probeY) {
          currentLabel = label;
        }
      }
      setActiveSectionLabel(currentLabel);
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateScrollState();
      });
    };

    updateScrollState();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const isActive = (path: string) => {
    if (path === "/") return pathname === "/";
    return pathname.startsWith(path) && path !== "/";
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${isCondensed
        ? "pt-2.5 px-3 sm:px-6 bg-transparent pointer-events-none"
        : "bg-gradient-to-b from-[#EBE7E2]/82 via-[#EBE7E2]/62 to-[#EBE7E2]/40 backdrop-blur-xl backdrop-saturate-150 border-b border-white/50 shadow-[0_4px_24px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.75)]"
        }`}
    >
      <div
        className={`relative mx-auto transition-all duration-300 pointer-events-auto overflow-hidden ${isCondensed
          ? "max-w-6xl rounded-full bg-gradient-to-r from-[#EBE7E2]/60 via-white/45 to-blue-100/40 hover:from-[#EBE7E2]/72 hover:via-white/55 hover:to-blue-100/50 backdrop-blur-2xl backdrop-saturate-150 border border-white/75 ring-1 ring-slate-900/10 shadow-[0_12px_36px_-6px_rgba(15,23,42,0.16),0_2px_10px_rgba(37,99,235,0.08),inset_0_1px_1px_rgba(255,255,255,0.95),inset_0_-1px_1px_rgba(15,23,42,0.06)] px-4 sm:px-5 h-14"
          : "max-w-7xl px-4 sm:px-6 lg:px-8 h-18"
          } flex items-center justify-between gap-4`}
      >
        {/* Subtle glass specular sheen when condensed */}
        {isCondensed && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/55 via-white/15 to-transparent rounded-t-full z-0"
          />
        )}
        {/* Brand + Scroll-Spy Section Pill */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 group no-underline shrink-0"
          >
            <div
              className={`rounded-xl bg-slate-900 text-white flex items-center justify-center transition-all duration-300 ${isCondensed ? "w-8 h-8 rounded-full" : "w-9 h-9"
                }`}
            >
              <GraduationCap
                className={isCondensed ? "w-4 h-4" : "w-5 h-5"}
              />
            </div>
            <span
              className={`font-bold tracking-tight text-slate-950 transition-all duration-300 whitespace-nowrap ${isCondensed ? "text-sm sm:text-base" : "text-lg"
                }`}
            >
              Alumni<span className="text-blue-700">Network</span>
            </span>
          </Link>

          {/* Scroll-spy section indicator pill (with clean divider & breathing room) */}
          <AnimatePresence mode="wait">
            {isCondensed && activeSectionLabel && (
              <motion.div
                key={activeSectionLabel}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="hidden xl:inline-flex items-center gap-2.5"
              >
                <span
                  aria-hidden="true"
                  className="w-px h-4 bg-slate-300/80 shrink-0"
                />
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/55 backdrop-blur-md border border-white/75 shadow-xs text-[11px] font-medium text-slate-700 whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-700 shrink-0" />
                  <span>{activeSectionLabel}</span>
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Desktop Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-0.5 xl:gap-1 min-w-0"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                href={item.path}
                aria-current={active ? "page" : undefined}
                className={`relative px-3 xl:px-3.5 py-1.5 rounded-full text-xs xl:text-[13px] font-medium whitespace-nowrap transition-colors no-underline ${active
                  ? "text-blue-900 font-semibold"
                  : "text-slate-700 hover:text-slate-950"
                  }`}
              >
                {active && (
                  <motion.span
                    layoutId={prefersReducedMotion ? undefined : "nav-pill-active"}
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full overflow-hidden bg-gradient-to-br from-blue-600/18 via-indigo-500/14 to-sky-400/20 backdrop-blur-md border border-blue-500/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),inset_0_-1px_2px_rgba(37,99,235,0.14),0_2px_10px_-2px_rgba(37,99,235,0.22)] -z-10"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.75),transparent_60%),radial-gradient(circle_at_80%_85%,rgba(59,130,246,0.22),transparent_55%)]"
                    />
                  </motion.span>
                )}
                <span className="relative z-10">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0 pl-1">
          <Link
            href="/register"
            className={`inline-flex items-center gap-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-semibold whitespace-nowrap transition-all duration-200 no-underline shrink-0 ${isCondensed ? "px-4 py-1.5 text-xs" : "px-4 py-2 text-xs sm:text-sm"
              }`}
          >
            <span>Join Network</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </Link>

          <button
            type="button"
            className="lg:hidden p-2 rounded-full text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Integrated Scroll-Spy Progress Indicator */}
        {isCondensed && (
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-5 right-5 h-[2px] bg-slate-900/10 overflow-hidden rounded-full"
          >
            <div
              className="h-full bg-blue-700 origin-left transition-transform duration-75"
              style={{ transform: `scaleX(${scrollProgress})` }}
            />
          </div>
        )}
      </div>

      {/* Mobile Navigation Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className={`lg:hidden pointer-events-auto mx-auto mt-2 ${isCondensed
              ? "max-w-6xl rounded-2xl border border-white/70 ring-1 ring-slate-900/6 shadow-xl"
              : "border-t border-white/60 shadow-lg"
              } bg-gradient-to-b from-white/90 via-white/85 to-slate-50/90 backdrop-blur-xl px-4 py-3`}
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`no-underline px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${active
                      ? "bg-gradient-to-r from-blue-600/14 via-indigo-500/10 to-sky-400/15 border border-blue-500/25 text-blue-900 font-semibold"
                      : "text-slate-700 hover:bg-slate-50"
                      }`}
                  >
                    {item.name}
                  </Link>
                );
              })}

              <div className="pt-2.5 mt-1 border-t border-slate-100 flex flex-col gap-2">
                <Link
                  href="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-xl no-underline"
                >
                  Contact Us
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-center py-2.5 rounded-xl text-sm font-semibold no-underline inline-flex items-center justify-center gap-2"
                >
                  <span>Join Network</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
