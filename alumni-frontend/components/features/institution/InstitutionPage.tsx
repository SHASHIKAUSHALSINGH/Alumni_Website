"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AlumniCtaBanner from "@/components/common/AlumniCtaBanner";
import {
  INSTITUTION_KEY_TO_SLUG,
  INSTITUTION_SLUG_TO_KEY,
  type InstitutionSlug,
} from "./institutionRouting";
import {
  School,
  Building2,
  Landmark,
  ShieldCheck,
  CheckCircle2,
  Award,
  Users,
  Calendar,
  Phone,
  Mail,
  Globe,
  MapPin,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  X,
  BookOpen,
  Cpu,
  Wrench,
  Compass,
  Bed,
  Library,
  Terminal,
  Trophy,
  Plane,
  ArrowRight,
  ArrowDown,
  Clock,
  Sparkles,
  Layers,
  UserCheck,
  Images,
  GraduationCap,
} from "lucide-react";

type InstitutionKey = "sbp" | "bhilihili";
type GalleryCategory = "all" | "campus" | "academic" | "events" | "student";

interface InstitutionData {
  key: InstitutionKey;
  name: string;
  heroTitle: string;
  heroTagline: string;
  heroDescription: string;
  shieldName: string;
  shieldCode: string;
  stats: {
    established: string;
    estSub: string;
    departments: string;
    deptSub: string;
    seats: string;
    faculty: string;
  };
  principal: {
    name: string;
    title: string;
    qualification: string;
    email: string;
    phone: string;
    joining: string;
    exp: string;
    bio: string;
    notice: string;
    modalQual: string;
  };
  aboutHeading: string;
  aboutSummary: string;
  aboutP1: string;
  aboutP2: string;
  specialProgram: {
    title: string;
    desc: string;
    badge: string;
  };
  deptHeading: string;
  deptSubheading: string;
  showMech: boolean;
  address: string;
  locationType: string;
  phone: string;
  email: string;
  websiteUrl: string;
  websiteDisplay: string;
  verificationNote: string;
}

const institutions: Record<InstitutionKey, InstitutionData> = {
  sbp: {
    key: "sbp",
    name: "Savitri Bai Phule Government Polytechnic, Azamgarh",
    heroTitle: "Savitri Bai Phule Government Polytechnic, Azamgarh",
    heroTagline: "Technical Education & Skills Development Since 1963",
    heroDescription:
      "A government technical institution under the Department of Technical Education, Government of Uttar Pradesh, providing diploma-level technical education in engineering disciplines.",
    shieldName: "SBP GP Azamgarh",
    shieldCode: "Inst Code: BTEUP-4402",
    stats: {
      established: "1963",
      estSub: "Legacy Campus",
      departments: "4",
      deptSub: "BTEUP Curriculum",
      seats: "328",
      faculty: "40",
    },
    principal: {
      name: "Office of the Principal",
      title: "Principal & Head of Office",
      qualification: "BTEUP Administrative Secretariat",
      email: "sbpgpazamgarh@gmail.com",
      phone: "05462-297674",
      joining: "Govt. Sanction",
      exp: "Senior Directorate",
      bio: "The Principal directs the overall academic governance, BTEUP compliance, faculty coordination, and placement linkage across all technical diploma branches. Under government mandate, our vision prioritizes rigorous laboratory training, JEECUP merit standards, and holistic career mentorship for technical graduates.",
      notice:
        "Official personal profile records for Savitri Bai Phule GP are maintained under Department of Technical Education institutional registry.",
      modalQual: "M.Tech / Ph.D / Gazetted State Directorate Cadre",
    },
    aboutHeading: "About Savitri Bai Phule GP",
    aboutSummary:
      "Savitri Bai Phule Government Polytechnic, Azamgarh was established in 1963 by the Department of Technical Education, Government of Uttar Pradesh to foster foundational engineering literacy and industrial craftsmanship across eastern Uttar Pradesh.",
    aboutP1:
      "Affiliated with the UP Board of Technical Education (BTEUP), Lucknow and approved by the All India Council for Technical Education (AICTE), New Delhi, the institution admits students through the statewide JEECUP examination. It operates with standard 3-year diploma curricula (75 regular seats per discipline plus lateral admission seats) with dedicated laboratory training.",
    aboutP2:
      "Beyond core classical engineering diplomas in Civil, Electrical, Electronics, and Mechanical (Production), the institute has continuously modernized facilities and launched modern specialized technical programs like the 1-year Post Graduate Diploma in Drone Technology to bridge high-tech industry demands.",
    specialProgram: {
      title: "Post Graduate Diploma in Drone Technology",
      desc: "1-year specialized postgraduate credential in autonomous aerial systems and geospatial cartography.",
      badge: "Specialized Program",
    },
    deptHeading: "Academic Departments (4)",
    deptSubheading: "Approved by AICTE and affiliated to Board of Technical Education Uttar Pradesh.",
    showMech: true,
    address: "Government Polytechnic Campus, Harra Ki Chungi, Azamgarh, Uttar Pradesh – 276001",
    locationType: "District Headquarters Campus",
    phone: "05462-297674",
    email: "sbpgpazamgarh@gmail.com",
    websiteUrl: "http://www.sbpgpazamgarh.in",
    websiteDisplay: "www.sbpgpazamgarh.in",
    verificationNote:
      "Note: Departmental administrative verification underway for ongoing digital portal synchronizations.",
  },
  bhilihili: {
    key: "bhilihili",
    name: "Govt Polytechnic Bhilihili, Azamgarh",
    heroTitle: "Government Polytechnic Bhilihili, Azamgarh",
    heroTagline: "Empowering the Innovators of Tomorrow",
    heroDescription:
      "A government technical institution established by the Department of Technical Education, Government of Uttar Pradesh, focused on practical, industry-oriented diploma engineering education.",
    shieldName: "GP Bhilihili",
    shieldCode: "Inst Code: BTEUP-4911",
    stats: {
      established: "2010",
      estSub: "Lalganj Tehsil Campus",
      departments: "3",
      deptSub: "3-Year State Diploma",
      seats: "246",
      faculty: "18",
    },
    principal: {
      name: "Dr. Shinjini Yadav",
      title: "Principal & Head of Institution",
      qualification: "Ph.D., M.Tech (Technical Education)",
      email: "gpazamgarh.bhilihili@gmail.com",
      phone: "+91-9532950104",
      joining: "2021 (Govt Appointed)",
      exp: "16+ Years Experience",
      bio: "Dr. Shinjini Yadav spearheads academic administration, laboratory modernizations, and technical student affairs at Government Polytechnic Bhilihili. Under her stewardship, the institute successfully expanded with Electrical and Electronics engineering wings in 2023, cultivating dynamic industry linkage and placement preparation.",
      notice:
        "Verified official administration under Principal Dr. Shinjini Yadav per Department of Technical Education records.",
      modalQual: "Ph.D. in Engineering, M.Tech (Distinction), Senior State Cadre",
    },
    aboutHeading: "About Govt Polytechnic Bhilihili",
    aboutSummary:
      "Government Polytechnic Bhilihili was established in 2010 by the Department of Technical Education, Government of Uttar Pradesh to democratize technical skills and engineering literacy across Lalganj Tehsil and eastern UP.",
    aboutP1:
      "The institute initially commenced operations focusing on its flagship Civil Engineering diploma program, and underwent an ambitious capacity expansion in 2023 with the introduction of Electrical Engineering and Electronics Engineering departments, tripling active student admissions.",
    aboutP2:
      "Situated at its permanent campus in Bhilihili, Tarwa, the polytechnic offers full AICTE-approved, BTEUP-affiliated curriculum, well-equipped practical laboratories, residential hostels, and active student mentorship circles.",
    specialProgram: {
      title: "2023 Curricular Expansion",
      desc: "Successfully launched Electrical & Electronics branches, scaling total sanctioned intake to 246 students.",
      badge: "Major Expansion",
    },
    deptHeading: "Academic Departments (3)",
    deptSubheading: "Offering 3 core engineering diplomas (Mechanical Engineering is NOT offered at Bhilihili).",
    showMech: false,
    address: "Government Polytechnic Bhilihili, Tarwa, Lalganj, Azamgarh – 276123",
    locationType: "Permanent Tehsil Campus, Tarwa",
    phone: "+91-9532950104",
    email: "gpazamgarh.bhilihili@gmail.com",
    websiteUrl: "http://www.gpbhilihili.in",
    websiteDisplay: "www.gpbhilihili.in",
    verificationNote: "Verified official administration under Principal Dr. Shinjini Yadav.",
  },
};

const galleryImages = [
  {
    id: 1,
    category: "campus",
    badge: "Campus Infrastructure",
    title: "Main Administrative Block",
    src: "/images/institution/admin-block.jpg",
  },
  {
    id: 2,
    category: "academic",
    badge: "Academic Labs",
    title: "Advanced Testing Laboratory",
    src: "/images/institution/testing-lab.jpg",
  },
  {
    id: 3,
    category: "events",
    badge: "Events",
    title: "State Placement & Alumni Day",
    src: "/images/institution/convocation.jpg",
  },
  {
    id: 4,
    category: "student",
    badge: "Student Life",
    title: "Survey & Field Project Teams",
    src: "/images/institution/student-survey.jpg",
  },
];

export default function InstitutionPage({
  initialInstitutionSlug,
}: {
  initialInstitutionSlug?: InstitutionSlug;
} = {}) {
  const router = useRouter();
  const [selectedCampus, setSelectedCampus] = useState<InstitutionKey>(
    initialInstitutionSlug ? INSTITUTION_SLUG_TO_KEY[initialInstitutionSlug] : "sbp"
  );
  const [isAboutExpanded, setIsAboutExpanded] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [galleryFilter, setGalleryFilter] = useState<GalleryCategory>("all");
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlayPaused, setIsAutoPlayPaused] = useState(false);

  const activeInstitutionSlug = INSTITUTION_KEY_TO_SLUG[selectedCampus];
  const current = institutions[selectedCampus];

  const handleSelectCampus = (campus: InstitutionKey) => {
    setSelectedCampus(campus);
    router.replace(`/institution/${INSTITUTION_KEY_TO_SLUG[campus]}`, { scroll: false });
  };

  const filteredGallery =
    galleryFilter === "all"
      ? galleryImages
      : galleryImages.filter((img) => img.category === galleryFilter);

  useEffect(() => {
    if (isAutoPlayPaused) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % galleryImages.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isAutoPlayPaused]);

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % galleryImages.length);
  const prevSlide = () =>
    setCurrentSlide((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);

  return (
    <div className="min-h-screen bg-slate-50/60 text-slate-800 flex flex-col font-sans">
      {/* STICKY SECONDARY SWITCHER & NAV */}
      <div className="sticky top-20 z-40 bg-white/95 backdrop-blur-xl border-b border-slate-200/80 shadow-sm transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Institution Switcher Pill */}
          <div
            className="w-full md:w-auto p-1 rounded-2xl bg-slate-100/90 border border-slate-200 flex items-stretch sm:items-center gap-1 shadow-inner"
            role="group"
            aria-label="Institution Switcher"
          >
            <button
              type="button"
              onClick={() => handleSelectCampus("sbp")}
              className={`transition-all duration-300 flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold ${
                selectedCampus === "sbp"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
              }`}
            >
              <School className="w-4 h-4" />
              <span>Savitri Bai Phule GP</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectCampus("bhilihili")}
              className={`transition-all duration-300 flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold ${
                selectedCampus === "bhilihili"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
              }`}
            >
              <Landmark className="w-4 h-4" />
              <span>GP Bhilihili</span>
            </button>
          </div>

          {/* Anchor Links */}
          <nav
            aria-label="Section Navigation"
            className="w-full md:w-auto overflow-x-auto no-scrollbar flex items-center gap-1.5 py-1 text-xs font-medium text-slate-600"
          >
            {[
              { id: "overview-section", label: "Overview" },
              { id: "principal-section", label: "Principal" },
              { id: "about-section", label: "About" },
              { id: "departments-section", label: "Departments" },
              { id: "facilities-section", label: "Facilities & Hostels" },
              { id: "gallery-section", label: "Gallery" },
              { id: "milestones-section", label: "Milestones" },
              { id: "contact-section", label: "Contact" },
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="px-3 py-1.5 rounded-full hover:bg-slate-100 hover:text-blue-600 whitespace-nowrap transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </div>

      <main className="w-full relative overflow-hidden">
        {/* Ambient atmospheric glows */}
        <div className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-[900px] h-[360px] bg-gradient-to-b from-blue-500/10 via-cyan-500/10 to-transparent blur-3xl rounded-full" />
        <div className="pointer-events-none absolute top-[900px] right-4 w-96 h-96 bg-blue-500/5 blur-[110px] rounded-full" />
        <div className="pointer-events-none absolute top-[2200px] left-6 w-96 h-96 bg-purple-500/5 blur-[110px] rounded-full" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
          {/* SECTION 1: HERO / INSTITUTION IDENTITY */}
          <motion.section
            key={current.key}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="scroll-mt-40 relative rounded-3xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-xl overflow-hidden p-6 sm:p-10 lg:p-12 xl:p-14"
            id="overview-section"
          >
            <div className="absolute -right-20 -top-20 w-96 h-96 rounded-full bg-blue-500/5 pointer-events-none" />
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-12 items-center">
              {/* Left Column: Details & Actions */}
              <div className="lg:col-span-7 xl:col-span-7 space-y-5">
                {/* Affiliation Badges */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                    Affiliated with BTEUP, Lucknow
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-50 text-cyan-800 text-xs font-semibold border border-cyan-200">
                    <Award className="w-3.5 h-3.5 text-cyan-600" />
                    Approved by AICTE, New Delhi
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200">
                    <Landmark className="w-3.5 h-3.5 text-slate-500" />
                    Govt. of Uttar Pradesh
                  </span>
                </div>

                {/* Main Title & Tagline */}
                <div>
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
                    {current.heroTitle}
                  </h1>
                  <p className="text-lg sm:text-xl text-blue-600 font-semibold mt-2">
                    {current.heroTagline}
                  </p>
                </div>

                <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
                  {current.heroDescription}
                </p>

                {/* Action CTAs */}
                <div className="pt-2 flex flex-wrap items-center gap-3.5">
                  <a
                    href="#departments-section"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold shadow-sm hover:bg-blue-700 transition-all no-underline"
                  >
                    <span>Explore Departments</span>
                    <ArrowDown className="w-4 h-4" />
                  </a>
                  <a
                    href="#facilities-section"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors text-sm font-semibold border border-slate-200 no-underline"
                  >
                    <Building2 className="w-4 h-4 text-slate-600" />
                    <span>Campus Facilities</span>
                  </a>
                  <a
                    href="#contact-section"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors text-sm font-semibold border border-slate-200 no-underline"
                  >
                    <Mail className="w-4 h-4 text-slate-600" />
                    <span>Contact Secretariat</span>
                  </a>
                </div>

                {/* Institution Verification & Code Strip */}
                <div className="pt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500 border-t border-slate-100">
                  <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>100% Government Institution</span>
                  </div>
                  <span className="text-slate-300">•</span>
                  <div className="font-medium text-slate-600">
                    Code: <span className="font-semibold text-slate-800 uppercase">{current.shieldCode}</span>
                  </div>
                  <span className="text-slate-300">•</span>
                  <div className="font-medium text-slate-600">
                    <span>{current.locationType}</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Prominent College Image Carousel Showcase */}
              <div className="lg:col-span-5 xl:col-span-5 w-full">
                <div
                  className="relative w-full h-80 sm:h-96 lg:h-[420px] rounded-3xl overflow-hidden shadow-2xl border border-slate-200/90 group bg-slate-950"
                  onMouseEnter={() => setIsAutoPlayPaused(true)}
                  onMouseLeave={() => setIsAutoPlayPaused(false)}
                >
                  {/* Image Slides */}
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={currentSlide}
                      src={galleryImages[currentSlide].src}
                      alt={galleryImages[currentSlide].title}
                      initial={{ opacity: 0, scale: 1.04 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                      className="w-full h-full object-cover select-none"
                    />
                  </AnimatePresence>

                  {/* Top Floating Glass Badges */}
                  <div className="absolute top-4 inset-x-4 flex items-center justify-between pointer-events-none z-10">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/75 backdrop-blur-md border border-white/20 text-white text-xs font-semibold shadow-lg">
                      {selectedCampus === "sbp" ? (
                        <School className="w-3.5 h-3.5 text-blue-400" />
                      ) : (
                        <Landmark className="w-3.5 h-3.5 text-cyan-400" />
                      )}
                      <span>{current.shieldName}</span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-600/90 backdrop-blur-md text-white text-[11px] font-bold shadow-lg">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Govt Certified</span>
                    </div>
                  </div>

                  {/* Previous / Next Arrow Controls */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      prevSlide();
                    }}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white flex items-center justify-center opacity-80 sm:opacity-0 group-hover:opacity-100 transition-all duration-200 z-10 active:scale-95 shadow-lg"
                    aria-label="Previous campus photo"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      nextSlide();
                    }}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white flex items-center justify-center opacity-80 sm:opacity-0 group-hover:opacity-100 transition-all duration-200 z-10 active:scale-95 shadow-lg"
                    aria-label="Next campus photo"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>

                  {/* Bottom Gradient Scrim & Caption */}
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent z-10 text-white flex flex-col justify-end">
                    <span className="text-[11px] uppercase tracking-wider text-cyan-300 font-bold mb-1">
                      {galleryImages[currentSlide].badge}
                    </span>
                    <h3 className="text-base sm:text-lg font-bold text-white drop-shadow-sm leading-snug">
                      {galleryImages[currentSlide].title}
                    </h3>

                    {/* Dots indicator & counter */}
                    <div className="flex items-center justify-between pt-3 mt-1 border-t border-white/15">
                      <div className="flex items-center gap-1.5">
                        {galleryImages.map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setCurrentSlide(idx)}
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                              currentSlide === idx
                                ? "w-6 bg-cyan-400"
                                : "w-2 bg-white/40 hover:bg-white/80"
                            }`}
                            aria-label={`Go to slide ${idx + 1}`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-mono text-slate-300 bg-black/40 px-2 py-0.5 rounded-full backdrop-blur-xs">
                        {currentSlide + 1} / {galleryImages.length}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Sub-strip with quick link to full gallery */}
                <div className="mt-3 px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Images className="w-3.5 h-3.5 text-blue-600" />
                    <span className="font-medium">Campus Photo Archive (4 High-Res Shots)</span>
                  </div>
                  <a
                    href="#gallery-section"
                    className="text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-1 no-underline transition-colors"
                  >
                    <span>View All</span>
                    <ArrowRight className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          </motion.section>

          {/* SECTION 2: KEY INSTITUTIONAL STATISTICS (Quick scan 4-card strip) */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <div className="rounded-2xl bg-white/90 backdrop-blur-md p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-bold uppercase tracking-wider">Established</span>
                <Clock className="w-5 h-5 text-blue-600" />
              </div>
              <div className="mt-4">
                <span className="text-3xl sm:text-4xl font-black text-blue-600 tracking-tight">
                  {current.stats.established}
                </span>
                <p className="text-xs text-slate-500 mt-0.5">Foundation Year</p>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-slate-500 text-xs">
                <Building2 className="w-3.5 h-3.5" />
                <span>{current.stats.estSub}</span>
              </div>
            </div>

            <div className="rounded-2xl bg-white/90 backdrop-blur-md p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-bold uppercase tracking-wider">Departments</span>
                <Layers className="w-5 h-5 text-blue-600" />
              </div>
              <div className="mt-4">
                <span className="text-3xl sm:text-4xl font-black text-blue-600 tracking-tight">
                  {current.stats.departments}
                </span>
                <p className="text-xs text-slate-500 mt-0.5">Engineering Branches</p>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-slate-500 text-xs">
                <BookOpen className="w-3.5 h-3.5" />
                <span>{current.stats.deptSub}</span>
              </div>
            </div>

            <div className="rounded-2xl bg-white/90 backdrop-blur-md p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-bold uppercase tracking-wider">Sanctioned Seats</span>
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div className="mt-4">
                <span className="text-3xl sm:text-4xl font-black text-blue-600 tracking-tight">
                  {current.stats.seats}
                </span>
                <p className="text-xs text-slate-500 mt-0.5">Total Intake Capacity</p>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-slate-500 text-xs">
                <UserCheck className="w-3.5 h-3.5" />
                <span>JEECUP State Allotment</span>
              </div>
            </div>

            <div className="rounded-2xl bg-white/90 backdrop-blur-md p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-bold uppercase tracking-wider">Faculty &amp; Staff</span>
                <Award className="w-5 h-5 text-blue-600" />
              </div>
              <div className="mt-4">
                <span className="text-3xl sm:text-4xl font-black text-blue-600 tracking-tight">
                  {current.stats.faculty}
                </span>
                <p className="text-xs text-slate-500 mt-0.5">Technical &amp; Admin Cadre</p>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-slate-500 text-xs">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Govt. Approved Cadre</span>
              </div>
            </div>
          </section>

          {/* SECTION 3: PRINCIPAL / HEAD OF INSTITUTION */}
          <section
            className="scroll-mt-40 rounded-3xl bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 sm:p-8 shadow-sm"
            id="principal-section"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs uppercase tracking-wider font-semibold">
                  <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                  Head of Institution
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                  Executive Leadership
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Principal belongs strictly to the institutional governance tier.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4 text-blue-600" />
                <span>Official Departmental Cadre</span>
              </div>
            </div>

            <div className="mt-6 flex flex-col lg:flex-row items-start gap-8">
              {/* Dynamic Principal Card */}
              <div className="w-full lg:w-1/3 flex flex-col items-center text-center p-6 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="w-28 h-28 rounded-2xl bg-blue-100/70 border-2 border-blue-200 flex items-center justify-center text-blue-600 shadow-sm overflow-hidden mb-4 relative">
                  {selectedCampus === "sbp" ? (
                    <School className="w-14 h-14" />
                  ) : (
                    <UserCheck className="w-14 h-14" />
                  )}
                </div>
                <h3 className="text-xl font-bold text-slate-900">{current.principal.name}</h3>
                <p className="text-sm text-blue-600 font-semibold mt-1">
                  {current.principal.title}
                </p>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 mt-2 rounded-full bg-blue-50 text-blue-700 text-[11px] font-medium border border-blue-100">
                  {current.principal.qualification}
                </span>

                <div className="w-full mt-4 pt-4 border-t border-slate-200 space-y-2 text-left text-xs sm:text-sm">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="truncate font-medium">{current.principal.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Phone className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="font-medium">{current.principal.phone}</span>
                  </div>
                </div>
              </div>

              {/* Principal Bio & Credentials */}
              <div className="w-full lg:w-2/3 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                        Appointment
                      </span>
                      <span className="text-sm sm:text-base text-slate-900 font-bold mt-0.5 block">
                        {current.principal.joining}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                        Service Tenure
                      </span>
                      <span className="text-sm sm:text-base text-slate-900 font-bold mt-0.5 block">
                        {current.principal.exp}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 col-span-2 sm:col-span-1">
                      <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                        Council Authority
                      </span>
                      <span className="text-sm sm:text-base text-slate-900 font-bold mt-0.5 block">
                        AICTE &amp; BTEUP
                      </span>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-base text-slate-900 font-bold mb-2">
                      Institutional Leadership Statement
                    </h4>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {current.principal.bio}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-100 flex items-start gap-3">
                    <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <p className="text-xs sm:text-sm text-slate-600">{current.principal.notice}</p>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 shadow-sm transition-all"
                  >
                    <Award className="w-4 h-4" />
                    <span>View Leadership Credentials</span>
                  </button>
                  <a
                    href="#contact-section"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 text-xs sm:text-sm font-semibold transition-colors border border-slate-200 no-underline"
                  >
                    <Mail className="w-4 h-4 text-slate-600" />
                    <span>Contact Principal Office</span>
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 4: ABOUT THE INSTITUTION */}
          <section
            className="scroll-mt-40 rounded-3xl bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 sm:p-10 shadow-sm"
            id="about-section"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-50 text-cyan-800 text-xs font-semibold border border-cyan-100">
                <BookOpen className="w-3.5 h-3.5 text-cyan-600" />
                Institutional Profile &amp; Governance
              </span>
              <span className="text-slate-400 text-xs hidden sm:inline">
                Affiliated to BTEUP Lucknow
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3">
              {current.aboutHeading}
            </h2>

            <p className="text-base text-slate-600 leading-relaxed">
              {current.aboutSummary}
            </p>

            {/* Expandable Content */}
            <AnimatePresence>
              {isAboutExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="mt-4 pt-4 border-t border-slate-200 space-y-4 text-sm text-slate-600 leading-relaxed overflow-hidden"
                >
                  <p>{current.aboutP1}</p>
                  <p>{current.aboutP2}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-2">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-sm font-bold text-blue-600 block mb-1">
                        Statewide JEECUP Merit
                      </span>
                      <p className="text-xs text-slate-500">
                        Merit-ranked entrance counseling drives 100% transparent admission for
                        aspiring technicians across UP.
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-sm font-bold text-blue-600 block mb-1">
                        Practical Apprentice Pathways
                      </span>
                      <p className="text-xs text-slate-500">
                        Structured industrial workshops, state training internships, and active
                        regional recruitment drives.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-4 pt-2">
              <button
                type="button"
                onClick={() => setIsAboutExpanded(!isAboutExpanded)}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-blue-600 hover:text-blue-800 transition-colors"
              >
                <span>{isAboutExpanded ? "Read Less" : "Read More"}</span>
                {isAboutExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          </section>

          {/* SECTION 5: ACADEMIC DEPARTMENTS */}
          <section className="scroll-mt-40 space-y-6" id="departments-section">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs uppercase tracking-wider mb-2 font-semibold">
                  <Compass className="w-3.5 h-3.5 text-blue-600" />
                  Academic Offerings
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {current.deptHeading}
                </h2>
                <p className="text-sm text-slate-500">{current.deptSubheading}</p>
              </div>
              <div className="text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 px-4 py-2 rounded-xl flex items-center gap-2 self-start md:self-auto shadow-sm">
                <Users className="w-4 h-4 text-blue-600" />
                <span>
                  Intake: <strong>75 Regular + 7 Lateral Seats / Dept</strong>
                </span>
              </div>
            </div>

            {/* Department Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card 1: Civil */}
              <div className="rounded-3xl bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Building2 className="w-6 h-6" />
                    </span>
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold border border-slate-200">
                      Seats: 75 Regular + 7 Lateral
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Civil Engineering</h3>
                  <p className="text-sm text-slate-600 mb-5 leading-relaxed">
                    Design, construction, infrastructure, surveying, and environmental engineering.
                    Field surveying with modern Total Stations and materials analysis.
                  </p>
                  <div className="mb-5">
                    <span className="text-[11px] text-slate-400 uppercase tracking-wider block mb-2 font-semibold">
                      Key Laboratories
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                        Surveying Lab
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                        Concrete Tech Lab
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                        Soil Mechanics
                      </span>
                    </div>
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-medium">3-Year AICTE Diploma</span>
                  <Link
                    href={`/institution/${activeInstitutionSlug}/departments/civil`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 group-hover:text-blue-800 transition-colors no-underline"
                  >
                    <span>View Details</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>

              {/* Card 2: Electrical */}
              <div className="rounded-3xl bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Cpu className="w-6 h-6" />
                    </span>
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold border border-slate-200">
                      Seats: 75 Regular + 7 Lateral
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">
                    Electrical Engineering
                  </h3>
                  <p className="text-sm text-slate-600 mb-5 leading-relaxed">
                    Electrical systems, power generation, transmission, electrical machines,
                    switchgear protection, and contemporary industrial electrical maintenance.
                  </p>
                  <div className="mb-5">
                    <span className="text-[11px] text-slate-400 uppercase tracking-wider block mb-2 font-semibold">
                      Key Laboratories
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                        Machines Lab
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                        Power Electronics
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                        Wiring &amp; Safety
                      </span>
                    </div>
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-medium">3-Year AICTE Diploma</span>
                  <Link
                    href={`/institution/${activeInstitutionSlug}/departments/electrical`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 group-hover:text-blue-800 transition-colors no-underline"
                  >
                    <span>View Details</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>

              {/* Card 3: Electronics */}
              <div className="rounded-3xl bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Terminal className="w-6 h-6" />
                    </span>
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold border border-slate-200">
                      Seats: 75 Regular + 7 Lateral
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">
                    Electronics Engineering
                  </h3>
                  <p className="text-sm text-slate-600 mb-5 leading-relaxed">
                    Solid-state electronics, communications, digital signal processing,
                    microcontroller programming, and PCB testing technologies.
                  </p>
                  <div className="mb-5">
                    <span className="text-[11px] text-slate-400 uppercase tracking-wider block mb-2 font-semibold">
                      Key Laboratories
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                        Microprocessor Lab
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                        Analog &amp; Digital
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                        Comm. Systems
                      </span>
                    </div>
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-medium">3-Year AICTE Diploma</span>
                  <Link
                    href={`/institution/${activeInstitutionSlug}/departments/electronics`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 group-hover:text-blue-800 transition-colors no-underline"
                  >
                    <span>View Details</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>

              {/* Card 4: Mechanical (Production) - Strictly shown for SBP only */}
              {current.showMech && (
                <div className="rounded-3xl bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <Wrench className="w-6 h-6" />
                      </span>
                      <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold border border-slate-200">
                        Seats: 75 Regular + 7 Lateral
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">
                      Mechanical Engineering (Production)
                    </h3>
                    <p className="text-sm text-slate-600 mb-5 leading-relaxed">
                      Production systems, machine tool operations, thermal engineering, CAD/CAM
                      drafting, manufacturing processes, and metallurgy.
                    </p>
                    <div className="mb-5">
                      <span className="text-[11px] text-slate-400 uppercase tracking-wider block mb-2 font-semibold">
                        Key Laboratories
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                          Machine Tool Workshop
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                          Thermal Engineering
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
                          CNC Lab
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-400 font-medium">3-Year AICTE Diploma</span>
                    <Link
                      href={`/institution/${activeInstitutionSlug}/departments/mechanical`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 group-hover:text-blue-800 transition-colors no-underline"
                    >
                      <span>View Details</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Special Programs Banner */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-50 via-cyan-50 to-slate-50 border border-blue-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  {selectedCampus === "sbp" ? (
                    <Plane className="w-6 h-6" />
                  ) : (
                    <Sparkles className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <span className="text-base font-bold text-blue-900 block">
                    {current.specialProgram.title}
                  </span>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    {current.specialProgram.desc}
                  </p>
                </div>
              </div>
              <span className="px-3.5 py-1.5 rounded-full bg-white text-blue-700 text-xs font-bold border border-blue-200 self-start sm:self-auto shrink-0 shadow-xs">
                {current.specialProgram.badge}
              </span>
            </div>
          </section>

          {/* SECTION 6: CAMPUS & FACILITIES */}
          <section className="scroll-mt-40 space-y-6" id="facilities-section">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-50 text-cyan-800 text-xs font-semibold uppercase tracking-wider">
                  <Building2 className="w-3.5 h-3.5 text-cyan-600" />
                  Campus Infrastructure
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                  Campus &amp; Facilities
                </h2>
                <p className="text-sm text-slate-500">
                  Modern technical laboratories, workshops, and residential hostels supporting
                  complete student life.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-medium">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>24x7 Monitored Campus</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Facility 1: Hostels */}
              <div className="rounded-3xl bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                    <Bed className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    Student Residential Hostels
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                    Comfortable residential quarters on-campus. Features a Boys&apos; Hostel (~120
                    seats) and Girls&apos; Hostel (~60+ seats) with dining mess and study rooms.
                  </p>
                </div>
                <div className="space-y-1.5 pt-3 border-t border-slate-100 text-xs text-slate-500">
                  <div className="flex items-center justify-between">
                    <span>Boys&apos; Hostel Intake:</span>{" "}
                    <span className="font-semibold text-slate-900">~120 Capacity</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Girls&apos; Hostel Intake:</span>{" "}
                    <span className="font-semibold text-slate-900">~60+ Capacity</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Security:</span>{" "}
                    <span className="text-blue-600 font-semibold">24x7 Wardens &amp; CCTV</span>
                  </div>
                </div>
              </div>

              {/* Facility 2: Central Library */}
              <div className="rounded-3xl bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
                    <Library className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    Central Library &amp; Reading Hall
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                    Comprehensive repository of engineering textbooks, BTEUP curriculum references,
                    technical journals, national periodicals, and quiet reading desks.
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-600">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100">15,000+ Volumes</span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100">Book Bank Facility</span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100">Digital Catalog</span>
                </div>
              </div>

              {/* Facility 3: CAD/CAM Labs */}
              <div className="rounded-3xl bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                    <Terminal className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    Computer &amp; CAD/CAM Labs
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                    High-speed networked computing laboratories equipped with CAD drafting suites,
                    software programming workstations, and high-bandwidth internet.
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-600">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100">AutoCAD &amp; SolidWorks</span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100">High-Speed LAN</span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100">UPS Backup</span>
                </div>
              </div>

              {/* Facility 4: Engineering Workshops */}
              <div className="rounded-3xl bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                    <Wrench className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    Engineering Workshops
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                    Extensive mechanical fitting, foundry, welding, sheet metal, carpentry, and
                    machine shops delivering industrial trades craftsmanship.
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-600">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100">
                    Lathe &amp; Milling Machines
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100">Arc &amp; Gas Welding</span>
                </div>
              </div>

              {/* Facility 5: Surveying & Testing Labs */}
              <div className="rounded-3xl bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                    <Compass className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    Surveying &amp; Materials Testing
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                    Civil engineering testing stations with concrete compression setups, digital
                    theodolites, soil testing rigs, and total stations.
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-600">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100">Total Stations</span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100">Compression Testing</span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100">Soil Mechanics</span>
                </div>
              </div>

              {/* Facility 6: Sports & Seminar Arena */}
              <div className="rounded-3xl bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center mb-4">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    Sports &amp; Seminar Arena
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                    Audio-visual equipped multi-purpose auditorium for academic seminars and annual
                    festivals, complemented by an open athletic field.
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-600">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100">AV Auditorium</span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100">Volleyball &amp; Cricket</span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100">Cultural Stage</span>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 7: CAMPUS GALLERY */}
          <section className="scroll-mt-40 space-y-6" id="gallery-section">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold uppercase tracking-wider">
                  <Images className="w-3.5 h-3.5 text-blue-600" />
                  Visual Showcase
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                  Campus Gallery
                </h2>
                <p className="text-sm text-slate-500">
                  A glimpse of institutional life, laboratories, and student activities.
                </p>
              </div>

              {/* Category Filter Buttons */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "campus", label: "Campus" },
                    { id: "academic", label: "Academic" },
                    { id: "events", label: "Events" },
                    { id: "student", label: "Student Life" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGalleryFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      galleryFilter === tab.id
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4-Grid Photo Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredGallery.map((img) => (
                <div
                  key={img.id}
                  className="group relative rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shadow-sm aspect-[4/3]"
                >
                  <img
                    alt={img.title}
                    src={img.src}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/85 via-slate-900/20 to-transparent opacity-90 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4 text-white">
                    <span className="text-[11px] uppercase tracking-wider text-cyan-300 font-bold">
                      {img.badge}
                    </span>
                    <span className="text-sm font-bold text-white mt-0.5">{img.title}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SECTION 8: MILESTONES / HISTORY */}
          <section
            className="scroll-mt-40 rounded-3xl bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 sm:p-10 shadow-sm"
            id="milestones-section"
          >
            <div className="mb-8">
              <span className="text-xs text-blue-600 uppercase tracking-wider font-bold">
                Institutional Evolution
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                Milestones &amp; Historic Path
              </h2>
              <p className="text-sm text-slate-500">
                Key chronological turning points in technical education delivery.
              </p>
            </div>

            <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-2.5 sm:before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {selectedCampus === "sbp" ? (
                <>
                  {/* SBP Timeline 1 */}
                  <div className="relative">
                    <span className="absolute -left-6 sm:-left-8 top-1.5 w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center ring-4 ring-white" />
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-base font-bold text-blue-600">1963</span>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold">
                          Foundational Charter
                        </span>
                      </div>
                      <h4 className="text-base text-slate-900 font-bold">
                        Establishment of Government Polytechnic Azamgarh
                      </h4>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        Constituted by the Department of Technical Education, Government of Uttar
                        Pradesh, establishing a dedicated regional center for technical manpower
                        development.
                      </p>
                    </div>
                  </div>

                  {/* SBP Timeline 2 */}
                  <div className="relative">
                    <span className="absolute -left-6 sm:-left-8 top-1.5 w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center ring-4 ring-white" />
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-base font-bold text-blue-600">Expansion</span>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
                          Curricular Diversification
                        </span>
                      </div>
                      <h4 className="text-base text-slate-900 font-bold">
                        Multi-Discipline Engineering Accreditation
                      </h4>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        Consolidated four comprehensive diploma wings: Civil, Electrical,
                        Electronics, and Mechanical Engineering (Production) with full AICTE
                        clearance.
                      </p>
                    </div>
                  </div>

                  {/* SBP Timeline 3 */}
                  <div className="relative">
                    <span className="absolute -left-6 sm:-left-8 top-1.5 w-5 h-5 rounded-full bg-cyan-600 flex items-center justify-center ring-4 ring-white" />
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-base font-bold text-blue-600">Present Era</span>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-800 font-semibold">
                          Advanced Programs
                        </span>
                      </div>
                      <h4 className="text-base text-slate-900 font-bold">
                        Drone Tech &amp; High-Tech Vocational Leadership
                      </h4>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        Inaugurated the 1-Year Post Graduate Diploma in Drone Technology and state
                        placement partnerships mentoring thousands of practicing engineers across
                        the nation.
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Bhilihili Timeline 1 */}
                  <div className="relative">
                    <span className="absolute -left-6 sm:-left-8 top-1.5 w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center ring-4 ring-white" />
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-base font-bold text-blue-600">2010</span>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold">
                          Tehsil Charter
                        </span>
                      </div>
                      <h4 className="text-base text-slate-900 font-bold">
                        Inauguration with Civil Engineering Discipline
                      </h4>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        Formally constituted by the Department of Technical Education, Uttar
                        Pradesh at Tarwa, Lalganj Tehsil, with its founding 3-year diploma in Civil
                        Engineering.
                      </p>
                    </div>
                  </div>

                  {/* Bhilihili Timeline 2 */}
                  <div className="relative">
                    <span className="absolute -left-6 sm:-left-8 top-1.5 w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center ring-4 ring-white" />
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-base font-bold text-blue-600">2023</span>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
                          Curricular Expansion
                        </span>
                      </div>
                      <h4 className="text-base text-slate-900 font-bold">
                        Addition of Electrical &amp; Electronics Engineering
                      </h4>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        Major governmental infrastructure expansion introducing accredited branches
                        for Electrical Engineering and Electronics Engineering, scaling total intake
                        to 246 seats.
                      </p>
                    </div>
                  </div>

                  {/* Bhilihili Timeline 3 */}
                  <div className="relative">
                    <span className="absolute -left-6 sm:-left-8 top-1.5 w-5 h-5 rounded-full bg-cyan-600 flex items-center justify-center ring-4 ring-white" />
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-base font-bold text-blue-600">Present Era</span>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-800 font-semibold">
                          Active Operations
                        </span>
                      </div>
                      <h4 className="text-base text-slate-900 font-bold">
                        Permanent Campus at Bhilihili, Tarwa
                      </h4>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        Operating with 3 AICTE branches under the leadership of Principal Dr.
                        Shinjini Yadav, modern test laboratories, and vibrant alumni community
                        circles.
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* SECTION 9: CONTACT & ADMINISTRATIVE REGISTRY */}
          <section
            className="scroll-mt-40 rounded-3xl bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 sm:p-10 shadow-sm"
            id="contact-section"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 mb-6 border-b border-slate-200 gap-4">
              <div>
                <span className="text-xs text-blue-600 uppercase tracking-wider font-bold">
                  Institutional Governance
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                  Contact &amp; Administrative Registry
                </h2>
                <p className="text-sm text-slate-500">
                  Official communications channel for alumni, parents, and administrative records.
                </p>
              </div>
              <a
                href="https://maps.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 text-blue-600 hover:bg-slate-200 transition-colors text-xs sm:text-sm font-semibold border border-slate-200 self-start md:self-auto no-underline"
              >
                <Compass className="w-4 h-4" />
                <span>Get Directions</span>
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Campus Location */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Campus Location
                  </span>
                  <p className="text-sm font-medium text-slate-900 leading-relaxed">
                    {current.address}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200 flex items-center gap-1.5 text-blue-600 text-xs font-semibold">
                  <Landmark className="w-3.5 h-3.5" />
                  <span>{current.locationType}</span>
                </div>
              </div>

              {/* Official Registry */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                    <Phone className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Official Registry
                  </span>
                  <div className="space-y-2 mt-2">
                    <div className="flex items-center gap-2 text-slate-900 text-sm">
                      <Phone className="w-4 h-4 text-slate-400" />
                      <span className="font-semibold">{current.phone}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-900 text-sm">
                      <Mail className="w-4 h-4 text-slate-400" />
                      <a
                        href={`mailto:${current.email}`}
                        className="text-blue-600 hover:underline font-semibold break-all text-xs sm:text-sm"
                      >
                        {current.email}
                      </a>
                    </div>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200 flex items-center gap-1.5 text-slate-500 text-xs">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Mon - Sat: 9:30 AM to 5:00 PM</span>
                </div>
              </div>

              {/* Official Web Portal */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                    <Globe className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Official Web Portal
                  </span>
                  <div className="mt-2">
                    <a
                      href={current.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600 font-bold text-sm hover:underline"
                    >
                      <span>{current.websiteDisplay}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <p className="text-xs text-slate-500 mt-2">{current.verificationNote}</p>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200 flex items-center gap-1.5 text-blue-600 text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Government Authorized</span>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 10: ALUMNI NETWORK CTA BANNER */}
          <AlumniCtaBanner institutionSlug={activeInstitutionSlug} />
        </div>
      </main>

      {/* MODAL: PRINCIPAL PROFILE CREDENTIALS */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative"
            >
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="absolute top-6 right-6 w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-2xl bg-blue-100/70 border border-blue-200 flex items-center justify-center text-blue-600">
                  {selectedCampus === "sbp" ? (
                    <School className="w-8 h-8" />
                  ) : (
                    <UserCheck className="w-8 h-8" />
                  )}
                </div>
                <div>
                  <span className="text-[11px] text-blue-600 uppercase font-bold tracking-wider">
                    Official Executive Credential
                  </span>
                  <h3 className="text-xl font-bold text-slate-900">{current.principal.name}</h3>
                  <p className="text-xs text-slate-500">{current.principal.title}</p>
                </div>
              </div>

              <div className="space-y-3 text-sm text-slate-600 mb-6 border-y border-slate-200 py-4">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Highest Qualification:</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {current.principal.modalQual}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Appointed Under:</span>
                  <span className="font-semibold text-slate-900">
                    Dept of Technical Education, UP
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Council Affiliation:</span>
                  <span className="font-semibold text-slate-900">AICTE &amp; BTEUP Board</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Administrative Status:</span>
                  <span className="text-blue-600 font-semibold">Gazetted Directorate Head</span>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 transition-colors"
                >
                  Close Registry Card
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
