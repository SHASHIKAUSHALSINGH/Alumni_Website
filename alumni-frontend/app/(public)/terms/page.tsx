import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Use | Alumni Network',
  description: 'Terms and community guidelines for the Official Polytechnic Alumni Network.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#EBE7E2] py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 shadow-sm space-y-6">
        <h1 className="text-3xl font-bold text-slate-900">Terms of Use</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          By registering or submitting achievements, job opportunities, event registrations, or
          mentorship requests on this portal, you agree to provide accurate academic and
          professional information.
        </p>
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">1. Verification &amp; Moderation</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            All self-submitted alumni profiles, achievements, and career postings undergo review by
            authorized institutional administrators prior to public publication.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">2. Acceptable Community Conduct</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Harassment, spam, fraudulent opportunity postings, or unauthorized scraping of directory
            information is prohibited and may result in immediate archival or restriction.
          </p>
        </section>
      </div>
    </div>
  );
}
