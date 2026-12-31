"use client";

import { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  School,
  Send,
} from 'lucide-react';
import { contactApi, institutionApi } from '@/lib/api';
import type { ContactEnquiryPayload, Institution } from '@/types';

const ENQUIRY_CATEGORIES: Array<{
  value: ContactEnquiryPayload['category'];
  label: string;
}> = [
  { value: 'GENERAL', label: 'General Enquiry' },
  { value: 'ALUMNI_REGISTRATION', label: 'Alumni Registration & Verification' },
  { value: 'PROFILE_CORRECTION', label: 'Profile Update / Correction' },
  { value: 'EVENTS', label: 'Alumni Meet & Campus Events' },
  { value: 'OTHER', label: 'Other Administrative Query' },
];

export default function ContactPage() {
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string>('');
  const [isLoadingInstitutions, setIsLoadingInstitutions] = useState(true);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<ContactEnquiryPayload['category']>('GENERAL');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    institutionApi
      .list(controller.signal)
      .then((res) => {
        const list = res.data || [];
        setInstitutions(list);
        if (list.length > 0) {
          setSelectedInstitutionId(list[0]._id);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setError('Unable to load official institution contact details.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingInstitutions(false);
        }
      });

    return () => controller.abort();
  }, []);

  const activeInstitution =
    institutions.find((inst) => inst._id === selectedInstitutionId) || institutions[0] || null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError(null);
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setError('Please complete all required fields before submitting.');
      return;
    }

    setIsSubmitting(true);
    try {
      await contactApi.submit({
        institutionId: selectedInstitutionId || undefined,
        name: name.trim(),
        email: email.trim(),
        countryCode,
        phone: phone.trim() || undefined,
        category,
        subject: subject.trim(),
        message: message.trim(),
        website: honeypot || undefined,
      });
      setIsSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit enquiry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setName('');
    setEmail('');
    setPhone('');
    setSubject('');
    setMessage('');
    setIsSubmitted(false);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#EBE7E2]">
      {/* Header Banner */}
      <section className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 py-14 px-4 text-center text-white">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold mb-3">Contact Us</h1>
          <p className="text-base sm:text-lg text-white/90">
            Reach out to the Alumni Cell and Institutional Administration for verification,
            directory assistance, or campus events.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Institution Selector Pills */}
        {institutions.length > 0 && (
          <div className="mb-8 flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">
              Select Campus:
            </span>
            {institutions.map((inst) => {
              const active = inst._id === (activeInstitution?._id || '');
              return (
                <button
                  key={inst._id}
                  type="button"
                  onClick={() => setSelectedInstitutionId(inst._id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer border ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <School className="w-4 h-4" />
                  <span>{inst.shortName || inst.name}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Official Institution Contact Card */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-2.5 text-blue-600 mb-3">
              <Building2 className="w-5 h-5" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Official Campus Coordinates
              </span>
            </div>

            {isLoadingInstitutions ? (
              <div className="py-10 flex items-center justify-center text-slate-500 gap-2 text-sm">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                <span>Loading institution details...</span>
              </div>
            ) : activeInstitution ? (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{activeInstitution.name}</h2>
                  {activeInstitution.institutionCode && (
                    <p className="text-xs text-slate-500 font-medium mt-1">
                      {activeInstitution.institutionCode} • Established{' '}
                      {activeInstitution.establishedYear}
                    </p>
                  )}
                </div>

                <div className="space-y-4 pt-4 border-t border-slate-100 text-sm">
                  {activeInstitution.address && (
                    <div className="flex items-start gap-3">
                      <MapPin className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Campus Address
                        </span>
                        <span className="text-slate-700 font-medium">
                          {activeInstitution.address}
                        </span>
                      </div>
                    </div>
                  )}

                  {activeInstitution.contactEmail && (
                    <div className="flex items-start gap-3">
                      <Mail className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Official Email
                        </span>
                        <a
                          href={`mailto:${activeInstitution.contactEmail}`}
                          className="text-blue-600 hover:underline font-medium no-underline"
                        >
                          {activeInstitution.contactEmail}
                        </a>
                      </div>
                    </div>
                  )}

                  {activeInstitution.contactPhone && (
                    <div className="flex items-start gap-3">
                      <Phone className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Telephone
                        </span>
                        <a
                          href={`tel:${activeInstitution.contactPhone}`}
                          className="text-slate-800 hover:text-blue-600 font-medium no-underline"
                        >
                          {activeInstitution.contactPhone}
                        </a>
                      </div>
                    </div>
                  )}

                  {activeInstitution.officeHours && (
                    <div className="flex items-start gap-3">
                      <Clock className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Office Hours
                        </span>
                        <span className="text-slate-700 font-medium">
                          {activeInstitution.officeHours}
                        </span>
                      </div>
                    </div>
                  )}

                  {activeInstitution.website && (
                    <div className="flex items-start gap-3">
                      <Globe className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Official Website
                        </span>
                        <a
                          href={activeInstitution.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium no-underline"
                        >
                          <span>{activeInstitution.website.replace(/^https?:\/\//, '')}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  )}

                  {activeInstitution.googleMapsUrl && (
                    <div className="pt-2">
                      <a
                        href={activeInstitution.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-semibold transition-colors no-underline"
                      >
                        <MapPin className="w-4 h-4" />
                        <span>Open Location in Google Maps</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Select an institution to view its official contact details.
              </p>
            )}
          </div>

          {/* Enquiry Form Card */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
            {isSubmitted ? (
              <div className="py-10 text-center max-w-md mx-auto">
                <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">
                  Enquiry Submitted Successfully
                </h2>
                <p className="text-sm text-slate-600 mb-6 leading-relaxed">
                  Thank you for contacting the Alumni Cell. Your message has been recorded for
                  administrative review.
                </p>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Submit Another Enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Send an Enquiry</h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Submit your question directly to the institutional alumni administration portal.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
                  >
                    {error}
                  </div>
                )}

                {/* Honeypot anti-spam field */}
                <div style={{ display: 'none' }} aria-hidden="true">
                  <label htmlFor="contact-website-hp">Website</label>
                  <input
                    id="contact-website-hp"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-institution"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Institution
                    </label>
                    <select
                      id="contact-institution"
                      value={selectedInstitutionId}
                      onChange={(e) => setSelectedInstitutionId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 outline-none focus:border-blue-500"
                    >
                      <option value="">General / Both Institutions</option>
                      {institutions.map((inst) => (
                        <option key={inst._id} value={inst._id}>
                          {inst.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-category"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Enquiry Category <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="contact-category"
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as ContactEnquiryPayload['category'])
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 outline-none focus:border-blue-500"
                    >
                      {ENQUIRY_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Phone Number (Optional)
                    </label>
                    <div className="flex gap-2">
                      <select
                        aria-label="Phone country code"
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="w-24 px-2.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 outline-none focus:border-blue-500"
                      >
                        <option value="+91">+91</option>
                        <option value="+1">+1</option>
                        <option value="+44">+44</option>
                        <option value="+971">+971</option>
                      </select>
                      <input
                        id="contact-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="98765 43210"
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Subject <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Brief summary of your query"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Include your graduation year, department, or any relevant details..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 outline-none focus:border-blue-500 resize-y"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Send Enquiry</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
