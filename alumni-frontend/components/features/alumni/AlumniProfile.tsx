"use client";

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  Briefcase,
  Check,
  Github,
  Globe,
  GraduationCap,
  HeartHandshake,
  Linkedin,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Share2,
  School,
  User,
  X,
} from 'lucide-react';
import { ImageWithFallback } from '@/components/common/ImageWithFallback';
import AlumniCard from '@/components/common/AlumniCard';
import { alumniApi } from '@/lib/api';
import type { Alumni, Department, Institution } from '@/types';

export interface AlumniProfileData extends Alumni {
  related?: Alumni[];
}

function isPopulatedInstitution(val: Alumni['institutionId']): val is Institution {
  return Boolean(val && typeof val === 'object' && 'name' in val);
}

function isPopulatedDepartment(val: Alumni['departmentId']): val is Department {
  return Boolean(val && typeof val === 'object' && 'name' in val);
}

function safeHttpsOrHttp(url?: string): string {
  const trimmed = (url || '').trim();
  return /^https?:\/\/\S+$/i.test(trimmed) ? trimmed : '';
}

export default function AlumniProfile({ profile }: { profile: AlumniProfileData }) {
  const [copied, setCopied] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSending, setContactSending] = useState(false);
  const [contactStatus, setContactStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const name = profile.name || profile.fullName || 'Alumni';
  const photo = profile.profilePhoto || profile.photoUrl || profile.photo || '';
  const role = profile.currentDesignation || profile.role || profile.jobTitle || '';
  const company = profile.currentCompany || profile.company || profile.companyName || '';
  const location = profile.currentCity || profile.location || profile.currentLocation || '';
  const biography = profile.biography || profile.bio || '';
  const sector = profile.employmentSector || profile.employmentType || '';
  const institutionObj = isPopulatedInstitution(profile.institutionId)
    ? profile.institutionId
    : null;
  const departmentObj = isPopulatedDepartment(profile.departmentId)
    ? profile.departmentId
    : null;
  const departmentName = departmentObj?.name || profile.department || profile.branch || '';

  const safeLinkedin = safeHttpsOrHttp(
    profile.linkedInUrl || profile.linkedin || profile.linkedinProfile
  );
  const safeGithub = safeHttpsOrHttp(profile.githubUrl);
  const safePortfolio = safeHttpsOrHttp(profile.portfolioUrl);

  const handleCopyLink = async () => {
    try {
      if (typeof window !== 'undefined' && navigator?.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Ignore clipboard permission failure
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (contactSending) return;
    setContactSending(true);
    setContactStatus(null);
    try {
      await alumniApi.sendContactRequest(profile.publicId || profile._id, {
        senderName,
        senderEmail,
        subject: contactSubject,
        message: contactMessage,
      });
      setContactStatus({
        type: 'ok',
        text: 'Contact request sent securely without exposing private contact details.',
      });
      setSenderName('');
      setSenderEmail('');
      setContactSubject('');
      setContactMessage('');
    } catch (err) {
      setContactStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to send contact request.',
      });
    } finally {
      setContactSending(false);
    }
  };

  const experiences = profile.professionalExperience || [];
  const higherEd = profile.higherEducation || [];
  const skills = profile.skills || [];

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Back & Share Bar */}
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/search"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors no-underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Alumni Directory</span>
          </Link>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:text-blue-600 hover:border-blue-200 transition-colors cursor-pointer shadow-xs"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Profile Link Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Profile</span>
              </>
            )}
          </button>
        </div>

        {/* Main Profile Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden mb-10">
          <div className="h-32 sm:h-40 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600" />

          <div className="px-6 sm:px-10 pb-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 -mt-16 sm:-mt-20 mb-8">
              <div className="flex flex-col sm:flex-row sm:items-end gap-5">
                <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-full p-1.5 bg-white shadow-lg flex-shrink-0">
                  <div className="w-full h-full rounded-full overflow-hidden bg-slate-100 flex items-center justify-center">
                    {photo ? (
                      <ImageWithFallback
                        src={photo}
                        fallbackSrc={photo}
                        alt={name}
                        className="w-full h-full object-cover object-center"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white text-4xl font-bold">
                        {name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2 sm:pb-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    {profile.batch && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                        <GraduationCap className="w-3.5 h-3.5" />
                        Batch of {profile.batch}
                      </span>
                    )}
                    {departmentName && (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {departmentName}
                      </span>
                    )}
                    {profile.availableForMentorship && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <HeartHandshake className="w-3.5 h-3.5" />
                        Mentor
                      </span>
                    )}
                    {profile.availableForReferrals && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        <Award className="w-3.5 h-3.5" />
                        Referrals
                      </span>
                    )}
                    {profile.availableForGuestLecture && (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                        Guest Speaker
                      </span>
                    )}
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{name}</h1>

                  {(profile.displayHeadline || role || company) && (
                    <p className="text-base text-slate-600 font-medium mt-1">
                      {profile.displayHeadline || [role, company].filter(Boolean).join(' at ')}
                    </p>
                  )}

                  {location && (
                    <p className="text-sm text-slate-500 flex items-center gap-1.5 mt-1.5">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      <span>{location}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:pb-2">
                {safeLinkedin && (
                  <a
                    href={safeLinkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm no-underline"
                  >
                    <Linkedin className="w-4 h-4" />
                    <span>LinkedIn Profile</span>
                  </a>
                )}
                {safeGithub && (
                  <a
                    href={safeGithub}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition-colors no-underline"
                  >
                    <Github className="w-4 h-4" />
                    <span>GitHub</span>
                  </a>
                )}
                {safePortfolio && (
                  <a
                    href={safePortfolio}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold transition-colors no-underline"
                  >
                    <Globe className="w-4 h-4" />
                    <span>Portfolio</span>
                  </a>
                )}
                {profile.allowContactRequests && (
                  <button
                    type="button"
                    onClick={() => setShowContactModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Contact Request</span>
                  </button>
                )}
              </div>
            </div>

            {/* Academic & Professional Summary Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
              <div className="rounded-2xl bg-slate-50/80 border border-slate-200/70 p-6">
                <div className="flex items-center gap-2 text-slate-900 font-semibold mb-4">
                  <School className="w-5 h-5 text-blue-600" />
                  <h2 className="text-base font-bold">Academic Details</h2>
                </div>
                <dl className="space-y-3 text-sm">
                  {institutionObj && (
                    <div>
                      <dt className="text-slate-500 text-xs uppercase tracking-wider font-semibold">
                        Institution
                      </dt>
                      <dd className="text-slate-900 font-medium mt-0.5">
                        <Link
                          href={`/institution/${institutionObj.slug}`}
                          className="text-blue-600 hover:underline no-underline"
                        >
                          {institutionObj.name}
                        </Link>
                      </dd>
                    </div>
                  )}
                  {departmentName && (
                    <div>
                      <dt className="text-slate-500 text-xs uppercase tracking-wider font-semibold">
                        Department
                      </dt>
                      <dd className="text-slate-900 font-medium mt-0.5">
                        {institutionObj && departmentObj?.slug ? (
                          <Link
                            href={`/institution/${institutionObj.slug}/departments/${departmentObj.slug}`}
                            className="text-blue-600 hover:underline no-underline"
                          >
                            {departmentName}
                          </Link>
                        ) : (
                          departmentName
                        )}
                      </dd>
                    </div>
                  )}
                  {profile.batch && (
                    <div>
                      <dt className="text-slate-500 text-xs uppercase tracking-wider font-semibold">
                        Graduation Batch
                      </dt>
                      <dd className="text-slate-900 font-medium mt-0.5">{profile.batch}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="rounded-2xl bg-slate-50/80 border border-slate-200/70 p-6">
                <div className="flex items-center gap-2 text-slate-900 font-semibold mb-4">
                  <Briefcase className="w-5 h-5 text-indigo-600" />
                  <h2 className="text-base font-bold">Professional Details</h2>
                </div>
                {role || company || sector || location ? (
                  <dl className="space-y-3 text-sm">
                    {role && (
                      <div>
                        <dt className="text-slate-500 text-xs uppercase tracking-wider font-semibold">
                          Designation
                        </dt>
                        <dd className="text-slate-900 font-medium mt-0.5">{role}</dd>
                      </div>
                    )}
                    {company && (
                      <div>
                        <dt className="text-slate-500 text-xs uppercase tracking-wider font-semibold">
                          Organization / Company
                        </dt>
                        <dd className="text-slate-900 font-medium mt-0.5 flex items-center gap-1.5">
                          <Building2 className="w-4 h-4 text-slate-400" />
                          <span>{company}</span>
                        </dd>
                      </div>
                    )}
                    {sector && (
                      <div>
                        <dt className="text-slate-500 text-xs uppercase tracking-wider font-semibold">
                          Sector
                        </dt>
                        <dd className="text-slate-900 font-medium mt-0.5">
                          {sector.replace(/_/g, ' ')}
                        </dd>
                      </div>
                    )}
                    {location && (
                      <div>
                        <dt className="text-slate-500 text-xs uppercase tracking-wider font-semibold">
                          Location
                        </dt>
                        <dd className="text-slate-900 font-medium mt-0.5">{location}</dd>
                      </div>
                    )}
                  </dl>
                ) : (
                  <p className="text-sm text-slate-500">
                    Professional details have not been shared publicly.
                  </p>
                )}
              </div>
            </div>

            {/* Experience & Higher Education */}
            {(experiences.length > 0 || higherEd.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                {experiences.length > 0 && (
                  <div className="rounded-2xl bg-slate-50/80 border border-slate-200/70 p-6">
                    <div className="flex items-center gap-2 text-slate-900 font-semibold mb-4">
                      <Briefcase className="w-5 h-5 text-blue-600" />
                      <h2 className="text-base font-bold">Career Experience</h2>
                    </div>
                    <ul className="space-y-4">
                      {experiences.map((exp, i) => (
                        <li key={exp._id || i} className="border-l-2 border-blue-200 pl-3.5">
                          <p className="text-sm font-semibold text-slate-900">{exp.title}</p>
                          <p className="text-xs font-medium text-blue-700">{exp.company}</p>
                          {(exp.startYear || exp.endYear || exp.isCurrent) && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {exp.startYear || ''} – {exp.isCurrent ? 'Present' : exp.endYear || ''}
                            </p>
                          )}
                          {exp.description && (
                            <p className="text-xs text-slate-600 mt-1">{exp.description}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {higherEd.length > 0 && (
                  <div className="rounded-2xl bg-slate-50/80 border border-slate-200/70 p-6">
                    <div className="flex items-center gap-2 text-slate-900 font-semibold mb-4">
                      <BookOpen className="w-5 h-5 text-purple-600" />
                      <h2 className="text-base font-bold">Higher Education</h2>
                    </div>
                    <ul className="space-y-4">
                      {higherEd.map((ed, i) => (
                        <li key={ed._id || i} className="border-l-2 border-purple-200 pl-3.5">
                          <p className="text-sm font-semibold text-slate-900">
                            {ed.degree}
                            {ed.specialization ? ` (${ed.specialization})` : ''}
                          </p>
                          <p className="text-xs font-medium text-purple-700">{ed.university}</p>
                          {(ed.startYear || ed.completionYear) && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {ed.startYear || ''} {ed.completionYear ? `– ${ed.completionYear}` : ''}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Biography & Skills */}
            {(biography || skills.length > 0) && (
              <div className="mt-6 rounded-2xl bg-slate-50/80 border border-slate-200/70 p-6">
                <div className="flex items-center gap-2 text-slate-900 font-semibold mb-2">
                  <User className="w-5 h-5 text-blue-600" />
                  <h2 className="text-base font-bold">About &amp; Skills</h2>
                </div>
                {biography && (
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {biography}
                  </p>
                )}
                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    {skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Privacy-Controlled Contact Information */}
            {(profile.email || profile.phone) && (
              <div className="mt-6 rounded-2xl bg-slate-50/80 border border-slate-200/70 p-6">
                <h2 className="text-base font-bold text-slate-900 mb-3">Contact</h2>
                <div className="flex flex-wrap gap-6 text-sm text-slate-700">
                  {profile.email && (
                    <a
                      href={`mailto:${profile.email}`}
                      className="inline-flex items-center gap-2 text-blue-600 hover:underline no-underline"
                    >
                      <Mail className="w-4 h-4" />
                      <span>{profile.email}</span>
                    </a>
                  )}
                  {profile.phone && (
                    <a
                      href={`tel:${profile.phone}`}
                      className="inline-flex items-center gap-2 text-blue-600 hover:underline no-underline"
                    >
                      <Phone className="w-4 h-4" />
                      <span>{profile.phone}</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Related Alumni Section */}
        {profile.related && profile.related.length > 0 && (
          <section aria-labelledby="related-alumni-heading">
            <div className="flex items-center justify-between mb-6">
              <h2 id="related-alumni-heading" className="text-xl font-bold text-slate-900">
                Related Alumni
              </h2>
              <Link
                href={
                  departmentObj?.slug
                    ? `/search?department=${encodeURIComponent(departmentObj.slug)}`
                    : '/search'
                }
                className="text-sm font-semibold text-blue-600 hover:text-blue-700 no-underline"
              >
                View more in directory →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {profile.related.slice(0, 3).map((peer, idx) => (
                <AlumniCard
                  key={peer.publicId || peer._id}
                  alumni={peer}
                  index={idx}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Privacy-Preserving Contact Request Modal */}
      {showContactModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Send Contact Request to {name}
              </h2>
              <button
                type="button"
                aria-label="Close contact request modal"
                onClick={() => setShowContactModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 mb-4">
              Your message is delivered securely through the platform without revealing private phone
              numbers or email addresses.
            </p>
            {contactStatus && (
              <div
                className={`mb-4 px-3.5 py-2.5 rounded-xl text-xs font-medium ${
                  contactStatus.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}
              >
                {contactStatus.text}
              </div>
            )}
            <form onSubmit={handleContactSubmit} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Your Full Name"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
              />
              <input
                type="email"
                required
                placeholder="Your Email Address"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
              />
              <input
                type="text"
                required
                placeholder="Subject"
                value={contactSubject}
                onChange={(e) => setContactSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
              />
              <textarea
                rows={4}
                required
                placeholder="Introduce yourself and share why you are connecting..."
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowContactModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={contactSending}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  {contactSending ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
