"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { HeartHandshake, Loader2, Search, X } from 'lucide-react';
import { institutionApi, mentorshipApi } from '@/lib/api';
import type { Institution, MentorProfile } from '@/types';

const TOPIC_LABELS: Record<string, string> = {
  CAREER_GUIDANCE: 'Career Guidance',
  GOVERNMENT_EXAMS: 'Government Exam Preparation',
  HIGHER_EDUCATION: 'Higher Education',
  INTERVIEW_PREPARATION: 'Interview Preparation',
  RESUME_REVIEW: 'Resume Review',
  TECHNICAL_SKILLS: 'Technical Skills',
  ENTREPRENEURSHIP: 'Entrepreneurship',
  JOB_REFERRALS: 'Job Referrals',
};

export default function MentorshipPage() {
  const [mentors, setMentors] = useState<MentorProfile[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [q, setQ] = useState('');
  const [topic, setTopic] = useState('');
  const [institution, setInstitution] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedMentor, setSelectedMentor] = useState<MentorProfile | null>(null);
  const [reqForm, setReqForm] = useState({
    requesterName: '',
    requesterEmail: '',
    requesterType: 'STUDENT' as 'STUDENT' | 'ALUMNI',
    requesterBatch: '',
    requesterDepartment: '',
    topic: 'CAREER_GUIDANCE',
    message: '',
  });
  const [sending, setSending] = useState(false);
  const [reqMsg, setReqMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    institutionApi.list().then((r) => setInstitutions(r.data || [])).catch(() => {});
  }, []);

  const loadMentors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await mentorshipApi.listMentors({
        q: q.trim() || undefined,
        topic: topic || undefined,
        institution: institution || undefined,
        limit: 24,
      });
      setMentors(res.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load mentors');
    } finally {
      setLoading(false);
    }
  }, [q, topic, institution]);

  useEffect(() => {
    void loadMentors();
  }, [loadMentors]);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentor || sending) return;
    setSending(true);
    setReqMsg(null);
    try {
      await mentorshipApi.submitRequest({
        mentorAlumniId: selectedMentor._id,
        ...reqForm,
      });
      setReqMsg({
        type: 'ok',
        text: 'Mentorship request submitted! The mentor will be notified without exposing private contact info.',
      });
      setReqForm({
        requesterName: '',
        requesterEmail: '',
        requesterType: 'STUDENT',
        requesterBatch: '',
        requesterDepartment: '',
        topic: 'CAREER_GUIDANCE',
        message: '',
      });
    } catch (err) {
      setReqMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to submit mentorship request.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EBE7E2]">
      <section className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 py-14 px-4 text-center text-white">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold mb-3">Alumni Mentorship &amp; Guidance</h1>
          <p className="text-base sm:text-lg text-white/90">
            Connect with experienced polytechnic graduates for government exam strategy, career guidance, and referrals.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm mb-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search mentor name, company, or role..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
            />
          </div>
          <select
            aria-label="Filter by mentorship topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
          >
            <option value="">All Mentorship Topics</option>
            {Object.entries(TOPIC_LABELS).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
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

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-6 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-2" />
            <p className="text-sm">Loading mentors...</p>
          </div>
        ) : mentors.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
            <HeartHandshake className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-800 mb-1">No available mentors matched</h2>
            <p className="text-sm text-slate-500">
              Alumni can opt into mentorship during registration or profile updates.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mentors.map((mentor) => (
              <div
                key={mentor._id}
                className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
                      Batch {mentor.batch}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        mentor.hasAvailableCapacity !== false
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {mentor.hasAvailableCapacity !== false ? 'Accepting Requests' : 'At Capacity'}
                    </span>
                  </div>

                  <Link
                    href={`/alumni/${mentor.publicId || mentor._id}`}
                    className="text-lg font-bold text-slate-900 hover:text-blue-600 no-underline block"
                  >
                    {mentor.name}
                  </Link>
                  <p className="text-xs text-slate-600 font-medium mt-0.5">{mentor.department}</p>
                  {(mentor.role || mentor.company) && (
                    <p className="text-sm text-blue-700 font-medium mt-1">
                      {[mentor.role, mentor.company].filter(Boolean).join(' • ')}
                    </p>
                  )}

                  {mentor.mentorshipTopics && mentor.mentorshipTopics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {mentor.mentorshipTopics.map((tp) => (
                        <span
                          key={tp}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
                        >
                          {TOPIC_LABELS[tp] || tp}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Link
                    href={`/alumni/${mentor.publicId || mentor._id}`}
                    className="text-xs font-semibold text-slate-600 hover:text-blue-600 no-underline"
                  >
                    View Profile
                  </Link>
                  <button
                    type="button"
                    disabled={mentor.hasAvailableCapacity === false}
                    onClick={() => {
                      setSelectedMentor(mentor);
                      setReqMsg(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer"
                  >
                    Request Mentorship
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedMentor && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Request Mentorship from {selectedMentor.name}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedMentor(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {reqMsg && (
              <div
                className={`mb-4 px-3.5 py-2.5 rounded-xl text-xs font-medium ${
                  reqMsg.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}
              >
                {reqMsg.text}
              </div>
            )}
            <form onSubmit={handleSubmitRequest} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Your Full Name"
                  value={reqForm.requesterName}
                  onChange={(e) => setReqForm((p) => ({ ...p, requesterName: e.target.value }))}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                />
                <input
                  type="email"
                  required
                  placeholder="Your Email"
                  value={reqForm.requesterEmail}
                  onChange={(e) => setReqForm((p) => ({ ...p, requesterEmail: e.target.value }))}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={reqForm.topic}
                  onChange={(e) => setReqForm((p) => ({ ...p, topic: e.target.value }))}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                >
                  {Object.entries(TOPIC_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </select>
                <select
                  value={reqForm.requesterType}
                  onChange={(e) =>
                    setReqForm((p) => ({ ...p, requesterType: e.target.value as 'STUDENT' | 'ALUMNI' }))
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                >
                  <option value="STUDENT">Current Student</option>
                  <option value="ALUMNI">Alumni</option>
                </select>
              </div>
              <textarea
                rows={4}
                required
                placeholder="Describe your goals or questions..."
                value={reqForm.message}
                onChange={(e) => setReqForm((p) => ({ ...p, message: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedMentor(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                >
                  {sending ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
