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
  { name: "Stories", path: "/success-stories" },
  { name: "Opportunities", path: "/opportunities" },
  { name: "Events", path: "/events" },
  { name: "Mentorship", path: "/mentorship" },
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
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        isCondensed
          ? "pt-2.5 px-3 sm:px-6 bg-transparent pointer-events-none"
          : "bg-white/95 backdrop-blur-md border-b border-slate-200/80"
      }`}
    >
      <div
        className={`relative mx-auto transition-all duration-300 pointer-events-auto overflow-hidden ${
          isCondensed
            ? "max-w-6xl rounded-full bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-lg shadow-slate-900/8 px-4 sm:px-5 h-14"
            : "max-w-7xl px-4 sm:px-6 lg:px-8 h-18"
        } flex items-center justify-between gap-4`}
      >
        {/* Brand + Scroll-Spy Section Pill */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 group no-underline shrink-0"
          >
            <div
              className={`rounded-xl bg-slate-900 text-white flex items-center justify-center transition-all duration-300 ${
                isCondensed ? "w-8 h-8 rounded-full" : "w-9 h-9"
              }`}
            >
              <GraduationCap
                className={isCondensed ? "w-4 h-4" : "w-5 h-5"}
              />
            </div>
            <span
              className={`font-bold tracking-tight text-slate-950 transition-all duration-300 whitespace-nowrap ${
                isCondensed ? "text-sm sm:text-base" : "text-lg"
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
                  className="w-px h-4 bg-slate-200 shrink-0"
                />
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200/90 text-[11px] font-medium text-slate-600 whitespace-nowrap">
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
                className={`relative px-2.5 xl:px-3 py-1.5 rounded-full text-xs xl:text-[13px] font-medium whitespace-nowrap transition-colors no-underline ${
                  active
                    ? "text-slate-950 font-semibold"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={prefersReducedMotion ? undefined : "nav-pill-active"}
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-slate-100 border border-slate-200/80 -z-10"
                  />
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
            className={`inline-flex items-center gap-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-semibold whitespace-nowrap transition-all duration-200 no-underline shrink-0 ${
              isCondensed ? "px-4 py-1.5 text-xs" : "px-4 py-2 text-xs sm:text-sm"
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
            className="absolute bottom-0 left-4 right-4 h-[2px] bg-slate-100 overflow-hidden rounded-full"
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
            className={`lg:hidden pointer-events-auto mx-auto mt-2 ${
              isCondensed
                ? "max-w-6xl rounded-2xl border border-slate-200 shadow-xl"
                : "border-t border-slate-200"
            } bg-white/98 backdrop-blur-xl px-4 py-3`}
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`no-underline px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? "bg-slate-100 text-slate-950 font-semibold"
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
