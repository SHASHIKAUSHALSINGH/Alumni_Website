"use client";

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  Briefcase,
  CheckCircle2,
  Github,
  Globe,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Share2,
  X,
} from 'lucide-react';
import { ImageWithFallback } from '@/components/common/ImageWithFallback';
import AlumniCard from '@/components/common/AlumniCard';
import AntigravityHeroField from '@/components/features/alumni/AntigravityHeroField';
import ShareProfileModal from '@/components/features/alumni/ShareProfileModal';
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

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'A';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

export default function AlumniProfile({ profile }: { profile: AlumniProfileData }) {
  const [showShareModal, setShowShareModal] = useState(false);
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
  const sectorLabel = sector ? sector.replace(/_/g, ' ').toUpperCase() : '';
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

  const profilePath = `/alumni/${encodeURIComponent(String(profile.publicId || profile._id))}`;
  const shareUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? `${window.location.origin}${profilePath}`
      : profilePath;
  const shareSubtitle =
    profile.displayHeadline || [role, company].filter(Boolean).join(' at ');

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
    <div className="min-h-screen bg-[#EBE7E2] py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Back Link */}
        <div className="flex items-center justify-between mb-5">
          <Link
            href="/search"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors no-underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Alumni Directory</span>
          </Link>
        </div>

        {/* Main Profile Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden mb-10">
          {/* Interactive 3D Dot Field Header Banner */}
          <div className="relative h-36 sm:h-44 bg-white border-b border-slate-100 overflow-hidden">
            <AntigravityHeroField />

            <div className="relative z-10 flex items-center justify-between px-5 sm:px-7 pt-4 sm:pt-5 pointer-events-none">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 backdrop-blur-xs border border-slate-200/80 text-xs font-medium text-slate-700 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Verified Alumni Profile
              </span>

              <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-white/90 backdrop-blur-xs border border-slate-200/80 text-xs font-medium text-slate-500 shadow-2xs">
                Move cursor for 3D dot field
              </span>
            </div>
          </div>

          <div className="px-6 sm:px-8 pb-8">
            {/* Avatar + Identity + Share Action */}
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
              <div className="flex flex-col sm:flex-row sm:items-start gap-5">
                {/* Overlapping Gradient-Ring Avatar */}
                <div className="-mt-14 sm:-mt-16 relative z-10 w-28 h-28 sm:w-32 sm:h-32 rounded-full p-[3px] bg-gradient-to-tr from-blue-500 via-indigo-500 to-purple-600 shadow-md flex-shrink-0">
                  <div className="w-full h-full rounded-full p-0.5 bg-white">
                    <div className="w-full h-full rounded-full overflow-hidden bg-slate-100 flex items-center justify-center">
                      {photo ? (
                        <ImageWithFallback
                          src={photo}
                          fallbackSrc={photo}
                          alt={name}
                          className="w-full h-full object-cover object-center"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white text-3xl sm:text-4xl font-bold tracking-tight">
                          {getInitials(name)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Badges, Name, Role / Company / Location */}
                <div className="pt-1 sm:pt-4">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    {profile.batch && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-50 text-slate-700 border border-slate-200/80 tabular-nums">
                        <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                        Batch of {profile.batch}
                      </span>
                    )}
                    {departmentName && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                        {departmentName}
                      </span>
                    )}
                    {profile.availableForMentorship && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Mentor
                      </span>
                    )}
                    {profile.availableForReferrals && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/80">
                        <Award className="w-3.5 h-3.5" />
                        Referrals
                      </span>
                    )}
                    {profile.availableForGuestLecture && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200/80">
                        Guest Speaker
                      </span>
                    )}
                  </div>

                  <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-950 leading-tight">
                    {name}
                  </h1>

                  {(profile.displayHeadline || role || company || location) && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm sm:text-[15px] text-slate-600 mt-1.5">
                      {profile.displayHeadline ? (
                        <span className="font-medium text-slate-800">
                          {profile.displayHeadline}
                        </span>
                      ) : role || company ? (
                        <span className="font-medium text-slate-800">
                          {role}
                          {role && company && (
                            <span className="font-normal text-slate-500"> at </span>
                          )}
                          {company && (
                            <span className="font-semibold text-blue-600">{company}</span>
                          )}
                        </span>
                      ) : null}

                      {(profile.displayHeadline || role || company) && location && (
                        <span className="text-slate-300" aria-hidden="true">
                          •
                        </span>
                      )}

                      {location && (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>{location}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 md:pt-4 md:justify-end flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setShowShareModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold transition-colors shadow-xs cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share Details</span>
                </button>

                {safeLinkedin && (
                  <a
                    href={safeLinkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/70 text-xs sm:text-sm font-semibold transition-colors no-underline"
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
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold transition-colors no-underline"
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
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Contact Request</span>
                  </button>
                )}
              </div>
            </div>

            {/* Biography */}
            {biography && (
              <p className="mt-6 text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-3xl whitespace-pre-line">
                {biography}
              </p>
            )}

            {/* Professional Details & Academic Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-6">
              {/* Professional Details Card */}
              <div className="md:col-span-7 rounded-2xl bg-white border border-slate-200/80 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-600">
                        <Briefcase className="w-4 h-4" />
                      </span>
                      <h2 className="text-[15px] font-bold text-slate-900">
                        Professional Details
                      </h2>
                    </div>

                    {sectorLabel && (
                      <span className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50/70 text-[11px] font-mono font-medium uppercase tracking-wider text-slate-500">
                        {sectorLabel}
                      </span>
                    )}
                  </div>

                  {role || company || sector || location ? (
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 text-sm">
                      {role && (
                        <div>
                          <dt className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                            Designation
                          </dt>
                          <dd className="text-slate-900 font-semibold mt-1">{role}</dd>
                        </div>
                      )}
                      {company && (
                        <div>
                          <dt className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                            Organization / Company
                          </dt>
                          <dd className="text-slate-900 font-semibold mt-1 flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span>{company}</span>
                          </dd>
                        </div>
                      )}
                      {sectorLabel && (
                        <div>
                          <dt className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                            Sector
                          </dt>
                          <dd className="text-slate-900 font-semibold mt-1">
                            {sectorLabel}
                          </dd>
                        </div>
                      )}
                      {location && (
                        <div>
                          <dt className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                            Location
                          </dt>
                          <dd className="text-slate-900 font-semibold mt-1 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span>{location}</span>
                          </dd>
                        </div>
                      )}
                    </dl>
                  ) : (
                    <p className="text-sm text-slate-500">
                      Professional details have not been shared publicly.
                    </p>
                  )}
                </div>

                {skills.length > 0 && (
                  <div className="pt-5 mt-6 border-t border-slate-100">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                      Focus Areas
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {skills.map((skill) => (
                        <span
                          key={skill}
                          className="px-3 py-1 rounded-lg bg-white border border-slate-200/90 text-xs font-medium text-slate-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Academic Details Card */}
              <div className="md:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-slate-100">
                    <span className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-600">
                      <GraduationCap className="w-4 h-4" />
                    </span>
                    <h2 className="text-[15px] font-bold text-slate-900">
                      Academic Details
                    </h2>
                  </div>

                  <dl className="space-y-4 text-sm">
                    {departmentName && (
                      <div>
                        <dt className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                          Department
                        </dt>
                        <dd className="text-slate-900 font-semibold mt-1">
                          {institutionObj && departmentObj?.slug ? (
                            <Link
                              href={`/institution/${institutionObj.slug}/departments/${departmentObj.slug}`}
                              className="text-slate-900 hover:text-blue-600 transition-colors no-underline"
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
                        <dt className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                          Graduation Batch
                        </dt>
                        <dd className="text-slate-900 font-semibold mt-1 tabular-nums">
                          {profile.batch}
                        </dd>
                      </div>
                    )}
                    {institutionObj && (
                      <div>
                        <dt className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                          Institution
                        </dt>
                        <dd className="text-slate-900 font-semibold mt-1">
                          <Link
                            href={`/institution/${institutionObj.slug}`}
                            className="text-slate-900 hover:text-blue-600 transition-colors no-underline"
                          >
                            {institutionObj.name}
                          </Link>
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div className="pt-4 mt-6 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">Portal Verification</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Verified Graduate
                  </span>
                </div>
              </div>
            </div>

            {/* Experience & Higher Education */}
            {(experiences.length > 0 || higherEd.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
                {experiences.length > 0 && (
                  <div className="rounded-2xl bg-white border border-slate-200/80 p-6">
                    <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-slate-100">
                      <span className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-600">
                        <Briefcase className="w-4 h-4" />
                      </span>
                      <h2 className="text-[15px] font-bold text-slate-900">
                        Career Experience
                      </h2>
                    </div>
                    <ul className="space-y-4">
                      {experiences.map((exp, i) => (
                        <li key={exp._id || i} className="border-l-2 border-blue-200 pl-3.5">
                          <p className="text-sm font-semibold text-slate-900">{exp.title}</p>
                          <p className="text-xs font-medium text-blue-700">{exp.company}</p>
                          {(exp.startYear || exp.endYear || exp.isCurrent) && (
                            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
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
                  <div className="rounded-2xl bg-white border border-slate-200/80 p-6">
                    <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-slate-100">
                      <span className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-600">
                        <BookOpen className="w-4 h-4" />
                      </span>
                      <h2 className="text-[15px] font-bold text-slate-900">
                        Higher Education
                      </h2>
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
                            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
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

            {/* Privacy-Controlled Contact Information */}
            {(profile.email || profile.phone) && (
              <div className="mt-5 rounded-2xl bg-white border border-slate-200/80 p-6">
                <h2 className="text-[15px] font-bold text-slate-900 mb-3">Contact</h2>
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

      {/* Share Alumni Details Modal */}
      <ShareProfileModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        name={name}
        subtitle={shareSubtitle}
        profileUrl={shareUrl}
      />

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
