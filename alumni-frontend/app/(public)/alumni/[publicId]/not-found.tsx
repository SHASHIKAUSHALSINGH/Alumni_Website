import Link from 'next/link';
import { GraduationCap, ArrowLeft } from 'lucide-react';

export default function AlumniNotFound() {
  return (
    <div className="min-h-[70vh] bg-slate-50 flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm">
        <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-5">
          <GraduationCap className="w-8 h-8 text-slate-400" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Alumni Profile Unavailable</h1>
        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          We couldn&apos;t find a published alumni profile at this link. The profile may not exist,
          may be awaiting verification, or may have restricted visibility.
        </p>
        <Link
          href="/search"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors no-underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Browse Alumni Directory</span>
        </Link>
      </div>
    </div>
  );
}
