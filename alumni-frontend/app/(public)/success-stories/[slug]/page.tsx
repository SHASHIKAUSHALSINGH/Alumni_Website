import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowLeft, Award, Calendar, School } from 'lucide-react';
import { API_BASE } from '@/lib/api';
import type { SuccessStory } from '@/types';

async function fetchStory(slug: string): Promise<SuccessStory | null> {
  const res = await fetch(`${API_BASE}/success-stories/${encodeURIComponent(slug)}`, {
    cache: 'no-store',
  });
  if (res.status === 404) return null;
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
  const story = await fetchStory(slug);
  if (!story) return { title: 'Story Not Found | Alumni Network' };
  return {
    title: `${story.title} | Alumni Success Stories`,
    description: story.description.slice(0, 155),
  };
}

export default async function SuccessStoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const story = await fetchStory(slug);
  if (!story) notFound();

  const instName =
    story.institutionId && typeof story.institutionId === 'object'
      ? story.institutionId.name
      : '';

  return (
    <div className="min-h-screen bg-[#EBE7E2] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/success-stories"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600 mb-6 no-underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Success Stories</span>
        </Link>

        <article className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100">
              <Award className="w-3.5 h-3.5" />
              {story.category.replace(/_/g, ' ')}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
              <Calendar className="w-3.5 h-3.5" />
              {new Date(story.achievementDate).toLocaleDateString()}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3">{story.title}</h1>

          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 pb-6 mb-6 border-b border-slate-100">
            <span className="font-semibold text-slate-900">
              {story.alumniName}
              {story.alumniBatch ? ` (Batch ${story.alumniBatch})` : ''}
            </span>
            {instName && (
              <span className="inline-flex items-center gap-1.5">
                <School className="w-4 h-4 text-blue-600" />
                {instName}
              </span>
            )}
          </div>

          <div className="text-slate-700 leading-relaxed whitespace-pre-line text-base">
            {story.description}
          </div>
        </article>
      </div>
    </div>
  );
}
