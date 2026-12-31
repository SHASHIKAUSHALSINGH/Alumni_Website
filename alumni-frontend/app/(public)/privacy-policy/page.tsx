import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy | Alumni Network',
  description: 'Data protection, privacy defaults, and personal information handling policy for the Alumni Network.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#EBE7E2] py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 shadow-sm space-y-6">
        <h1 className="text-3xl font-bold text-slate-900">Privacy Policy</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          The Official Alumni Network for Savitri Bai Phule Government Polytechnic, Azamgarh and
          Government Polytechnic Bhilihili, Azamgarh protects alumni personal information by design.
        </p>
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">1. Sensitive Contact Defaults</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Personal email addresses, phone numbers, enrollment numbers, and supporting verification
            documents are private by default and are never exposed on public directory listings or
            public profile APIs unless explicitly opted in.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">2. Directory &amp; Profile Visibility</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Only administrator-approved profiles with active published visibility appear in public
            search results and institution statistics. Pending, rejected, hidden, and archived
            records are excluded from public endpoints.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">3. Corrections &amp; Removal Requests</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Alumni may request profile updates, visibility changes, or archival at any time through
            the official Contact Us desk.
          </p>
        </section>
      </div>
    </div>
  );
}
