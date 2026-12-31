import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowLeft, Briefcase, Building2, Calendar, ExternalLink, MapPin } from 'lucide-react';
import { API_BASE } from '@/lib/api';
import type { JobOpportunity } from '@/types';

async function fetchOpportunity(slug: string): Promise<JobOpportunity | null> {
  const res = await fetch(`${API_BASE}/opportunities/${encodeURIComponent(slug)}`, {
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const json = await res.json();
  return json?.data || null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await fetchOpportunity(slug);
  if (!item) return { title: 'Opportunity Unavailable | Alumni Network' };
  return {
    title: `${item.title} at ${item.company} | Alumni Opportunities`,
    description: item.description.slice(0, 155),
  };
}

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const job = await fetchOpportunity(slug);
  if (!job) notFound();

  return (
    <div className="min-h-screen bg-[#EBE7E2] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/opportunities"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600 mb-6 no-underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Opportunities</span>
        </Link>

        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-10">
          <div className="flex flex-wrap gap-2 mb-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100">
              <Briefcase className="w-3.5 h-3.5" />
              {job.opportunityType.replace(/_/g, ' ')}
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
              {job.workMode}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">{job.title}</h1>

          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 pb-6 mb-6 border-b border-slate-100">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
              <Building2 className="w-4 h-4 text-blue-600" />
              {job.company}
            </span>
            {job.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400" />
                {job.location}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" />
              Deadline: {new Date(job.applicationDeadline).toLocaleDateString()}
            </span>
          </div>

          <div className="text-slate-700 leading-relaxed whitespace-pre-line mb-8">
            {job.description}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-slate-100">
            <span className="text-xs text-slate-500">Shared by {job.postedByName}</span>
            <a
              href={job.applicationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold no-underline"
            >
              <span>Apply Externally</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
