"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import "./InstitutionCampusInfo.css";
import FacultyProfileCard, {
  type FacultyProfileMeta,
} from "./FacultyProfileCard";

export interface InstitutionCampusInfoProps {
  campusName: string;
  campusCode: string;
  principalName: string;
  principalTitle: string;
  principalQualification?: string;
  principalInitials: string;
  principalPhoto?: string;
  principalPhone?: string;
  principalEmail?: string;
  leadershipNote: string;
  address?: string;
  contactPhone?: string;
  contactEmail?: string;
  websiteHref?: string;
  mapEmbedUrl: string;
  directionsUrl: string;
}

interface FacilityHighlight {
  label: string;
  detail: string;
}

interface FacilityItem {
  id: "library" | "labs" | "hostels";
  title: string;
  tag: string;
  description: string;
  highlights: FacilityHighlight[];
  stubLabel: string;
  iconSrc: string;
}

const FACILITY_ITEMS: FacilityItem[] = [
  {
    id: "library",
    title: "Library",
    tag: "Academic",
    description:
      "Central academic library supporting diploma coursework, BTEUP syllabi, and technical reference manuals.",
    highlights: [
      {
        label: "Diploma textbooks & exam archives",
        detail:
          "BTEUP semester textbooks, previous-year question papers, and reference handbooks.",
      },
      {
        label: "Quiet reading hall",
        detail:
          "Dedicated study seating for coursework review and semester exam preparation.",
      },
      {
        label: "Technical journals",
        detail:
          "Trade periodicals and engineering reference volumes aligned with core diploma branches.",
      },
    ],
    stubLabel: "Open on working days",
    iconSrc: "/icons/campus/library.svg",
  },
  {
    id: "labs",
    title: "Labs & Workshops",
    tag: "Practical",
    description:
      "Departmental engineering laboratories and hands-on practical workshops across core diploma branches.",
    highlights: [
      {
        label: "Machining, welding & foundry bays",
        detail:
          "Core workshop practice covering turning, fitting, carpentry, welding, and foundry fundamentals.",
      },
      {
        label: "Electrical & electronics test benches",
        detail:
          "Instrument benches for circuit analysis, electrical machines, and applied electronics labs.",
      },
      {
        label: "Survey & materials testing",
        detail:
          "Field surveying equipment and testing setups supporting civil engineering practicals.",
      },
    ],
    stubLabel: "Branch-wise lab sessions",
    iconSrc: "/icons/campus/workshops.svg",
  },
  {
    id: "hostels",
    title: "Hostels",
    tag: "Residential",
    description:
      "On-campus student residential facilities supporting outstation learners enrolled in diploma programmes.",
    highlights: [
      {
        label: "On-campus residential blocks",
        detail:
          "Student accommodation situated within the institute premises for outstation enrollees.",
      },
      {
        label: "Mess & common study rooms",
        detail:
          "Shared dining arrangements and quiet study areas inside the hostel block.",
      },
      {
        label: "Warden-supervised access",
        detail:
          "Entry and student support managed under institute hostel administration.",
      },
    ],
    stubLabel: "Merit-based allotment",
    iconSrc: "/icons/campus/hostels.svg",
  },
];

const HUM_SNAP_EASE = [0.22, 1, 0.36, 1] as const;

function CampusIcon({ src, size = 20 }: { src: string; size?: number }) {
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className="shrink-0 block"
      style={{ width: size, height: size }}
    />
  );
}

export default function InstitutionCampusInfo({
  campusName,
  campusCode,
  principalName,
  principalTitle,
  principalQualification,
  principalInitials,
  principalPhoto,
  leadershipNote,
  address,
  contactPhone,
  contactEmail,
  websiteHref,
  mapEmbedUrl,
  directionsUrl,
}: InstitutionCampusInfoProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [selectedFacilityId, setSelectedFacilityId] =
    useState<FacilityItem["id"]>("library");
  const [activeHighlightByFacility, setActiveHighlightByFacility] = useState<
    Record<FacilityItem["id"], number>
  >({
    library: 0,
    labs: 0,
    hostels: 0,
  });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isMapExpanded, setIsMapExpanded] = useState(false);

  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeFacilityIndex = Math.max(
    0,
    FACILITY_ITEMS.findIndex((item) => item.id === selectedFacilityId)
  );
  const activeFacility = FACILITY_ITEMS[activeFacilityIndex];
  const activeHighlightIndex =
    activeHighlightByFacility[activeFacility.id] ?? 0;
  const activeHighlight =
    activeFacility.highlights[activeHighlightIndex] ||
    activeFacility.highlights[0];

  const nextFacility =
    FACILITY_ITEMS[(activeFacilityIndex + 1) % FACILITY_ITEMS.length];

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleTabKeyDown = (
    e: KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const delta = e.key === "ArrowRight" ? 1 : -1;
    const nextIdx =
      (idx + delta + FACILITY_ITEMS.length) % FACILITY_ITEMS.length;
    setSelectedFacilityId(FACILITY_ITEMS[nextIdx].id);
    tabRefs.current[nextIdx]?.focus();
  };

  return (
    <div className="hum-campus">
      {/* 1. INTERACTIVE HUM CAMPUS FACILITIES SHEET */}
      <section aria-label="Campus facilities">
        <div className="hum-section-head">
          <h2 className="hum-heading text-xl sm:text-2xl">Campus facilities</h2>
          <p className="hum-sub">
            Press a facility key or pick a highlight below
          </p>
        </div>

        <div className="hum-sheet-wrap">
          <div className="hum-sheet-backdrop" aria-hidden="true">
            <div className="hum-sheet-fringe" />
            <div className="hum-sheet-bg" />
          </div>
          <div className="hum-sheet-content">
            <div
              role="tablist"
              aria-label="Campus facilities"
              className="hum-fac-keys"
            >
              {FACILITY_ITEMS.map((item, idx) => {
                const isSelected = item.id === selectedFacilityId;
                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`facility-tab-${item.id}`}
                    aria-selected={isSelected}
                    aria-controls={`facility-panel-${item.id}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setSelectedFacilityId(item.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`hum-fac-key ${isSelected ? "hum-fac-key--active" : ""
                      }`}
                  >
                    <span className="inline-flex items-center gap-3 min-w-0">
                      <span className="hum-fac-key__icon-wrap" aria-hidden="true">
                        <CampusIcon src={item.iconSrc} size={20} />
                      </span>
                      <span className="truncate">{item.title}</span>
                    </span>
                    <span className="hum-fac-key__tag">{item.tag}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeFacility.id}
                role="tabpanel"
                id={`facility-panel-${activeFacility.id}`}
                aria-labelledby={`facility-tab-${activeFacility.id}`}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: HUM_SNAP_EASE }}
                className="hum-fac-detail"
              >
                <div className="hum-fac-detail__main">
                  <div className="flex items-center gap-2.5">
                    <CampusIcon src={activeFacility.iconSrc} size={22} />
                    <h3 className="hum-heading text-lg sm:text-xl">
                      {activeFacility.title}
                    </h3>
                  </div>

                  <p className="text-sm text-[var(--hum-ink-2)] leading-relaxed">
                    {activeFacility.description}
                  </p>

                  <div
                    role="group"
                    aria-label={`${activeFacility.title} highlights`}
                    className="hum-chips"
                  >
                    {activeFacility.highlights.map((hl, idx) => {
                      const isActive = idx === activeHighlightIndex;
                      return (
                        <button
                          key={hl.label}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() =>
                            setActiveHighlightByFacility((prev) => ({
                              ...prev,
                              [activeFacility.id]: idx,
                            }))
                          }
                          className={`hum-chip ${isActive ? "hum-chip--active" : ""
                            }`}
                        >
                          {isActive && (
                            <CampusIcon src="/icons/campus/check.svg" size={14} />
                          )}
                          <span>{hl.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.p
                      key={`${activeFacility.id}-${activeHighlightIndex}`}
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: 4 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion ? undefined : { opacity: 0, y: -2 }
                      }
                      transition={{ duration: 0.16, ease: HUM_SNAP_EASE }}
                      className="hum-chip-note"
                    >
                      {activeHighlight.detail}
                    </motion.p>
                  </AnimatePresence>
                </div>

                <div className="hum-fac-detail__stub">
                  <span className="hum-code-badge">
                    <span className="hum-code-badge__dot" aria-hidden="true" />
                    <span>Code {campusCode}</span>
                  </span>

                  <p className="text-sm text-[var(--hum-ink-2)] leading-snug">
                    <mark className="hum-mark">{activeFacility.stubLabel}</mark>
                  </p>

                  <p className="text-xs text-[var(--hum-muted)]">
                    Verified campus resource
                  </p>

                  <button
                    type="button"
                    onClick={() => setSelectedFacilityId(nextFacility.id)}
                    className="hum-next-btn mt-1"
                  >
                    <span>Next facility: {nextFacility.title}</span>
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* 2. ASYMMETRIC LEADERSHIP & HUM CAMPUS CONTACT SECTION */}
      <section className="hum-lower-grid" aria-label="Leadership and contact">
        {/* Left: Head of Institution (kept untouched) */}
        <FacultyProfileCard
          variant="principal"
          name={principalName}
          roleLabel={principalTitle}
          isHighlightedRole
          bio={leadershipNote}
          photoUrl={principalPhoto}
          initials={principalInitials}
          campusTag="Head of institution"
          metas={[
            ...(principalQualification
              ? ([
                {
                  icon: "qualification",
                  label: principalQualification,
                },
              ] satisfies FacultyProfileMeta[])
              : []),
            { icon: "department", label: `Code ${campusCode}` },
          ]}
        />

        {/* Right: Interactive Hum Campus Contact & Map Sheet */}
        <div className="hum-sheet-wrap">
          <div className="hum-sheet-backdrop" aria-hidden="true">
            <div className="hum-sheet-fringe" />
            <div className="hum-sheet-bg" />
          </div>
          <div className="hum-sheet-content">
            <div className="hum-contact-body">
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="hum-heading text-lg sm:text-xl">
                    Campus contact
                  </h2>
                  <span className="hum-code-badge">
                    <span className="hum-code-badge__dot" aria-hidden="true" />
                    <span>Code {campusCode}</span>
                  </span>
                </div>

                <div className="space-y-3" aria-live="polite">
                  {address && (
                    <div className="hum-contact-tile">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="hum-contact-icon mt-0.5">
                          <CampusIcon src="/icons/campus/map-pin.svg" size={18} />
                        </span>
                        <span className="text-sm text-[var(--hum-ink-2)] leading-snug">
                          {address}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopy("address", address)}
                        className={`hum-copy-pill ${copiedKey === "address" ? "hum-copy-pill--done" : ""
                          }`}
                        aria-label="Copy campus address"
                      >
                        <CampusIcon
                          src={
                            copiedKey === "address"
                              ? "/icons/campus/check.svg"
                              : "/icons/campus/copy.svg"
                          }
                          size={14}
                        />
                        <span>
                          {copiedKey === "address" ? "Copied" : "Copy"}
                        </span>
                      </button>
                    </div>
                  )}

                  {contactPhone && (
                    <div className="hum-contact-tile">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="hum-contact-icon">
                          <CampusIcon src="/icons/campus/phone.svg" size={18} />
                        </span>
                        <a
                          href={`tel:${contactPhone}`}
                          className="hum-contact-link truncate"
                        >
                          {contactPhone}
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopy("phone", contactPhone)}
                        className={`hum-copy-pill ${copiedKey === "phone" ? "hum-copy-pill--done" : ""
                          }`}
                        aria-label="Copy phone number"
                      >
                        <CampusIcon
                          src={
                            copiedKey === "phone"
                              ? "/icons/campus/check.svg"
                              : "/icons/campus/copy.svg"
                          }
                          size={14}
                        />
                        <span>{copiedKey === "phone" ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                  )}

                  {contactEmail && (
                    <div className="hum-contact-tile">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="hum-contact-icon">
                          <CampusIcon src="/icons/campus/mail.svg" size={18} />
                        </span>
                        <a
                          href={`mailto:${contactEmail}`}
                          className="hum-contact-link truncate"
                        >
                          {contactEmail}
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopy("email", contactEmail)}
                        className={`hum-copy-pill ${copiedKey === "email" ? "hum-copy-pill--done" : ""
                          }`}
                        aria-label="Copy email address"
                      >
                        <CampusIcon
                          src={
                            copiedKey === "email"
                              ? "/icons/campus/check.svg"
                              : "/icons/campus/copy.svg"
                          }
                          size={14}
                        />
                        <span>{copiedKey === "email" ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                  )}

                  {websiteHref && (
                    <div className="hum-contact-tile">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="hum-contact-icon">
                          <CampusIcon src="/icons/campus/globe.svg" size={18} />
                        </span>
                        <a
                          href={websiteHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hum-contact-link truncate"
                        >
                          {websiteHref
                            .replace(/^https?:\/\/(www\.)?/i, "")
                            .replace(/\/$/, "")}
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-3.5">
                <iframe
                  key={mapEmbedUrl}
                  title={`${campusName} location map`}
                  src={mapEmbedUrl}
                  width="100%"
                  height={isMapExpanded ? 304 : 176}
                  referrerPolicy="no-referrer-when-downgrade"
                  className="hum-map-iframe"
                  style={{
                    width: "100%",
                    height: isMapExpanded ? "304px" : "176px",
                  }}
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    aria-expanded={isMapExpanded}
                    onClick={() => setIsMapExpanded((prev) => !prev)}
                    className="hum-btn"
                  >
                    <CampusIcon src="/icons/campus/map-expand.svg" size={18} />
                    <span>{isMapExpanded ? "Compact map" : "Expand map"}</span>
                  </button>

                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hum-btn hum-btn--pear"
                  >
                    <CampusIcon src="/icons/campus/directions.svg" size={18} />
                    <span>Get directions</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
