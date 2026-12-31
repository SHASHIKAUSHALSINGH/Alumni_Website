"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, Lock, Pencil, Plus, ShieldCheck, UserCog } from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { AdminRole, AdminUser, Institution } from '@/types';

function extractInstitutionIds(user: AdminUser): string[] {
  if (!Array.isArray(user.assignedInstitutionIds)) return [];
  return user.assignedInstitutionIds
    .map((entry) => (typeof entry === 'string' ? entry : entry?._id || ''))
    .filter(Boolean);
}

function getNormalizedRole(user: AdminUser): AdminRole {
  const candidate = (user.normalizedRole || user.role || '').toUpperCase();
  if (candidate === 'SUPER_ADMIN' || candidate === 'ADMIN') return 'SUPER_ADMIN';
  if (candidate === 'CONTENT_EDITOR') return 'CONTENT_EDITOR';
  return 'INSTITUTION_ADMIN';
}

function getStoredCurrentAdminId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('adminUser');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { id?: string; _id?: string };
    return parsed.id || parsed._id || null;
  } catch {
    return null;
  }
}

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [currentAdminId] = useState<string | null>(() => getStoredCurrentAdminId());

  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    role: 'INSTITUTION_ADMIN' as AdminRole,
    assignedInstitutionIds: [] as string[],
    isActive: true,
  });

  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editForm, setEditForm] = useState({
    role: 'INSTITUTION_ADMIN' as AdminRole,
    assignedInstitutionIds: [] as string[],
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
        adminApi.getInstitutions(token, { skipPreview: true }),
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
    setCreateError(null);
    setError(null);

    const trimmedUsername = form.username.trim();
    const trimmedEmail = form.email.trim();
    if (form.role === 'INSTITUTION_ADMIN' && form.assignedInstitutionIds.length === 0) {
      setCreateError('Please assign at least one institution for an Institution Admin.');
      return;
    }

    setIsSubmitting(true);
    try {
      await adminApi.createAdminUser(
        { ...form, username: trimmedUsername, email: trimmedEmail },
        token
      );
      setCreateOpen(false);
      setCreateError(null);
      setForm({
        username: '',
        email: '',
        password: '',
        role: 'INSTITUTION_ADMIN',
        assignedInstitutionIds: [],
        isActive: true,
      });
      setNotice(`Admin user "${trimmedUsername}" created.`);
      await loadUsers();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create admin user');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (user: AdminUser) => {
    setEditError(null);
    setEditingUser(user);
    setEditForm({
      role: getNormalizedRole(user),
      assignedInstitutionIds: extractInstitutionIds(user),
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    setEditError(null);

    if (editForm.role === 'INSTITUTION_ADMIN' && editForm.assignedInstitutionIds.length === 0) {
      setEditError('Please assign at least one institution for an Institution Admin.');
      return;
    }

    const id = editingUser._id || editingUser.id;
    setIsSubmitting(true);
    try {
      await adminApi.updateAdminUser(
        id,
        {
          role: editForm.role,
          assignedInstitutionIds:
            editForm.role === 'SUPER_ADMIN' ? [] : editForm.assignedInstitutionIds,
        },
        token
      );
      setNotice(`Updated permissions for ${editingUser.username}.`);
      setEditingUser(null);
      await loadUsers();
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to update admin user');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (user: AdminUser) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    const id = user._id || user.id;
    setError(null);
    try {
      await adminApi.updateAdminUser(id, { isActive: user.isActive === false }, token);
      setNotice(`Updated status for ${user.username}.`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const institutionNameById = new Map(
    institutions.map((inst) => [inst._id, inst.shortName || inst.name])
  );

  return (
    <div style={{ padding: '2rem', maxWidth: '1220px', margin: '0 auto', color: 'white' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>Admin Users &amp; RBAC</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>
            Super Admin controls for institutional staff roles and campus permissions. To test another role safely, use <strong style={{ color: '#C6F432' }}>View As Role</strong> in the sidebar.
          </p>
        </div>
        <button
          onClick={() => {
            setCreateError(null);
            setForm({
              username: '',
              email: '',
              password: '',
              role: 'INSTITUTION_ADMIN',
              assignedInstitutionIds: [],
              isActive: true,
            });
            setCreateOpen(true);
          }}
          style={{ padding: '0.55rem 1rem', borderRadius: '10px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, fontSize: '0.84rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}
        >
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
                <th style={{ padding: '0.75rem' }}>Assigned Institutions</th>
                <th style={{ padding: '0.75rem' }}>Status</th>
                <th style={{ padding: '0.75rem' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const rowId = u._id || u.id;
                const roleVal = getNormalizedRole(u);
                const isSelf = Boolean(currentAdminId && String(rowId) === String(currentAdminId));
                const isProtected = isSelf || Boolean(u.isPrimaryAdmin);
                const assignedIds = extractInstitutionIds(u);
                const assignedLabels = (u.assignedInstitutionIds || []).map((entry) => {
                  if (typeof entry === 'object' && entry) {
                    return entry.shortName || entry.name || entry._id;
                  }
                  return institutionNameById.get(entry) || entry;
                });

                return (
                  <tr key={rowId} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '0.75rem', fontWeight: 600 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <UserCog style={{ width: '15px', height: '15px', color: '#60a5fa' }} />
                        <span>{u.username}</span>
                        {isSelf && (
                          <span style={{ fontSize: '0.68rem', padding: '0.12rem 0.45rem', borderRadius: '999px', background: 'rgba(198,244,50,0.15)', border: '1px solid rgba(198,244,50,0.35)', color: '#C6F432' }}>
                            You
                          </span>
                        )}
                        {u.isPrimaryAdmin && (
                          <span style={{ fontSize: '0.68rem', padding: '0.12rem 0.45rem', borderRadius: '999px', background: 'rgba(59,130,246,0.18)', border: '1px solid rgba(59,130,246,0.35)', color: '#93c5fd', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                            <ShieldCheck style={{ width: '11px', height: '11px' }} /> Primary
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '0.75rem', color: '#cbd5e1' }}>{u.email}</td>
                    <td style={{ padding: '0.75rem' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.25rem 0.6rem',
                          borderRadius: '999px',
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          background:
                            roleVal === 'SUPER_ADMIN'
                              ? 'rgba(198,244,50,0.14)'
                              : roleVal === 'INSTITUTION_ADMIN'
                                ? 'rgba(59,130,246,0.16)'
                                : 'rgba(244,63,158,0.16)',
                          color:
                            roleVal === 'SUPER_ADMIN'
                              ? '#C6F432'
                              : roleVal === 'INSTITUTION_ADMIN'
                                ? '#93c5fd'
                                : '#f9a8d4',
                          border: '1px solid rgba(255,255,255,0.08)',
                        }}
                      >
                        {isProtected && <Lock style={{ width: '11px', height: '11px' }} />}
                        {roleVal}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      {roleVal === 'SUPER_ADMIN' ? (
                        <span style={{ color: '#94a3b8', fontSize: '0.78rem' }}>All Institutions</span>
                      ) : assignedIds.length === 0 ? (
                        <span style={{ color: '#fbbf24', fontSize: '0.78rem' }}>Unassigned</span>
                      ) : (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                          {assignedLabels.map((label, idx) => (
                            <span
                              key={`${rowId}-inst-${idx}`}
                              style={{ fontSize: '0.72rem', padding: '0.16rem 0.5rem', borderRadius: '6px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#e2e8f0' }}
                            >
                              {label}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '0.75rem', color: u.isActive !== false ? '#6ee7b7' : '#f87171' }}>
                      {u.isActive !== false ? 'Active' : 'Disabled'}
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      {isProtected ? (
                        <span
                          title="Your own account and the primary Super Admin account are locked to prevent accidental lockout. Use 'View As Role' in the sidebar to test other roles."
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: '#64748b', fontSize: '0.76rem' }}
                        >
                          <Lock style={{ width: '13px', height: '13px' }} /> Protected
                        </span>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            style={{ padding: '0.35rem 0.65rem', borderRadius: '6px', background: 'rgba(59,130,246,0.18)', border: '1px solid rgba(59,130,246,0.35)', color: '#93c5fd', fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}
                          >
                            <Pencil style={{ width: '12px', height: '12px' }} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(u)}
                            style={{ padding: '0.35rem 0.7rem', borderRadius: '6px', background: 'rgba(255,255,255,0.08)', border: 'none', color: 'white', fontSize: '0.76rem', cursor: 'pointer' }}
                          >
                            {u.isActive !== false ? 'Disable' : 'Activate'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Admin User Modal */}
      {createOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '1rem' }}>
          <form autoComplete="off" onSubmit={(e) => void handleCreate(e)} style={{ background: '#1e293b', borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '460px', border: '1px solid rgba(255,255,255,0.12)' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>Create Admin User</h2>
            {createError && (
              <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', color: '#fca5a5', padding: '0.65rem 0.85rem', borderRadius: '8px', marginBottom: '0.85rem', fontSize: '0.82rem' }}>
                {createError}
              </div>
            )}
            <div style={{ display: 'grid', gap: '0.7rem' }}>
              <input
                required
                minLength={3}
                name="new-admin-username"
                autoComplete="off"
                placeholder="Username (must be unique, e.g. gpb_admin)"
                value={form.username}
                onChange={(e) => {
                  setCreateError(null);
                  setForm({ ...form, username: e.target.value });
                }}
                style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}
              />
              <input
                required
                type="email"
                name="new-admin-email"
                autoComplete="off"
                placeholder="Email"
                value={form.email}
                onChange={(e) => {
                  setCreateError(null);
                  setForm({ ...form, email: e.target.value });
                }}
                style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}
              />
              <input
                required
                minLength={6}
                type="password"
                name="new-admin-password"
                autoComplete="new-password"
                placeholder="Password (min 6 chars)"
                value={form.password}
                onChange={(e) => {
                  setCreateError(null);
                  setForm({ ...form, password: e.target.value });
                }}
                style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}
              />
              <select
                value={form.role}
                onChange={(e) => {
                  setCreateError(null);
                  setForm({ ...form, role: e.target.value as AdminRole });
                }}
                style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}
              >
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
                        onChange={(e) => {
                          setCreateError(null);
                          setForm((prev) => ({
                            ...prev,
                            assignedInstitutionIds: e.target.checked
                              ? [...prev.assignedInstitutionIds, inst._id]
                              : prev.assignedInstitutionIds.filter((x) => x !== inst._id),
                          }));
                        }}
                      />
                      <span>{inst.name} ({inst.shortName})</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button
                type="button"
                onClick={() => {
                  setCreateError(null);
                  setCreateOpen(false);
                }}
                style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.7 : 1 }}
              >
                {isSubmitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Role & Campuses Modal */}
      {editingUser && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '1rem' }}>
          <form onSubmit={(e) => void handleSaveEdit(e)} style={{ background: '#1e293b', borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '460px', border: '1px solid rgba(255,255,255,0.12)' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>
              Edit Permissions — {editingUser.username}
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '1rem' }}>
              {editingUser.email}
            </p>
            {editError && (
              <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', color: '#fca5a5', padding: '0.65rem 0.85rem', borderRadius: '8px', marginBottom: '0.85rem', fontSize: '0.82rem' }}>
                {editError}
              </div>
            )}
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.3rem' }}>
                  Role
                </label>
                <select
                  value={editForm.role}
                  onChange={(e) => {
                    setEditError(null);
                    setEditForm({ ...editForm, role: e.target.value as AdminRole });
                  }}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}
                >
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  <option value="INSTITUTION_ADMIN">INSTITUTION_ADMIN</option>
                  <option value="CONTENT_EDITOR">CONTENT_EDITOR</option>
                </select>
              </div>
              {editForm.role !== 'SUPER_ADMIN' && (
                <div style={{ background: '#0f172a', padding: '0.65rem', borderRadius: '8px', fontSize: '0.82rem' }}>
                  <div style={{ color: '#94a3b8', marginBottom: '0.35rem' }}>Assigned Institutions:</div>
                  {institutions.map((inst) => (
                    <label key={inst._id} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.25rem' }}>
                      <input
                        type="checkbox"
                        checked={editForm.assignedInstitutionIds.includes(inst._id)}
                        onChange={(e) => {
                          setEditError(null);
                          setEditForm((prev) => ({
                            ...prev,
                            assignedInstitutionIds: e.target.checked
                              ? [...prev.assignedInstitutionIds, inst._id]
                              : prev.assignedInstitutionIds.filter((x) => x !== inst._id),
                          }));
                        }}
                      />
                      <span>{inst.name} ({inst.shortName})</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button
                type="button"
                onClick={() => {
                  setEditError(null);
                  setEditingUser(null);
                }}
                style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.7 : 1 }}
              >
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
