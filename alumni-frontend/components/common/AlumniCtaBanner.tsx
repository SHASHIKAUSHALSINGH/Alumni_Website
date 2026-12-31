import Link from "next/link";
import { Users, ArrowRight, CheckCircle2, GraduationCap, Award } from "lucide-react";

interface AlumniCtaBannerProps {
  className?: string;
  institutionSlug?: string;
}

export default function AlumniCtaBanner({
  className = "",
  institutionSlug,
}: AlumniCtaBannerProps) {
  const registerHref = institutionSlug
    ? `/register?institution=${encodeURIComponent(institutionSlug)}`
    : "/register";
  const searchHref = institutionSlug
    ? `/search?institution=${encodeURIComponent(institutionSlug)}`
    : "/search";
  return (
    <section
      className={`relative rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-700 to-purple-800 p-8 sm:p-12 text-white shadow-xl overflow-hidden ${className}`}
    >
      <div className="absolute -right-20 -bottom-20 w-80 h-80 rounded-full bg-white/10 blur-2xl pointer-events-none" />
      <div className="absolute left-1/3 -top-24 w-60 h-60 rounded-full bg-cyan-400/10 blur-xl pointer-events-none" />
      <div className="relative z-10 max-w-3xl">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold mb-4">
          <Users className="w-4 h-4" />
          <span>Azamgarh Government Polytechnics Alumni Portal</span>
        </div>
        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight mb-4">
          Stay Connected With Fellow Graduates
        </h2>
        <p className="text-sm sm:text-base text-blue-100 max-w-2xl mb-8 leading-relaxed">
          Register your profile or browse published alumni records across Savitri Bai Phule
          Government Polytechnic, Azamgarh and Government Polytechnic Bhilihili, Azamgarh.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href={registerHref}
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-white text-blue-700 font-bold hover:bg-blue-50 transition-all shadow-md no-underline text-sm sm:text-base"
          >
            <span>Register Now</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href={searchHref}
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-white/15 text-white backdrop-blur-md font-bold hover:bg-white/25 transition-all no-underline text-sm sm:text-base"
          >
            <span>Browse Directory</span>
            <Users className="w-4 h-4" />
          </Link>
        </div>
        <div className="mt-8 pt-6 border-t border-white/20 flex flex-wrap items-center gap-6 text-white/80 text-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Admin-Reviewed Alumni Profiles</span>
          </div>
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-cyan-300" />
            <span>SBP Azamgarh (4411) &amp; GP Bhilihili (4448)</span>
          </div>
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-purple-300" />
            <span>Alumni Mentorship &amp; Directory</span>
          </div>
        </div>
      </div>
    </section>
  );
}
