"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, CheckCircle2, Loader2, Pencil, Plus } from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { Department, Institution } from '@/types';

export default function AdminInstitutionsPage() {
  const router = useRouter();
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedInstId, setSelectedInstId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Institution Form
  const [instModalOpen, setInstModalOpen] = useState(false);
  const [editingInst, setEditingInst] = useState<Institution | null>(null);
  const [instForm, setInstForm] = useState({
    name: '',
    shortName: '',
    establishedYear: 2010,
    description: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    principalName: '',
    isActive: true,
  });

  // Department Form
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deptForm, setDeptForm] = useState({
    institutionId: '',
    name: '',
    shortName: '',
    description: '',
    intake: 60,
    isActive: true,
    isAvailableForRegistration: true,
  });

  const loadData = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const [instRes, deptRes] = await Promise.all([
        adminApi.getInstitutions(token),
        adminApi.getDepartments(token, selectedInstId || undefined),
      ]);
      setInstitutions((instRes?.data || []) as Institution[]);
      setDepartments((deptRes?.data || []) as Department[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load institutions');
    } finally {
      setIsLoading(false);
    }
  }, [router, selectedInstId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openEditInst = (inst: Institution) => {
    setEditingInst(inst);
    setInstForm({
      name: inst.name,
      shortName: inst.shortName,
      establishedYear: inst.establishedYear || 2010,
      description: inst.description || '',
      contactEmail: inst.contactEmail || '',
      contactPhone: inst.contactPhone || '',
      address: inst.address || '',
      principalName: inst.principalDetails?.name || '',
      isActive: inst.isActive !== false,
    });
    setInstModalOpen(true);
  };

  const handleSaveInst = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      const payload: Partial<Institution> = {
        name: instForm.name,
        shortName: instForm.shortName,
        establishedYear: Number(instForm.establishedYear),
        description: instForm.description,
        contactEmail: instForm.contactEmail,
        contactPhone: instForm.contactPhone,
        address: instForm.address,
        isActive: instForm.isActive,
        principalDetails: { name: instForm.principalName },
      };
      if (editingInst) {
        await adminApi.updateInstitution(editingInst._id, payload, token);
        setNotice('Institution updated.');
      } else {
        await adminApi.createInstitution(payload, token);
        setNotice('Institution created.');
      }
      setInstModalOpen(false);
      setEditingInst(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save institution');
    }
  };

  const openEditDept = (dept: Department) => {
    setEditingDept(dept);
    setDeptForm({
      institutionId: String(dept.institutionId),
      name: dept.name,
      shortName: dept.shortName || '',
      description: dept.description || '',
      intake: dept.intake || 60,
      isActive: dept.isActive !== false,
      isAvailableForRegistration: dept.isAvailableForRegistration !== false,
    });
    setDeptModalOpen(true);
  };

  const handleSaveDept = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      const payload: Partial<Department> = {
        institutionId: deptForm.institutionId,
        name: deptForm.name,
        shortName: deptForm.shortName,
        description: deptForm.description,
        intake: Number(deptForm.intake),
        isActive: deptForm.isActive,
        isAvailableForRegistration: deptForm.isAvailableForRegistration,
      };
      if (editingDept) {
        await adminApi.updateDepartment(editingDept._id, payload, token);
        setNotice('Department updated.');
      } else {
        await adminApi.createDepartment(payload, token);
        setNotice('Department created.');
      }
      setDeptModalOpen(false);
      setEditingDept(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save department');
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1240px', margin: '0 auto', color: 'white' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>Institutions &amp; Departments</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>
            Configure campus profiles, principal details, departments, and registration availability.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <button
            onClick={() => {
              setEditingInst(null);
              setInstForm({ name: '', shortName: '', establishedYear: 2010, description: '', contactEmail: '', contactPhone: '', address: '', principalName: '', isActive: true });
              setInstModalOpen(true);
            }}
            style={{ padding: '0.55rem 0.95rem', borderRadius: '10px', background: '#3b82f6', border: 'none', color: 'white', fontSize: '0.84rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}
          >
            <Plus style={{ width: '16px', height: '16px' }} /> Add Institution
          </button>
          <button
            onClick={() => {
              setEditingDept(null);
              setDeptForm({ institutionId: institutions[0]?._id || '', name: '', shortName: '', description: '', intake: 60, isActive: true, isAvailableForRegistration: true });
              setDeptModalOpen(true);
            }}
            style={{ padding: '0.55rem 0.95rem', borderRadius: '10px', background: '#16a34a', border: 'none', color: 'white', fontSize: '0.84rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}
          >
            <Plus style={{ width: '16px', height: '16px' }} /> Add Department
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

      {isLoading ? (
        <div style={{ padding: '3rem', textAlign: 'center' }}>
          <Loader2 style={{ width: '2rem', height: '2rem', color: '#3b82f6', margin: '0 auto', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Institutions */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
            {institutions.map((inst) => (
              <div key={inst._id} style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '0.75rem' }}>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: '#60a5fa', fontWeight: 600 }}>
                      {inst.shortName} • Est. {inst.establishedYear} • {inst.isActive !== false ? 'Active' : 'Inactive'}
                    </div>
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0.2rem 0' }}>{inst.name}</h2>
                  </div>
                  <button onClick={() => openEditInst(inst)} style={{ padding: '0.35rem 0.6rem', borderRadius: '8px', background: 'rgba(255,255,255,0.08)', border: 'none', color: 'white', cursor: 'pointer' }}>
                    <Pencil style={{ width: '14px', height: '14px' }} />
                  </button>
                </div>
                {inst.description && <p style={{ fontSize: '0.82rem', color: '#cbd5e1', marginTop: '0.5rem' }}>{inst.description}</p>}
                {inst.principalDetails?.name && (
                  <p style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '0.45rem' }}>Principal: {inst.principalDetails.name}</p>
                )}
              </div>
            ))}
          </div>

          {/* Departments */}
          <div style={{ background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Building2 style={{ width: '18px', height: '18px', color: '#34d399' }} /> Departments ({departments.length})
              </h2>
              <select value={selectedInstId} onChange={(e) => setSelectedInstId(e.target.value)} style={{ padding: '0.45rem 0.75rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.82rem' }}>
                <option value="">All Institutions</option>
                {institutions.map((i) => <option key={i._id} value={i._id}>{i.shortName}</option>)}
              </select>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', textAlign: 'left', color: '#94a3b8' }}>
                    <th style={{ padding: '0.55rem' }}>Department</th>
                    <th style={{ padding: '0.55rem' }}>Short Name</th>
                    <th style={{ padding: '0.55rem' }}>Status</th>
                    <th style={{ padding: '0.55rem' }}>Registration</th>
                    <th style={{ padding: '0.55rem' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((d) => (
                    <tr key={d._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '0.55rem', fontWeight: 600 }}>{d.name}</td>
                      <td style={{ padding: '0.55rem', color: '#cbd5e1' }}>{d.shortName || d.slug}</td>
                      <td style={{ padding: '0.55rem', color: d.isActive !== false ? '#6ee7b7' : '#f87171' }}>{d.isActive !== false ? 'Active' : 'Inactive'}</td>
                      <td style={{ padding: '0.55rem', color: d.isAvailableForRegistration !== false ? '#93c5fd' : '#94a3b8' }}>
                        {d.isAvailableForRegistration !== false ? 'Open' : 'Hidden'}
                      </td>
                      <td style={{ padding: '0.55rem' }}>
                        <button onClick={() => openEditDept(d)} style={{ padding: '0.3rem 0.55rem', borderRadius: '6px', background: 'rgba(255,255,255,0.08)', border: 'none', color: 'white', cursor: 'pointer' }}>Edit</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {instModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '1rem' }}>
          <form onSubmit={(e) => void handleSaveInst(e)} style={{ background: '#1e293b', borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '500px', border: '1px solid rgba(255,255,255,0.12)' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>{editingInst ? 'Edit Institution' : 'Add Institution'}</h2>
            <div style={{ display: 'grid', gap: '0.7rem' }}>
              <input required placeholder="Institution Name" value={instForm.name} onChange={(e) => setInstForm({ ...instForm, name: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input required placeholder="Short Name (e.g. GPCG)" value={instForm.shortName} onChange={(e) => setInstForm({ ...instForm, shortName: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input required type="number" placeholder="Established Year" value={instForm.establishedYear} onChange={(e) => setInstForm({ ...instForm, establishedYear: Number(e.target.value) })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input placeholder="Principal Name" value={instForm.principalName} onChange={(e) => setInstForm({ ...instForm, principalName: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input placeholder="Address" value={instForm.address} onChange={(e) => setInstForm({ ...instForm, address: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <textarea rows={2} placeholder="Description" value={instForm.description} onChange={(e) => setInstForm({ ...instForm, description: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem' }}>
                <input type="checkbox" checked={instForm.isActive} onChange={(e) => setInstForm({ ...instForm, isActive: e.target.checked })} /> Active on website
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button type="button" onClick={() => setInstModalOpen(false)} style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, cursor: 'pointer' }}>Save</button>
            </div>
          </form>
        </div>
      )}

      {deptModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '1rem' }}>
          <form onSubmit={(e) => void handleSaveDept(e)} style={{ background: '#1e293b', borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '480px', border: '1px solid rgba(255,255,255,0.12)' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>{editingDept ? 'Edit Department' : 'Add Department'}</h2>
            <div style={{ display: 'grid', gap: '0.7rem' }}>
              <select required value={deptForm.institutionId} onChange={(e) => setDeptForm({ ...deptForm, institutionId: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}>
                <option value="">Select Institution</option>
                {institutions.map((i) => <option key={i._id} value={i._id}>{i.name}</option>)}
              </select>
              <input required placeholder="Department Name" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input placeholder="Short Name (e.g. CSE)" value={deptForm.shortName} onChange={(e) => setDeptForm({ ...deptForm, shortName: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem' }}>
                <input type="checkbox" checked={deptForm.isActive} onChange={(e) => setDeptForm({ ...deptForm, isActive: e.target.checked })} /> Active
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem' }}>
                <input type="checkbox" checked={deptForm.isAvailableForRegistration} onChange={(e) => setDeptForm({ ...deptForm, isAvailableForRegistration: e.target.checked })} /> Available for Public Registration
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button type="button" onClick={() => setDeptModalOpen(false)} style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#16a34a', border: 'none', color: 'white', fontWeight: 600, cursor: 'pointer' }}>Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
