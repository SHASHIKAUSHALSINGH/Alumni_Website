"use client";

import { useEffect, useRef, useState } from "react";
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
  "quick-search": "Quick Search",
  "stats-counter": "Impact",
  "featured-alumni": "Featured",
  "polytechnic-campuses": "Campuses",
  "community-bridge": "Community",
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
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSectionLabel, setActiveSectionLabel] = useState<string>("");
  const headerRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    let rafId = 0;

    const updateScrollState = () => {
      const y = window.scrollY || 0;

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
    const onPointerDown = (e: PointerEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(e.target as Node)
      ) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [mobileMenuOpen]);

  const isActive = (path: string) => {
    if (path === "/") return pathname === "/";
    return pathname.startsWith(path) && path !== "/";
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 w-full pt-2.5 px-3 sm:px-6 bg-transparent pointer-events-none"
    >
      <div className="relative mx-auto max-w-6xl rounded-full bg-white/80 backdrop-blur-xl border border-black/[0.08] shadow-sm px-4 sm:px-5 h-14 pointer-events-auto overflow-hidden flex items-center justify-between gap-4">
        {/* Brand + Scroll-Spy Section Pill */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 group no-underline shrink-0"
          >
            <div className="w-8 h-8 rounded-full bg-[#1C2117] text-white flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <span className="text-sm sm:text-base font-bold tracking-tight text-[#1C2117] whitespace-nowrap">
              Alumni<span className="text-[#313607]">Network</span>
            </span>
          </Link>

          {/* Scroll-spy section indicator pill (with clean divider & breathing room) */}
          <AnimatePresence mode="wait">
            {activeSectionLabel && (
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
                  className="w-px h-4 bg-black/15 shrink-0"
                />
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/75 backdrop-blur-md border border-black/[0.08] shadow-xs text-[11px] font-medium text-[#1C2117]/80 whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#313607] shrink-0" />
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
                  ? "text-[#313607] font-semibold"
                  : "text-[#1C2117]/75 hover:text-[#1C2117]"
                  }`}
              >
                {active && (
                  <motion.span
                    layoutId={prefersReducedMotion ? undefined : "nav-pill-active"}
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#313607]/[0.08] border border-[#313607]/15 -z-10"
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
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1C2117] hover:bg-[#313607] text-white font-semibold whitespace-nowrap transition-colors duration-200 no-underline shrink-0 px-4 py-1.5 text-xs"
          >
            <span>Join Network</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </Link>

          <button
            type="button"
            className="lg:hidden p-2 rounded-full text-[#1C2117]/80 hover:bg-black/[0.06] transition-colors cursor-pointer"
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
        {scrollProgress > 0 && (
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-5 right-5 h-[2px] bg-black/10 overflow-hidden rounded-full"
          >
            <div
              className="h-full bg-[#313607] origin-left transition-transform duration-75"
              style={{ transform: `scaleX(${scrollProgress})` }}
            />
          </div>
        )}
      </div>

      {/* Mobile Navigation Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            key="mobile-nav-backdrop"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden fixed inset-0 -z-10 pointer-events-auto bg-black/15"
          />
        )}
        {mobileMenuOpen && (
          <motion.div
            key="mobile-nav-panel"
            role="dialog"
              aria-modal="true"
              aria-label="Mobile Navigation"
              initial={prefersReducedMotion ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="lg:hidden relative pointer-events-auto mx-auto mt-2 max-w-6xl rounded-2xl border border-black/[0.08] shadow-xl bg-white/95 backdrop-blur-xl px-4 py-3"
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
                      ? "bg-[#313607]/[0.08] border border-[#313607]/15 text-[#313607] font-semibold"
                      : "text-[#1C2117]/80 hover:bg-black/[0.04]"
                      }`}
                  >
                    {item.name}
                  </Link>
                );
              })}

              <div className="pt-2.5 mt-1 border-t border-black/[0.08] flex flex-col gap-2">
                <Link
                  href="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center py-2 text-sm font-medium text-[#1C2117]/80 hover:bg-black/[0.04] rounded-xl no-underline"
                >
                  Contact Us
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="bg-[#1C2117] hover:bg-[#313607] text-white text-center py-2.5 rounded-xl text-sm font-semibold no-underline inline-flex items-center justify-center gap-2"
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
