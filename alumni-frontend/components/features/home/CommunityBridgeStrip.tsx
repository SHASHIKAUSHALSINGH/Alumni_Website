"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Briefcase, Calendar, Users } from "lucide-react";
import { HOME_MOTION_TRANSITION, HOME_VIEWPORT } from "./homeHelpers";

const COMMUNITY_PILLARS = [
  {
    icon: Users,
    title: "Reconnect with Batches",
    description:
      "Find classmates by passing year, department, and current city.",
  },
  {
    icon: Briefcase,
    title: "Share Opportunities",
    description:
      "Discover PSU updates, core engineering roles, and alumni referrals.",
  },
  {
    icon: Calendar,
    title: "Campus Reunions & Meets",
    description:
      "Stay informed about upcoming Azamgarh alumni gatherings and milestones.",
  },
];

export default function CommunityBridgeStrip() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      className="pt-4 pb-16 sm:pb-20"
      data-purpose="community-bridge"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={HOME_MOTION_TRANSITION}
          viewport={HOME_VIEWPORT}
          className="bg-white border border-slate-200/80 shadow-sm rounded-3xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 md:divide-x md:divide-slate-200/80"
        >
          {COMMUNITY_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="md:px-6 first:md:pl-0 last:md:pr-0 flex flex-col justify-start"
              >
                <div className="w-10 h-10 rounded-xl bg-[#313607]/[0.07] text-[#313607] border border-[#313607]/15 flex items-center justify-center mb-3.5">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[#1C2117] mb-1.5">
                  {pillar.title}
                </h3>
                <p className="text-sm text-black/60 leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
