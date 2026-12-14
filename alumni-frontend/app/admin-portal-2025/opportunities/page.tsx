"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Briefcase, Check, Flag, Loader2, Plus, X } from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { Institution, JobOpportunity } from '@/types';

const OPP_TYPES = ['FULL_TIME', 'INTERNSHIP', 'APPRENEURSHIP'.replace('ENEUR', 'ENTICE'), 'REFERRAL', 'WALK_IN', 'GOVERNMENT', 'PSU'];

export default function AdminOpportunitiesPage() {
  const router = useRouter();
  const [items, setItems] = useState<JobOpportunity[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [reportedOnly, setReportedOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    company: '',
    opportunityType: 'FULL_TIME',
    workMode: 'ONSITE' as 'ONSITE' | 'REMOTE' | 'HYBRID',
    location: '',
    applicationDeadline: '',
    applicationUrl: 'https://',
    postedByName: 'Alumni Network Admin',
    institutionId: '',
    description: '',
  });

  const loadOpportunities = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const [oppsRes, instRes] = await Promise.all([
        adminApi.getAdminOpportunities(token, {
          approvalStatus: statusFilter || undefined,
          reportedOnly: reportedOnly ? 'true' : undefined,
        }),
        adminApi.getInstitutions(token),
      ]);
      setItems((oppsRes?.data || []) as JobOpportunity[]);
      setInstitutions((instRes?.data || []) as Institution[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load opportunities');
    } finally {
      setIsLoading(false);
    }
  }, [router, statusFilter, reportedOnly]);

  useEffect(() => {
    void loadOpportunities();
  }, [loadOpportunities]);

  const handleModerate = async (id: string, approvalStatus: 'APPROVED' | 'REJECTED' | 'CLOSED') => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.moderateOpportunity(id, { approvalStatus }, token);
      await loadOpportunities();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Moderation failed');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.createOpportunity(
        {
          ...form,
          institutionId: form.institutionId || undefined,
        },
        token
      );
      setCreateOpen(false);
      await loadOpportunities();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create opportunity');
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1240px', margin: '0 auto', color: 'white' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>Jobs &amp; Referrals Moderation</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Approve alumni job referrals, review abuse reports, and publish career opportunities.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.83rem', color: '#fcd34d' }}>
            <input type="checkbox" checked={reportedOnly} onChange={(e) => setReportedOnly(e.target.checked)} /> Reported Only
          </label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.84rem' }}>
            <option value="">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="CLOSED">CLOSED</option>
          </select>
          <button onClick={() => setCreateOpen(true)} style={{ padding: '0.5rem 1rem', borderRadius: '10px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, fontSize: '0.84rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
            <Plus style={{ width: '16px', height: '16px' }} /> Post Opportunity
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', padding: '0.8rem 1rem', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.85rem' }}>
          {error}
        </div>
      )}

      {isLoading ? (
        <div style={{ padding: '3rem', textAlign: 'center' }}>
          <Loader2 style={{ width: '2rem', height: '2rem', color: '#3b82f6', margin: '0 auto', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : items.length === 0 ? (
        <div style={{ background: 'rgba(30,41,59,0.5)', borderRadius: '14px', padding: '2.5rem', textAlign: 'center', color: '#94a3b8' }}>
          <Briefcase style={{ width: '2rem', height: '2rem', margin: '0 auto 0.5rem' }} /> No job opportunities found.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {items.map((job) => (
            <div key={job._id} style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.15rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
              <div style={{ maxWidth: '680px' }}>
                <div style={{ fontSize: '0.75rem', color: '#34d399', fontWeight: 600 }}>
                  {job.opportunityType} • {job.workMode} • {job.approvalStatus}
                  {(job.reportCount || 0) > 0 && (
                    <span style={{ color: '#fbbf24', marginLeft: '0.5rem', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                      <Flag style={{ width: '12px', height: '12px' }} /> {job.reportCount} report(s)
                    </span>
                  )}
                </div>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0.2rem 0' }}>{job.title} — {job.company}</h2>
                <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                  Deadline: {new Date(job.applicationDeadline).toLocaleDateString()} • Posted by {job.postedByName}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button onClick={() => void handleModerate(job._id, 'APPROVED')} style={{ padding: '0.4rem 0.8rem', borderRadius: '8px', background: '#16a34a', border: 'none', color: 'white', fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                  <Check style={{ width: '14px', height: '14px' }} /> Approve
                </button>
                <button onClick={() => void handleModerate(job._id, 'CLOSED')} style={{ padding: '0.4rem 0.8rem', borderRadius: '8px', background: 'rgba(255,255,255,0.08)', border: 'none', color: 'white', fontSize: '0.8rem', cursor: 'pointer' }}>
                  Close
                </button>
                <button onClick={() => void handleModerate(job._id, 'REJECTED')} style={{ padding: '0.4rem 0.8rem', borderRadius: '8px', background: '#dc2626', border: 'none', color: 'white', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                  <X style={{ width: '14px', height: '14px' }} /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {createOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '1rem' }}>
          <form onSubmit={(e) => void handleCreate(e)} style={{ background: '#1e293b', borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '520px', maxHeight: '90vh', overflowY: 'auto', border: '1px solid rgba(255,255,255,0.12)' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>Post Opportunity</h2>
            <div style={{ display: 'grid', gap: '0.7rem' }}>
              <input required placeholder="Job Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input required placeholder="Company Name" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <select value={form.opportunityType} onChange={(e) => setForm({ ...form, opportunityType: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}>
                {OPP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={form.workMode} onChange={(e) => setForm({ ...form, workMode: e.target.value as 'ONSITE' | 'REMOTE' | 'HYBRID' })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}>
                <option value="ONSITE">ONSITE</option>
                <option value="REMOTE">REMOTE</option>
                <option value="HYBRID">HYBRID</option>
              </select>
              <input required type="date" value={form.applicationDeadline} onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input required type="url" placeholder="https://apply.example.com" value={form.applicationUrl} onChange={(e) => setForm({ ...form, applicationUrl: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <select value={form.institutionId} onChange={(e) => setForm({ ...form, institutionId: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}>
                <option value="">All Institutions</option>
                {institutions.map((i) => <option key={i._id} value={i._id}>{i.shortName}</option>)}
              </select>
              <textarea required minLength={15} rows={4} placeholder="Role description (min 15 chars)..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button type="button" onClick={() => setCreateOpen(false)} style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, cursor: 'pointer' }}>Publish</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
