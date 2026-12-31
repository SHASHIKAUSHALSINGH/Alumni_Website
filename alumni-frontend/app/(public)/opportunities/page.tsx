"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  ExternalLink,
  Flag,
  Loader2,
  MapPin,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { institutionApi, opportunitiesApi } from '@/lib/api';
import type { Institution, JobOpportunity } from '@/types';

const TYPE_LABELS: Record<string, string> = {
  FULL_TIME: 'Full-Time Job',
  INTERNSHIP: 'Internship',
  APPRENTICESHIP: 'Apprenticeship',
  REFERRAL: 'Alumni Referral',
  WALK_IN: 'Walk-in Interview',
  GOVERNMENT: 'Government Opportunity',
  PSU: 'PSU Opportunity',
};

const SAVED_KEY = 'alumni_saved_opportunities';

export default function OpportunitiesPage() {
  const [items, setItems] = useState<JobOpportunity[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(SAVED_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [q, setQ] = useState('');
  const [opportunityType, setOpportunityType] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [institution, setInstitution] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Post Opportunity modal state
  const [showPostModal, setShowPostModal] = useState(false);
  const [postForm, setPostForm] = useState({
    title: '',
    company: '',
    opportunityType: 'FULL_TIME',
    workMode: 'ONSITE' as 'ONSITE' | 'REMOTE' | 'HYBRID',
    location: '',
    salaryRange: '',
    applicationDeadline: '',
    applicationUrl: '',
    postedByName: '',
    postedByEmail: '',
    institutionId: '',
    description: '',
  });
  const [posting, setPosting] = useState(false);
  const [postMsg, setPostMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Report modal state
  const [reportSlug, setReportSlug] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  useEffect(() => {
    institutionApi.list().then((r) => setInstitutions(r.data || [])).catch(() => {});
  }, []);

  const loadOpportunities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await opportunitiesApi.list({
        q: q.trim() || undefined,
        opportunityType: opportunityType || undefined,
        workMode: workMode || undefined,
        institution: institution || undefined,
        limit: 30,
      });
      setItems(res.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load opportunities');
    } finally {
      setLoading(false);
    }
  }, [q, opportunityType, workMode, institution]);

  useEffect(() => {
    void loadOpportunities();
  }, [loadOpportunities]);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (posting) return;
    setPosting(true);
    setPostMsg(null);
    try {
      await opportunitiesApi.submit({
        ...postForm,
        institutionId: postForm.institutionId || undefined,
        postedByEmail: postForm.postedByEmail || undefined,
      });
      setPostMsg({
        type: 'ok',
        text: 'Opportunity submitted for admin moderation. It will appear once approved.',
      });
      setPostForm({
        title: '',
        company: '',
        opportunityType: 'FULL_TIME',
        workMode: 'ONSITE',
        location: '',
        salaryRange: '',
        applicationDeadline: '',
        applicationUrl: '',
        postedByName: '',
        postedByEmail: '',
        institutionId: '',
        description: '',
      });
    } catch (err) {
      setPostMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to submit opportunity.',
      });
    } finally {
      setPosting(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportSlug) return;
    try {
      await opportunitiesApi.report(reportSlug, { reason: reportReason });
      setReportFeedback('Listing reported for moderation review.');
      setReportReason('');
    } catch (err) {
      setReportFeedback(err instanceof Error ? err.message : 'Failed to report listing');
    }
  };

  const visibleItems = showSavedOnly ? items.filter((i) => savedIds.includes(i._id)) : items;

  return (
    <div className="min-h-screen bg-[#EBE7E2]">
      <section className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 py-14 px-4 text-center text-white">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold mb-3">Jobs, Internships &amp; Referrals</h1>
          <p className="text-base sm:text-lg text-white/90 mb-6">
            Active career opportunities, PSU notifications, and alumni referrals verified for our polytechnic community.
          </p>
          <button
            type="button"
            onClick={() => {
              setPostMsg(null);
              setShowPostModal(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-blue-700 font-semibold text-sm shadow-md hover:bg-blue-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Post an Opportunity</span>
          </button>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm mb-8 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search title, company, or location..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
              />
            </div>
            <select
              aria-label="Filter by opportunity type"
              value={opportunityType}
              onChange={(e) => setOpportunityType(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
            >
              <option value="">All Opportunity Types</option>
              {Object.entries(TYPE_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by work mode"
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
            >
              <option value="">All Work Modes</option>
              <option value="ONSITE">On-site</option>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
            </select>
            <select
              aria-label="Filter by institution"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
            >
              <option value="">All Institutions</option>
              {institutions.map((inst) => (
                <option key={inst.slug} value={inst.slug}>
                  {inst.shortName || inst.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
            <span>Showing {visibleItems.length} active opportunities</span>
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={showSavedOnly}
                onChange={(e) => setShowSavedOnly(e.target.checked)}
              />
              <span>Saved only ({savedIds.length})</span>
            </label>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-6 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-2" />
            <p className="text-sm">Loading opportunities...</p>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
            <Briefcase className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-800 mb-1">No active opportunities found</h2>
            <p className="text-sm text-slate-500">
              Expired opportunities are automatically removed from active listings.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleItems.map((job) => {
              const isSaved = savedIds.includes(job._id);
              return (
                <div
                  key={job._id}
                  className="bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex flex-wrap gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100">
                          {TYPE_LABELS[job.opportunityType] || job.opportunityType}
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                          {job.workMode}
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label={isSaved ? 'Unsave opportunity' : 'Save opportunity'}
                        onClick={() => toggleSave(job._id)}
                        className={`p-2 rounded-xl border cursor-pointer ${
                          isSaved
                            ? 'bg-blue-50 border-blue-200 text-blue-600'
                            : 'bg-white border-slate-200 text-slate-400 hover:text-blue-600'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>

                    <Link
                      href={`/opportunities/${job.slug}`}
                      className="text-xl font-bold text-slate-900 hover:text-blue-600 no-underline block mb-1"
                    >
                      {job.title}
                    </Link>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mb-3">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        {job.company}
                      </span>
                      {job.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {job.location}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        Apply by {new Date(job.applicationDeadline).toLocaleDateString()}
                      </span>
                    </div>

                    <p className="text-sm text-slate-600 line-clamp-3 mb-4">{job.description}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/opportunities/${job.slug}`}
                        className="text-xs font-semibold text-blue-600 hover:underline no-underline"
                      >
                        View Details
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setReportSlug(job.slug);
                          setReportFeedback(null);
                        }}
                        className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-red-600 cursor-pointer bg-transparent border-none p-0"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>Report</span>
                      </button>
                    </div>

                    <a
                      href={job.applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold no-underline"
                    >
                      <span>Apply Now</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Post Opportunity Modal */}
      {showPostModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-xl border border-slate-200 my-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Post Career Opportunity</h2>
              <button
                type="button"
                onClick={() => setShowPostModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {postMsg && (
              <div
                className={`mb-4 px-3.5 py-2.5 rounded-xl text-xs font-medium ${
                  postMsg.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}
              >
                {postMsg.text}
              </div>
            )}
            <form onSubmit={handlePostSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Role Title"
                  value={postForm.title}
                  onChange={(e) => setPostForm((p) => ({ ...p, title: e.target.value }))}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Company / Organization"
                  value={postForm.company}
                  onChange={(e) => setPostForm((p) => ({ ...p, company: e.target.value }))}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={postForm.opportunityType}
                  onChange={(e) => setPostForm((p) => ({ ...p, opportunityType: e.target.value }))}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                >
                  {Object.entries(TYPE_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </select>
                <select
                  value={postForm.workMode}
                  onChange={(e) =>
                    setPostForm((p) => ({
                      ...p,
                      workMode: e.target.value as 'ONSITE' | 'REMOTE' | 'HYBRID',
                    }))
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                >
                  <option value="ONSITE">On-site</option>
                  <option value="REMOTE">Remote</option>
                  <option value="HYBRID">Hybrid</option>
                </select>
                <input
                  type="date"
                  required
                  value={postForm.applicationDeadline}
                  onChange={(e) =>
                    setPostForm((p) => ({ ...p, applicationDeadline: e.target.value }))
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Location (e.g., Noida / Remote)"
                  value={postForm.location}
                  onChange={(e) => setPostForm((p) => ({ ...p, location: e.target.value }))}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                />
                <input
                  type="url"
                  required
                  placeholder="Application URL (https://...)"
                  value={postForm.applicationUrl}
                  onChange={(e) => setPostForm((p) => ({ ...p, applicationUrl: e.target.value }))}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Posted By (Your Full Name)"
                  value={postForm.postedByName}
                  onChange={(e) => setPostForm((p) => ({ ...p, postedByName: e.target.value }))}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                />
                <input
                  type="email"
                  placeholder="Your Email (optional, private)"
                  value={postForm.postedByEmail}
                  onChange={(e) => setPostForm((p) => ({ ...p, postedByEmail: e.target.value }))}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                />
              </div>
              <textarea
                rows={4}
                required
                placeholder="Role responsibilities, eligibility, and application notes..."
                value={postForm.description}
                onChange={(e) => setPostForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPostModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={posting}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  {posting ? 'Submitting...' : 'Submit Opportunity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Listing Modal */}
      {reportSlug && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900">Report Opportunity</h2>
              <button
                type="button"
                onClick={() => setReportSlug(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {reportFeedback && (
              <p className="text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-xl px-3 py-2 mb-3">
                {reportFeedback}
              </p>
            )}
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <textarea
                rows={3}
                required
                placeholder="Explain why this listing is expired, inaccurate, or inappropriate..."
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportSlug(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
