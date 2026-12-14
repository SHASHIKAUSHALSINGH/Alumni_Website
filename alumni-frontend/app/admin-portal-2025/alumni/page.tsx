"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Archive,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  History,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { Alumni, Department, Institution } from '@/types';

interface ReviewLogItem {
  action?: string;
  fromStatus?: string;
  toStatus?: string;
  reason?: string;
  reviewedByUsername?: string;
  createdAt?: string;
}

export default function AdminAlumniPage() {
  const router = useRouter();
  const [alumni, setAlumni] = useState<Alumni[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Filters
  const [q, setQ] = useState('');
  const [institutionId, setInstitutionId] = useState('');
  const [approvalStatus, setApprovalStatus] = useState('');
  const [visibilityStatus, setVisibilityStatus] = useState('');
  const [registrationSource, setRegistrationSource] = useState('');
  const [batch, setBatch] = useState('');

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    phone: '',
    institutionId: '',
    departmentId: '',
    batch: String(new Date().getFullYear() - 1),
    role: '',
    company: '',
    employmentSector: '',
    location: '',
    linkedin: '',
    bio: '',
    autoApprove: true,
  });

  // Edit Modal
  const [editing, setEditing] = useState<Alumni | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    role: '',
    company: '',
    employmentSector: '',
    location: '',
    linkedin: '',
    bio: '',
  });

  // History Modal
  const [historyModal, setHistoryModal] = useState<{
    name: string;
    items: ReviewLogItem[];
  } | null>(null);

  // Bulk assign target
  const [bulkInstitutionId, setBulkInstitutionId] = useState('');

  const loadAlumni = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const [listRes, instRes, deptRes] = await Promise.all([
        adminApi.getAlumniDirectory(token, {
          q: q || undefined,
          institutionId: institutionId || undefined,
          approvalStatus: approvalStatus || undefined,
          visibilityStatus: visibilityStatus || undefined,
          registrationSource: registrationSource || undefined,
          batch: batch || undefined,
          page,
          limit: 20,
        }),
        adminApi.getInstitutions(token),
        adminApi.getDepartments(token, institutionId || undefined),
      ]);
      setAlumni((listRes.data || []) as Alumni[]);
      const pag = listRes.pagination;
      if (pag) {
        setTotalPages(Math.max(1, pag.pages || pag.totalPages || 1));
        setTotalCount(pag.total || 0);
      }
      if (Array.isArray(instRes?.data)) setInstitutions(instRes.data as Institution[]);
      if (Array.isArray(deptRes?.data)) setDepartments(deptRes.data as Department[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load alumni');
    } finally {
      setIsLoading(false);
    }
  }, [router, q, institutionId, approvalStatus, visibilityStatus, registrationSource, batch, page]);

  useEffect(() => {
    void loadAlumni();
  }, [loadAlumni]);

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    setError(null);
    try {
      await adminApi.createAlumni(token, createForm);
      setCreateOpen(false);
      setNotice('Alumni profile created successfully.');
      setCreateForm({
        name: '',
        email: '',
        phone: '',
        institutionId: '',
        departmentId: '',
        batch: String(new Date().getFullYear() - 1),
        role: '',
        company: '',
        employmentSector: '',
        location: '',
        linkedin: '',
        bio: '',
        autoApprove: true,
      });
      await loadAlumni();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create alumni');
    }
  };

  const openEdit = (item: Alumni) => {
    setEditing(item);
    setEditForm({
      name: item.name || '',
      phone: item.phone || '',
      role: item.currentDesignation || item.role || '',
      company: item.currentCompany || item.company || '',
      employmentSector: item.employmentSector || '',
      location: item.currentCity || item.location || '',
      linkedin: item.linkedInUrl || item.linkedin || '',
      bio: item.bio || '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    if (!token || !editing) return;
    try {
      await adminApi.update(editing._id, editForm, token);
      setEditing(null);
      setNotice('Alumni record updated.');
      await loadAlumni();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleVisibility = async (id: string, nextVisibility: 'PUBLISHED' | 'HIDDEN' | 'ARCHIVED') => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.updateVisibility(id, nextVisibility, token);
      setNotice(`Visibility updated to ${nextVisibility}.`);
      await loadAlumni();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Visibility update failed');
    }
  };

  const handleToggleFeatured = async (item: Alumni) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.updateFeatured(
        item._id,
        { isFeatured: !item.isFeatured, featuredOrder: item.featuredOrder ?? 10 },
        token
      );
      await loadAlumni();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Featured update failed');
    }
  };

  const handleBulkAction = async (action: 'APPROVE' | 'ARCHIVE' | 'ASSIGN_INSTITUTION') => {
    const token = localStorage.getItem('adminToken');
    if (!token || selectedIds.length === 0) return;
    if (action === 'ASSIGN_INSTITUTION' && !bulkInstitutionId) {
      setError('Select a target institution for bulk assignment.');
      return;
    }
    try {
      await adminApi.bulkAction(
        {
          action,
          ids: selectedIds,
          institutionId: action === 'ASSIGN_INSTITUTION' ? bulkInstitutionId : undefined,
        },
        token
      );
      setSelectedIds([]);
      setNotice(`Bulk ${action} executed.`);
      await loadAlumni();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk action failed');
    }
  };

  const handleOpenHistory = async (item: Alumni) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      const res = await adminApi.getAlumniHistory(item._id, token);
      setHistoryModal({
        name: item.name,
        items: (res?.data?.reviewHistory || []) as ReviewLogItem[],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load history');
    }
  };

  const handleExport = async (format: 'csv' | 'xlsx') => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      const url = adminApi.exportAlumniUrl({
        format,
        q: q || undefined,
        institutionId: institutionId || undefined,
        approvalStatus: approvalStatus || undefined,
        visibilityStatus: visibilityStatus || undefined,
        batch: batch || undefined,
      });
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const dlUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = dlUrl;
      link.download = `alumni_export.${format}`;
      link.click();
      URL.revokeObjectURL(dlUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    }
  };

  const modalDepartments = createForm.institutionId
    ? departments.filter((d) => String(d.institutionId) === createForm.institutionId)
    : departments;

  return (
    <div style={{ padding: '2rem', maxWidth: '1360px', margin: '0 auto', color: 'white' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            Alumni Directory Management ({totalCount})
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>
            Filterable roster with editing, visibility controls, featured status, bulk operations, and sanitized exports.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => void handleExport('csv')}
            style={{ padding: '0.55rem 0.9rem', borderRadius: '10px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.84rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}
          >
            <Download style={{ width: '15px', height: '15px' }} /> Export CSV
          </button>
          <button
            onClick={() => void handleExport('xlsx')}
            style={{ padding: '0.55rem 0.9rem', borderRadius: '10px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.84rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}
          >
            <Download style={{ width: '15px', height: '15px' }} /> Export XLSX
          </button>
          <button
            onClick={() => setCreateOpen(true)}
            style={{ padding: '0.55rem 1rem', borderRadius: '10px', background: '#3b82f6', border: 'none', color: 'white', fontSize: '0.85rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}
          >
            <Plus style={{ width: '16px', height: '16px' }} /> Add Alumni
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', padding: '0.8rem 1rem', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.85rem' }}>
          {error}
        </div>
      )}
      {notice && (
        <div style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.35)', color: '#6ee7b7', padding: '0.8rem 1rem', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <CheckCircle2 style={{ width: '16px', height: '16px' }} /> {notice}
        </div>
      )}

      {/* Filters */}
      <div style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1rem', marginBottom: '1.25rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.65rem' }}>
        <div style={{ position: 'relative' }}>
          <Search style={{ width: '15px', height: '15px', color: '#64748b', position: 'absolute', left: '10px', top: '11px' }} />
          <input
            type="text"
            placeholder="Search name, email, company..."
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            style={{ width: '100%', padding: '0.5rem 0.75rem 0.5rem 2rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.83rem', boxSizing: 'border-box' }}
          />
        </div>
        <select value={institutionId} onChange={(e) => { setInstitutionId(e.target.value); setPage(1); }} style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.83rem' }}>
          <option value="">All Institutions</option>
          {institutions.map((i) => <option key={i._id} value={i._id}>{i.shortName || i.name}</option>)}
        </select>
        <select value={approvalStatus} onChange={(e) => { setApprovalStatus(e.target.value); setPage(1); }} style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.83rem' }}>
          <option value="">All Approval Statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="UNDER_REVIEW">UNDER_REVIEW</option>
          <option value="CORRECTION_REQUIRED">CORRECTION_REQUIRED</option>
          <option value="APPROVED">APPROVED</option>
          <option value="REJECTED">REJECTED</option>
        </select>
        <select value={visibilityStatus} onChange={(e) => { setVisibilityStatus(e.target.value); setPage(1); }} style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.83rem' }}>
          <option value="">All Visibilities</option>
          <option value="PUBLISHED">PUBLISHED</option>
          <option value="HIDDEN">HIDDEN</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>
        <select value={registrationSource} onChange={(e) => { setRegistrationSource(e.target.value); setPage(1); }} style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.83rem' }}>
          <option value="">All Sources</option>
          <option value="SELF_REGISTERED">Self Registered</option>
          <option value="BULK_IMPORT">Bulk Import</option>
          <option value="ADMIN_CREATED">Admin Created</option>
        </select>
        <input
          type="text"
          placeholder="Batch year..."
          value={batch}
          onChange={(e) => { setBatch(e.target.value); setPage(1); }}
          style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.83rem' }}
        />
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.35)', borderRadius: '12px', padding: '0.75rem 1rem', marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{selectedIds.length} selected</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <button onClick={() => void handleBulkAction('APPROVE')} style={{ padding: '0.4rem 0.75rem', borderRadius: '8px', background: '#16a34a', border: 'none', color: 'white', fontSize: '0.8rem', cursor: 'pointer' }}>Approve Selected</button>
            <button onClick={() => void handleBulkAction('ARCHIVE')} style={{ padding: '0.4rem 0.75rem', borderRadius: '8px', background: '#dc2626', border: 'none', color: 'white', fontSize: '0.8rem', cursor: 'pointer' }}>Archive Selected</button>
            <select value={bulkInstitutionId} onChange={(e) => setBulkInstitutionId(e.target.value)} style={{ padding: '0.4rem 0.65rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', color: 'white', fontSize: '0.8rem' }}>
              <option value="">Assign Institution...</option>
              {institutions.map((i) => <option key={i._id} value={i._id}>{i.shortName}</option>)}
            </select>
            <button onClick={() => void handleBulkAction('ASSIGN_INSTITUTION')} style={{ padding: '0.4rem 0.75rem', borderRadius: '8px', background: '#2563eb', border: 'none', color: 'white', fontSize: '0.8rem', cursor: 'pointer' }}>Assign</button>
          </div>
        </div>
      )}

      {/* Table */}
      <div style={{ background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', overflowX: 'auto' }}>
        {isLoading ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <Loader2 style={{ width: '2rem', height: '2rem', color: '#3b82f6', margin: '0 auto', animation: 'spin 1s linear infinite' }} />
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', textAlign: 'left', color: '#94a3b8' }}>
                <th style={{ padding: '0.75rem' }}>Select</th>
                <th style={{ padding: '0.75rem' }}>Alumni</th>
                <th style={{ padding: '0.75rem' }}>Campus / Dept / Batch</th>
                <th style={{ padding: '0.75rem' }}>Career</th>
                <th style={{ padding: '0.75rem' }}>Status</th>
                <th style={{ padding: '0.75rem' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {alumni.map((item) => {
                const instName = typeof item.institutionId === 'object' && item.institutionId ? item.institutionId.shortName : 'Unassigned';
                return (
                  <tr key={item._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '0.75rem' }}>
                      <input type="checkbox" checked={selectedIds.includes(item._id)} onChange={() => handleToggleSelect(item._id)} />
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <div style={{ fontWeight: 600, color: 'white' }}>{item.name}</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{item.email}</div>
                    </td>
                    <td style={{ padding: '0.75rem', color: '#cbd5e1' }}>
                      <div>{instName} • {item.batch}</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{item.department}</div>
                    </td>
                    <td style={{ padding: '0.75rem', color: '#cbd5e1' }}>
                      <div>{item.role || '—'}</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{item.company || '—'}</div>
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <div style={{ fontSize: '0.74rem', fontWeight: 600, color: '#93c5fd' }}>{item.approvalStatus || item.status.toUpperCase()}</div>
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{item.visibilityStatus || 'PUBLISHED'}</div>
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <button onClick={() => openEdit(item)} title="Edit" style={{ padding: '0.35rem 0.5rem', borderRadius: '6px', background: 'rgba(255,255,255,0.08)', border: 'none', color: 'white', cursor: 'pointer' }}>
                          <Pencil style={{ width: '14px', height: '14px' }} />
                        </button>
                        <button onClick={() => void handleToggleFeatured(item)} title="Toggle Featured" style={{ padding: '0.35rem 0.5rem', borderRadius: '6px', background: item.isFeatured ? 'rgba(245,158,11,0.25)' : 'rgba(255,255,255,0.08)', border: 'none', color: item.isFeatured ? '#fbbf24' : 'white', cursor: 'pointer' }}>
                          <Star style={{ width: '14px', height: '14px' }} />
                        </button>
                        {item.visibilityStatus === 'HIDDEN' ? (
                          <button onClick={() => void handleVisibility(item._id, 'PUBLISHED')} title="Publish" style={{ padding: '0.35rem 0.5rem', borderRadius: '6px', background: 'rgba(16,185,129,0.2)', border: 'none', color: '#6ee7b7', cursor: 'pointer' }}>
                            <Eye style={{ width: '14px', height: '14px' }} />
                          </button>
                        ) : (
                          <button onClick={() => void handleVisibility(item._id, 'HIDDEN')} title="Hide" style={{ padding: '0.35rem 0.5rem', borderRadius: '6px', background: 'rgba(255,255,255,0.08)', border: 'none', color: '#cbd5e1', cursor: 'pointer' }}>
                            <EyeOff style={{ width: '14px', height: '14px' }} />
                          </button>
                        )}
                        <button onClick={() => void handleVisibility(item._id, 'ARCHIVED')} title="Archive" style={{ padding: '0.35rem 0.5rem', borderRadius: '6px', background: 'rgba(239,68,68,0.18)', border: 'none', color: '#fca5a5', cursor: 'pointer' }}>
                          <Archive style={{ width: '14px', height: '14px' }} />
                        </button>
                        <button onClick={() => void handleOpenHistory(item)} title="History" style={{ padding: '0.35rem 0.5rem', borderRadius: '6px', background: 'rgba(255,255,255,0.08)', border: 'none', color: '#93c5fd', cursor: 'pointer' }}>
                          <History style={{ width: '14px', height: '14px' }} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', marginTop: '1.25rem', alignItems: 'center' }}>
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', color: 'white', cursor: page <= 1 ? 'not-allowed' : 'pointer' }}>Previous</button>
          <span style={{ fontSize: '0.84rem', color: '#94a3b8' }}>Page {page} of {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', color: 'white', cursor: page >= totalPages ? 'not-allowed' : 'pointer' }}>Next</button>
        </div>
      )}

      {/* Create Alumni Modal */}
      {createOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '1rem' }}>
          <form onSubmit={(e) => void handleCreate(e)} style={{ background: '#1e293b', borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '520px', maxHeight: '90vh', overflowY: 'auto', border: '1px solid rgba(255,255,255,0.12)' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1rem' }}>Add Alumni Record</h2>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              <input required placeholder="Full Name" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input required type="email" placeholder="Email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <select required value={createForm.institutionId} onChange={(e) => setCreateForm({ ...createForm, institutionId: e.target.value, departmentId: '' })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}>
                <option value="">Select Institution</option>
                {institutions.map((i) => <option key={i._id} value={i._id}>{i.name}</option>)}
              </select>
              <select required value={createForm.departmentId} onChange={(e) => setCreateForm({ ...createForm, departmentId: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}>
                <option value="">Select Department</option>
                {modalDepartments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
              <input required placeholder="Passout Year (e.g. 2020)" value={createForm.batch} onChange={(e) => setCreateForm({ ...createForm, batch: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input placeholder="Phone" value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input placeholder="Designation" value={createForm.role} onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input placeholder="Company / Organization" value={createForm.company} onChange={(e) => setCreateForm({ ...createForm, company: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input placeholder="City / Location" value={createForm.location} onChange={(e) => setCreateForm({ ...createForm, location: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button type="button" onClick={() => setCreateOpen(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1rem', borderRadius: '8px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, cursor: 'pointer' }}>Create</button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Alumni Modal */}
      {editing && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '1rem' }}>
          <form onSubmit={(e) => void handleSaveEdit(e)} style={{ background: '#1e293b', borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '500px', border: '1px solid rgba(255,255,255,0.12)' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1rem' }}>Edit {editing.name}</h2>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              <input required placeholder="Full Name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input placeholder="Phone" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input placeholder="Role / Designation" value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input placeholder="Company" value={editForm.company} onChange={(e) => setEditForm({ ...editForm, company: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input placeholder="Location" value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <textarea rows={3} placeholder="Bio" value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button type="button" onClick={() => setEditing(null)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.5rem 1rem', borderRadius: '8px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, cursor: 'pointer' }}>Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Review History Modal */}
      {historyModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '1rem' }}>
          <div style={{ background: '#1e293b', borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '520px', maxHeight: '80vh', overflowY: 'auto', border: '1px solid rgba(255,255,255,0.12)' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>Review History — {historyModal.name}</h2>
            {historyModal.items.length === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>No review history entries yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {historyModal.items.map((entry, idx) => (
                  <div key={idx} style={{ background: '#0f172a', padding: '0.75rem', borderRadius: '8px', fontSize: '0.82rem' }}>
                    <div style={{ fontWeight: 600, color: '#93c5fd' }}>
                      {entry.fromStatus || '—'} → {entry.toStatus || entry.action}
                    </div>
                    {entry.reason && <div style={{ color: '#e2e8f0', marginTop: '0.2rem' }}>Note: {entry.reason}</div>}
                    <div style={{ color: '#64748b', fontSize: '0.74rem', marginTop: '0.2rem' }}>
                      By {entry.reviewedByUsername || 'System'} {entry.createdAt ? `• ${new Date(entry.createdAt).toLocaleString()}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div style={{ textAlign: 'right', marginTop: '1rem' }}>
              <button onClick={() => setHistoryModal(null)} style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#3b82f6', border: 'none', color: 'white', cursor: 'pointer' }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
