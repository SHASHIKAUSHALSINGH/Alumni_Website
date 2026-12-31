"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, Calendar, Loader2, Plus, School, Search, X } from 'lucide-react';
import { institutionApi, storiesApi } from '@/lib/api';
import type { Institution, SuccessStory } from '@/types';

const STORY_CATEGORY_LABELS: Record<string, string> = {
  GOVERNMENT_JOB: 'Government Job Selection',
  UPSC: 'UPSC',
  UPPSC: 'UPPSC',
  SSC_JE: 'SSC JE',
  PSU_SELECTION: 'PSU Selection',
  HIGHER_EDUCATION: 'Higher Education',
  ENTREPRENEURSHIP: 'Entrepreneurship',
  CAREER_PROGRESSION: 'Career Progression',
  AWARDS: 'Awards',
  RESEARCH: 'Research',
  OTHER: 'Other Achievements',
};

export default function SuccessStoriesPage() {
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [institution, setInstitution] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formAlumniName, setFormAlumniName] = useState('');
  const [formBatch, setFormBatch] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formInstId, setFormInstId] = useState('');
  const [formCategory, setFormCategory] = useState('GOVERNMENT_JOB');
  const [formDesc, setFormDesc] = useState('');
  const [formDocUrl, setFormDocUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    institutionApi
      .list()
      .then((res) => setInstitutions(res.data || []))
      .catch(() => {});
  }, []);

  const loadStories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await storiesApi.list({
        q: q.trim() || undefined,
        category: category || undefined,
        institution: institution || undefined,
        limit: 24,
      });
      setStories(res.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load success stories');
    } finally {
      setLoading(false);
    }
  }, [q, category, institution]);

  useEffect(() => {
    void loadStories();
  }, [loadStories]);

  const handleSubmitStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setSubmitMsg(null);
    try {
      await storiesApi.submit({
        title: formTitle,
        description: formDesc,
        category: formCategory,
        alumniName: formAlumniName,
        alumniBatch: formBatch || undefined,
        submitterEmail: formEmail || undefined,
        institutionId: formInstId || undefined,
        supportingDocumentUrl: formDocUrl || undefined,
      });
      setSubmitMsg({
        type: 'ok',
        text: 'Achievement submitted for administrative review. It will appear publicly once approved.',
      });
      setFormTitle('');
      setFormAlumniName('');
      setFormBatch('');
      setFormEmail('');
      setFormDesc('');
      setFormDocUrl('');
    } catch (err) {
      setSubmitMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EBE7E2]">
      <section className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 py-14 px-4 text-center text-white">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold mb-3">Alumni Achievements &amp; Success Stories</h1>
          <p className="text-base sm:text-lg text-white/90 mb-6">
            Celebrating government selections, PSU engineers, higher studies scholars, and entrepreneurs.
          </p>
          <button
            type="button"
            onClick={() => {
              setSubmitMsg(null);
              setShowModal(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-blue-700 font-semibold text-sm shadow-md hover:bg-blue-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Submit an Achievement</span>
          </button>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm mb-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search achievements or alumni..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
            />
          </div>

          <select
            aria-label="Filter by achievement category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
          >
            <option value="">All Categories</option>
            {Object.entries(STORY_CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by institution"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
          >
            <option value="">All Institutions</option>
            {institutions.map((inst) => (
              <option key={inst.slug} value={inst.slug}>
                {inst.shortName || inst.name}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-6 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-2" />
            <p className="text-sm">Loading success stories...</p>
          </div>
        ) : stories.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
            <Award className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-800 mb-1">No published success stories yet</h2>
            <p className="text-sm text-slate-500">
              Be the first to share an alumni milestone or adjust your filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stories.map((story) => {
              const instName =
                story.institutionId && typeof story.institutionId === 'object'
                  ? story.institutionId.shortName || story.institutionId.name
                  : '';
              return (
                <Link
                  key={story._id}
                  href={`/success-stories/${story.slug}`}
                  className="bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-lg transition-all p-6 flex flex-col justify-between no-underline group"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100">
                        {STORY_CATEGORY_LABELS[story.category] || story.category}
                      </span>
                      {story.isFeatured && (
                        <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-semibold border border-amber-200">
                          Featured
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors mb-2">
                      {story.title}
                    </h2>
                    <p className="text-sm text-slate-600 line-clamp-3 mb-4 leading-relaxed">
                      {story.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 flex flex-col gap-1">
                    <span className="font-semibold text-slate-800">
                      {story.alumniName}
                      {story.alumniBatch ? ` • Batch ${story.alumniBatch}` : ''}
                    </span>
                    <div className="flex items-center justify-between">
                      {instName && (
                        <span className="inline-flex items-center gap-1">
                          <School className="w-3.5 h-3.5" />
                          {instName}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(story.achievementDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Submit Story Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-xl border border-slate-200 my-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Submit Alumni Achievement</h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submitMsg && (
              <div
                className={`mb-4 px-3.5 py-2.5 rounded-xl text-xs font-medium ${
                  submitMsg.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}
              >
                {submitMsg.text}
              </div>
            )}

            <form onSubmit={handleSubmitStory} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Achievement Headline (e.g., Selected as Junior Engineer in UPPWD)"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Alumnus Full Name"
                  value={formAlumniName}
                  onChange={(e) => setFormAlumniName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                />
                <input
                  type="text"
                  placeholder="Graduation Batch (e.g., 2022)"
                  value={formBatch}
                  onChange={(e) => setFormBatch(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                >
                  {Object.entries(STORY_CATEGORY_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
                <select
                  value={formInstId}
                  onChange={(e) => setFormInstId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                >
                  <option value="">Select Institution (Optional)</option>
                  {institutions.map((inst) => (
                    <option key={inst._id} value={inst._id}>
                      {inst.shortName || inst.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="email"
                placeholder="Your Contact Email (kept private)"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
              />
              <input
                type="url"
                placeholder="Supporting Verification Document URL (optional, kept private)"
                value={formDocUrl}
                onChange={(e) => setFormDocUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
              />
              <textarea
                rows={4}
                required
                placeholder="Share your journey, preparation strategy, or achievement details..."
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit for Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
