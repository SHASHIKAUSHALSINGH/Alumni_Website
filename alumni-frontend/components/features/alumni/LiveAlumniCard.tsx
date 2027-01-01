"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Building2,
  Briefcase,
  GraduationCap,
  MapPin,
  Sparkles,
  Users,
  Share2,
  Mic,
  MessageCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export interface LiveAlumniCardProps {
  firstName: string;
  lastName: string;
  photoPreview: string | null;
  institutionName: string;
  institutionShortName?: string;
  departmentName: string;
  batch: string;
  currentStatus?: string;
  currentRole: string;
  currentCompany: string;
  location: string;
  skills: string[];
  availableForMentorship: boolean;
  availableForReferrals: boolean;
  availableForGuestLecture: boolean;
  allowContactRequests: boolean;
  isOfficial?: boolean;
  compact?: boolean;
  onCollapse?: () => void;
  shimmerKey?: string;
}

export interface CompactStickyAlumniPreviewProps {
  firstName: string;
  lastName: string;
  photoPreview: string | null;
  institutionShortName?: string;
  institutionName: string;
  departmentName: string;
  batch: string;
  currentStatus?: string;
  currentRole: string;
  currentCompany: string;
  expanded: boolean;
  onToggle: () => void;
}

export function CompactStickyAlumniPreview({
  firstName,
  lastName,
  photoPreview,
  institutionShortName,
  institutionName,
  departmentName,
  batch,
  currentStatus,
  currentRole,
  currentCompany,
  expanded,
  onToggle,
}: CompactStickyAlumniPreviewProps) {
  const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
  const initials =
    [firstName.trim()[0], lastName.trim()[0]]
      .filter(Boolean)
      .join("")
      .toUpperCase() || "AL";

  const displayInstitution = institutionShortName || institutionName;
  const academicLine = [
    departmentName || displayInstitution,
    batch ? `'${batch.slice(-2)}` : "",
  ]
    .filter(Boolean)
    .join(" • ");

  const careerFallback =
    currentRole && currentCompany
      ? `${currentRole} @ ${currentCompany}`
      : currentRole || currentCompany || currentStatus || "";

  const subline =
    academicLine || careerFallback || "Live card preview • Updates as you type";

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-label={expanded ? "Collapse live alumni card" : "Expand live alumni card"}
      className="w-full rounded-2xl bg-[#313607] text-[#EBE7E2] px-3.5 py-2.5 shadow-[0_12px_28px_-10px_rgba(49,54,7,0.45)] border border-[#EBE7E2]/15 flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] cursor-pointer"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative w-11 h-11 rounded-full p-0.5 bg-white/95 shrink-0 shadow-xs">
          {photoPreview ? (
            <img
              src={photoPreview}
              alt={fullName || "Alumni avatar"}
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            <div className="w-full h-full rounded-full bg-gradient-to-br from-[#313607] to-[#4a510c] text-[#EBE7E2] flex items-center justify-center text-xs font-bold">
              {initials}
            </div>
          )}
          <span
            aria-hidden="true"
            className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#D8369C] ring-2 ring-[#313607]"
          />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p
              className={`text-sm font-bold truncate ${
                fullName ? "text-white" : "text-[#EBE7E2]/55"
              }`}
            >
              {fullName || "Your Full Name"}
            </p>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white/10 text-[10px] font-semibold text-[#EBE7E2]/90 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D8369C] animate-pulse" />
              Live
            </span>
          </div>
          <p className="text-xs text-[#EBE7E2]/70 truncate mt-0.5">
            {subline}
          </p>
        </div>
      </div>

      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#EBE7E2]/80 shrink-0 pl-1">
        <span className="hidden xs:inline">{expanded ? "Hide" : "Card"}</span>
        <ChevronDown
          className={`w-4 h-4 text-[#D8369C] transition-transform duration-200 ${
            expanded ? "rotate-180" : "rotate-0"
          }`}
        />
      </span>
    </button>
  );
}

export default function LiveAlumniCard({
  firstName,
  lastName,
  photoPreview,
  institutionName,
  institutionShortName,
  departmentName,
  batch,
  currentStatus,
  currentRole,
  currentCompany,
  location,
  skills,
  availableForMentorship,
  availableForReferrals,
  availableForGuestLecture,
  allowContactRequests,
  isOfficial = false,
  compact = false,
  onCollapse,
  shimmerKey = "",
}: LiveAlumniCardProps) {
  const prefersReducedMotion = useReducedMotion();

  const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
  const initials =
    [firstName.trim()[0], lastName.trim()[0]]
      .filter(Boolean)
      .join("")
      .toUpperCase() || "AL";

  const displayInstitution = institutionShortName || institutionName;
  const topSkills = skills.slice(0, 3);

  const giveBackBadges = [
    availableForMentorship && { label: "Mentor", icon: Users },
    availableForReferrals && { label: "Referrals", icon: Share2 },
    availableForGuestLecture && { label: "Guest Talks", icon: Mic },
    allowContactRequests && { label: "Open to DMs", icon: MessageCircle },
  ].filter(Boolean) as Array<{ label: string; icon: typeof Users }>;

  return (
    <div
      className="relative overflow-hidden rounded-3xl bg-white border border-[#313607]/12 shadow-[0_18px_45px_-18px_rgba(49,54,7,0.18)]"
      aria-label={isOfficial ? "Official Alumni Card" : "Live Alumni Card Preview"}
    >
      {/* Subtle Light-Sheen Shimmer Sweep on key field updates */}
      {!prefersReducedMotion && shimmerKey && (
        <motion.div
          key={shimmerKey}
          aria-hidden="true"
          initial={{ x: "-120%" }}
          animate={{ x: "220%" }}
          transition={{ duration: 0.75, ease: "easeOut" }}
          className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#D8369C]/10 to-transparent z-20"
        />
      )}

      {/* Top Accent Strip */}
      <div
        className={`relative bg-[#313607] flex items-start justify-between overflow-hidden ${
          compact ? "h-16 px-4 pt-3 pb-2" : "h-24 px-6 pt-4 pb-3"
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 w-40 h-40 rounded-full bg-[#D8369C]/25 blur-2xl"
        />
        <div className="relative z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/12 backdrop-blur-sm border border-white/15 text-[11px] font-medium text-[#EBE7E2]">
          {isOfficial ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-[#D8369C]" />
              <span>Official Alumni Card</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-[#D8369C]" />
              <span>Live Card Preview</span>
            </>
          )}
        </div>

        <div className="relative z-10 flex items-center gap-2">
          {batch && (
            <span className="px-2.5 py-1 rounded-full bg-[#EBE7E2]/15 border border-[#EBE7E2]/20 text-[11px] font-semibold text-[#EBE7E2] tabular-nums">
              Batch &rsquo;{batch.slice(-2)}
            </span>
          )}
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Collapse live alumni card"
              className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-[#EBE7E2] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronUp className="w-4 h-4 text-[#D8369C]" />
            </button>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className={`relative pt-0 ${compact ? "px-4 pb-4" : "px-6 pb-6"}`}>
        {/* Overlapping Avatar */}
        <div
          className={`flex items-end justify-between gap-3 ${
            compact ? "-mt-8 mb-2.5" : "-mt-11 mb-4"
          }`}
        >
          <div
            className={`relative rounded-full p-1 bg-white shadow-md ring-1 ring-[#313607]/10 shrink-0 ${
              compact ? "w-14 h-14" : "w-20 h-20"
            }`}
          >
            {photoPreview ? (
              <motion.img
                key={photoPreview}
                src={photoPreview}
                alt={fullName || "Alumni avatar"}
                initial={prefersReducedMotion ? false : { scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 320, damping: 22 }}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <div className="w-full h-full rounded-full bg-gradient-to-br from-[#313607] to-[#4a510c] text-[#EBE7E2] flex items-center justify-center text-xl font-bold tracking-tight">
                {initials}
              </div>
            )}
            <span
              aria-hidden="true"
              className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-[#D8369C] ring-2 ring-white"
            />
          </div>

          {displayInstitution && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#313607]/8 border border-[#313607]/15 text-[11px] font-semibold text-[#313607] max-w-[65%] truncate">
              <Building2 className="w-3 h-3 shrink-0 text-[#D8369C]" />
              <span className="truncate">{displayInstitution}</span>
            </span>
          )}
        </div>

        {/* Name */}
        <h3
          className={`${compact ? "text-lg" : "text-xl"} font-bold tracking-tight leading-snug ${
            fullName ? "text-[#313607]" : "text-[#313607]/35"
          }`}
        >
          {fullName || "Your Full Name"}
        </h3>

        {/* Branch & Batch */}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#313607]/70">
          <GraduationCap className="w-3.5 h-3.5 text-[#D8369C] shrink-0" />
          <span>
            {departmentName || "Branch / Department"}
            {batch ? ` • Class of ${batch}` : " • Batch Year"}
          </span>
        </div>

        {/* Career & Location */}
        <div
          className={`${compact ? "mt-3 pt-3 space-y-1.5" : "mt-4 pt-4 space-y-2"} border-t border-[#313607]/10`}
        >
          <div className="flex items-center gap-2 text-sm text-[#313607]">
            <Briefcase className="w-4 h-4 text-[#313607]/50 shrink-0" />
            <span
              className={`truncate ${
                currentRole || currentCompany || currentStatus
                  ? "font-medium text-[#313607]"
                  : "text-[#313607]/40 italic"
              }`}
            >
              {currentRole && currentCompany
                ? `${currentRole} at ${currentCompany}`
                : currentRole ||
                  currentCompany ||
                  currentStatus ||
                  "Role & Company (Optional)"}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#313607]/65">
            <MapPin className="w-3.5 h-3.5 text-[#313607]/45 shrink-0" />
            <span className={location ? "" : "text-[#313607]/40 italic"}>
              {location || "City, State"}
            </span>
          </div>
        </div>

        {/* Top 3 Skills */}
        {topSkills.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[#313607]/10">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#313607]/50 mb-2">
              Top Skills
            </p>
            <div className="flex flex-wrap gap-1.5">
              {topSkills.map((skill) => (
                <span
                  key={skill}
                  className="px-2.5 py-1 rounded-full bg-[#EBE7E2] text-[#313607] text-xs font-medium"
                >
                  {skill}
                </span>
              ))}
              {skills.length > 3 && (
                <span className="px-2 py-1 rounded-full bg-[#313607]/8 text-[#313607]/70 text-xs font-medium">
                  +{skills.length - 3}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Active Give Back Badges */}
        {giveBackBadges.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[#313607]/10">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#313607]/50 mb-2">
              Giving Back
            </p>
            <div className="flex flex-wrap gap-1.5">
              {giveBackBadges.map(({ label, icon: Icon }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D8369C]/10 border border-[#D8369C]/25 text-[#D8369C] text-[11px] font-semibold"
                >
                  <Icon className="w-3 h-3" />
                  <span>{label}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
