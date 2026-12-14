"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, Plus, UserCog } from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { AdminRole, AdminUser, Institution } from '@/types';

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    role: 'INSTITUTION_ADMIN' as AdminRole,
    assignedInstitutionIds: [] as string[],
    isActive: true,
  });

  const loadUsers = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const [userRes, instRes] = await Promise.all([
        adminApi.getAdminUsers(token),
        adminApi.getInstitutions(token),
      ]);
      setUsers((userRes?.data || []) as AdminUser[]);
      setInstitutions((instRes?.data || []) as Institution[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin users (Super Admin only)');
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.createAdminUser(form, token);
      setCreateOpen(false);
      setForm({
        username: '',
        email: '',
        password: '',
        role: 'INSTITUTION_ADMIN',
        assignedInstitutionIds: [],
        isActive: true,
      });
      setNotice('Admin user created.');
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create admin user');
    }
  };

  const handleToggleActive = async (user: AdminUser) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    const id = user._id || user.id;
    try {
      await adminApi.updateAdminUser(id, { isActive: user.isActive === false }, token);
      setNotice(`Updated status for ${user.username}.`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleRoleChange = async (user: AdminUser, nextRole: AdminRole) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    const id = user._id || user.id;
    try {
      await adminApi.updateAdminUser(id, { role: nextRole }, token);
      setNotice(`Updated role for ${user.username} -> ${nextRole}.`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Role update failed');
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1160px', margin: '0 auto', color: 'white' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>Admin Users &amp; RBAC</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Super Admin controls for institutional staff roles and campus permissions.</p>
        </div>
        <button onClick={() => setCreateOpen(true)} style={{ padding: '0.55rem 1rem', borderRadius: '10px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, fontSize: '0.84rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
          <Plus style={{ width: '16px', height: '16px' }} /> Create Admin User
        </button>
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
        <div style={{ background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', textAlign: 'left', color: '#94a3b8' }}>
                <th style={{ padding: '0.75rem' }}>Username</th>
                <th style={{ padding: '0.75rem' }}>Email</th>
                <th style={{ padding: '0.75rem' }}>Role</th>
                <th style={{ padding: '0.75rem' }}>Status</th>
                <th style={{ padding: '0.75rem' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const rowId = u._id || u.id;
                const roleVal = (u.normalizedRole || u.role).toUpperCase();
                return (
                  <tr key={rowId} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '0.75rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <UserCog style={{ width: '15px', height: '15px', color: '#60a5fa' }} /> {u.username}
                    </td>
                    <td style={{ padding: '0.75rem', color: '#cbd5e1' }}>{u.email}</td>
                    <td style={{ padding: '0.75rem' }}>
                      <select
                        value={roleVal === 'SUPER_ADMIN' || roleVal === 'ADMIN' ? 'SUPER_ADMIN' : roleVal === 'CONTENT_EDITOR' ? 'CONTENT_EDITOR' : 'INSTITUTION_ADMIN'}
                        onChange={(e) => void handleRoleChange(u, e.target.value as AdminRole)}
                        style={{ padding: '0.35rem 0.55rem', borderRadius: '6px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.78rem' }}
                      >
                        <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                        <option value="INSTITUTION_ADMIN">INSTITUTION_ADMIN</option>
                        <option value="CONTENT_EDITOR">CONTENT_EDITOR</option>
                      </select>
                    </td>
                    <td style={{ padding: '0.75rem', color: u.isActive !== false ? '#6ee7b7' : '#f87171' }}>
                      {u.isActive !== false ? 'Active' : 'Disabled'}
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <button
                        onClick={() => void handleToggleActive(u)}
                        style={{ padding: '0.35rem 0.7rem', borderRadius: '6px', background: 'rgba(255,255,255,0.08)', border: 'none', color: 'white', fontSize: '0.76rem', cursor: 'pointer' }}
                      >
                        {u.isActive !== false ? 'Disable' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {createOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '1rem' }}>
          <form onSubmit={(e) => void handleCreate(e)} style={{ background: '#1e293b', borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '460px', border: '1px solid rgba(255,255,255,0.12)' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>Create Admin User</h2>
            <div style={{ display: 'grid', gap: '0.7rem' }}>
              <input required minLength={3} placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input required minLength={6} type="password" placeholder="Password (min 6 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as AdminRole })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                <option value="INSTITUTION_ADMIN">INSTITUTION_ADMIN</option>
                <option value="CONTENT_EDITOR">CONTENT_EDITOR</option>
              </select>
              {form.role !== 'SUPER_ADMIN' && (
                <div style={{ background: '#0f172a', padding: '0.6rem', borderRadius: '8px', fontSize: '0.82rem' }}>
                  <div style={{ color: '#94a3b8', marginBottom: '0.35rem' }}>Assigned Institutions:</div>
                  {institutions.map((inst) => (
                    <label key={inst._id} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.25rem' }}>
                      <input
                        type="checkbox"
                        checked={form.assignedInstitutionIds.includes(inst._id)}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            assignedInstitutionIds: e.target.checked
                              ? [...prev.assignedInstitutionIds, inst._id]
                              : prev.assignedInstitutionIds.filter((x) => x !== inst._id),
                          }))
                        }
                      />
                      <span>{inst.name} ({inst.shortName})</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button type="button" onClick={() => setCreateOpen(false)} style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, cursor: 'pointer' }}>Create</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
