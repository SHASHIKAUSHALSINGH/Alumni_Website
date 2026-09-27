"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  Check,
  X,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Eye,
  AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { adminApi } from '@/lib/api';

interface Alumni {
  _id: string;
  name: string;
  email: string;
  phone: string;
  batch: string;
  department: string;
  role: string;
  company: string;
  location: string;
  linkedin: string;
  bio: string;
  photo: string;
  status: string;
  submittedAt: string;
}

interface Stats {
  totalApproved: number;
  totalPending: number;
  totalRejected: number;
  total: number;
}

type FilterStatus = 'all' | 'pending' | 'approved' | 'rejected';

const ITEMS_PER_PAGE = 10;

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [allAlumni, setAllAlumni] = useState<Alumni[]>([]);
  const [filteredAlumni, setFilteredAlumni] = useState<Alumni[]>([]);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('pending');
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Reject Modal
  const [rejectModal, setRejectModal] = useState<{ show: boolean; alumniId: string; name: string }>({
    show: false, alumniId: '', name: ''
  });
  const [rejectReason, setRejectReason] = useState('');

  // Edit Modal
  const [editModal, setEditModal] = useState<{ show: boolean; alumni: Alumni | null }>({
    show: false, alumni: null
  });
  const [editForm, setEditForm] = useState<Partial<Alumni>>({});

  // Delete Modal
  const [deleteModal, setDeleteModal] = useState<{ show: boolean; alumniId: string; name: string }>({
    show: false, alumniId: '', name: ''
  });

  // Detail Modal
  const [detailModal, setDetailModal] = useState<{ show: boolean; alumni: Alumni | null }>({
    show: false, alumni: null
  });

  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    fetchData(token);
  }, [router]);

  const fetchData = async (token: string) => {
    try {
      const [statsRes, allAlumniRes] = await Promise.all([
        adminApi.getStats(token),
        adminApi.getAll(token, { limit: 'all' })
      ]);
      setStats(statsRes.data);
      const list = allAlumniRes.data || [];
      setAllAlumni(list);
      setFilteredAlumni(list.filter((a: Alumni) => a.status === 'pending'));
    } catch (error) {
      console.error('Error fetching data:', error);
      localStorage.removeItem('adminToken');
      localStorage.removeItem('adminUser');
      router.push('/admin-portal-2025');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterChange = (status: FilterStatus) => {
    setFilterStatus(status);
    setCurrentPage(1);
    if (status === 'all') {
      setFilteredAlumni(allAlumni);
    } else {
      setFilteredAlumni(allAlumni.filter(a => a.status === status));
    }
  };

  // Pagination
  const totalPages = Math.ceil(filteredAlumni.length / ITEMS_PER_PAGE);
  const paginatedAlumni = filteredAlumni.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleApprove = async (id: string) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;

    setActionLoading(id);
    try {
      await adminApi.approve(id, token);
      const updatedAll = allAlumni.map(a =>
        a._id === id ? { ...a, status: 'approved' } : a
      );
      setAllAlumni(updatedAll);

      if (filterStatus === 'pending') {
        setFilteredAlumni(prev => prev.filter(a => a._id !== id));
      } else if (filterStatus === 'all') {
        setFilteredAlumni(updatedAll);
      }

      if (stats) {
        setStats({
          ...stats,
          totalApproved: stats.totalApproved + 1,
          totalPending: Math.max(0, stats.totalPending - 1)
        });
      }
    } catch (error) {
      console.error('Error approving:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    const token = localStorage.getItem('adminToken');
    if (!token || !rejectModal.alumniId) return;

    setActionLoading(rejectModal.alumniId);
    try {
      await adminApi.reject(rejectModal.alumniId, rejectReason, token);
      const updatedAll = allAlumni.map(a =>
        a._id === rejectModal.alumniId ? { ...a, status: 'rejected' } : a
      );
      setAllAlumni(updatedAll);

      if (filterStatus === 'pending') {
        setFilteredAlumni(prev => prev.filter(a => a._id !== rejectModal.alumniId));
      } else if (filterStatus === 'all') {
        setFilteredAlumni(updatedAll);
      }

      if (stats) {
        setStats({
          ...stats,
          totalRejected: stats.totalRejected + 1,
          totalPending: Math.max(0, stats.totalPending - 1)
        });
      }
      setRejectModal({ show: false, alumniId: '', name: '' });
      setRejectReason('');
    } catch (error) {
      console.error('Error rejecting:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleEdit = async () => {
    const token = localStorage.getItem('adminToken');
    if (!token || !editModal.alumni) return;

    setActionLoading(editModal.alumni._id);
    try {
      await adminApi.update(editModal.alumni._id, editForm, token);
      const updatedAll = allAlumni.map(a =>
        a._id === editModal.alumni!._id ? { ...a, ...editForm } : a
      );
      setAllAlumni(updatedAll);
      // Re-filter
      if (filterStatus === 'all') {
        setFilteredAlumni(updatedAll);
      } else {
        setFilteredAlumni(updatedAll.filter(a => a.status === filterStatus));
      }
      setEditModal({ show: false, alumni: null });
      setEditForm({});
    } catch (error) {
      console.error('Error updating:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async () => {
    const token = localStorage.getItem('adminToken');
    if (!token || !deleteModal.alumniId) return;

    setActionLoading(deleteModal.alumniId);
    try {
      await adminApi.delete(deleteModal.alumniId, token);
      const deletedAlumni = allAlumni.find(a => a._id === deleteModal.alumniId);
      const updatedAll = allAlumni.filter(a => a._id !== deleteModal.alumniId);
      setAllAlumni(updatedAll);
      setFilteredAlumni(prev => prev.filter(a => a._id !== deleteModal.alumniId));

      if (stats && deletedAlumni) {
        const newStats = { ...stats, total: Math.max(0, stats.total - 1) };
        if (deletedAlumni.status === 'approved') newStats.totalApproved = Math.max(0, newStats.totalApproved - 1);
        if (deletedAlumni.status === 'pending') newStats.totalPending = Math.max(0, newStats.totalPending - 1);
        if (deletedAlumni.status === 'rejected') newStats.totalRejected = Math.max(0, newStats.totalRejected - 1);
        setStats(newStats);
      }
      setDeleteModal({ show: false, alumniId: '', name: '' });
    } catch (error) {
      console.error('Error deleting:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const openEditModal = (alumni: Alumni) => {
    setEditForm({
      name: alumni.name,
      email: alumni.email,
      phone: alumni.phone,
      batch: alumni.batch,
      department: alumni.department,
      role: alumni.role,
      company: alumni.company,
      location: alumni.location,
      linkedin: alumni.linkedin,
      bio: alumni.bio,
    });
    setEditModal({ show: true, alumni });
  };

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <Loader2 style={{ width: '3rem', height: '3rem', color: '#3b82f6', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  const statsCards = [
    { key: 'all' as FilterStatus, label: 'Total Alumni', value: stats?.total || 0, icon: Users, colors: { bg: '#1e40af', activeBg: '#1e40af', iconBg: '#2563eb', iconColor: '#93c5fd', border: '#3b82f6' } },
    { key: 'pending' as FilterStatus, label: 'Pending', value: stats?.totalPending || 0, icon: Clock, colors: { bg: '#854d0e', activeBg: '#854d0e', iconBg: '#a16207', iconColor: '#fde047', border: '#ca8a04' } },
    { key: 'approved' as FilterStatus, label: 'Approved', value: stats?.totalApproved || 0, icon: CheckCircle, colors: { bg: '#166534', activeBg: '#166534', iconBg: '#15803d', iconColor: '#86efac', border: '#16a34a' } },
    { key: 'rejected' as FilterStatus, label: 'Rejected', value: stats?.totalRejected || 0, icon: XCircle, colors: { bg: '#991b1b', activeBg: '#991b1b', iconBg: '#b91c1c', iconColor: '#fca5a5', border: '#dc2626' } },
  ];

  const getStatusBadge = (status: string) => {
    const map: Record<string, { bg: string; color: string }> = {
      approved: { bg: '#166534', color: '#86efac' },
      pending: { bg: '#854d0e', color: '#fde047' },
      rejected: { bg: '#991b1b', color: '#fca5a5' },
    };
    const s = map[status] || { bg: '#374151', color: '#9ca3af' };
    return (
      <span style={{
        padding: '0.2rem 0.6rem',
        borderRadius: '9999px',
        fontSize: '0.7rem',
        fontWeight: '600',
        backgroundColor: s.bg,
        color: s.color,
        textTransform: 'capitalize',
      }}>
        {status}
      </span>
    );
  };

  return (
    <div style={{ padding: '1.5rem 2rem' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ color: 'white', fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.25rem' }}>
          Dashboard
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.875rem' }}>
          Manage alumni submissions and review profiles
        </p>
      </div>

      {/* Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginBottom: '1.5rem'
      }}>
        {statsCards.map((card, i) => {
          const isActive = filterStatus === card.key;
          const Icon = card.icon;
          return (
            <motion.div
              key={card.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              onClick={() => handleFilterChange(card.key)}
              style={{
                background: isActive
                  ? `linear-gradient(135deg, ${card.colors.bg}, ${card.colors.activeBg}dd)`
                  : 'rgba(30, 41, 59, 0.5)',
                backdropFilter: 'blur(12px)',
                borderRadius: '14px',
                padding: '1.25rem',
                border: isActive ? `1.5px solid ${card.colors.border}` : '1px solid rgba(255,255,255,0.06)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                transform: isActive ? 'scale(1.02)' : 'scale(1)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  backgroundColor: card.colors.iconBg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Icon style={{ width: '22px', height: '22px', color: card.colors.iconColor }} />
                </div>
                <div>
                  <p style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '2px' }}>{card.label}</p>
                  <p style={{ color: 'white', fontSize: '1.5rem', fontWeight: '700', lineHeight: 1 }}>
                    {card.value}
                  </p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Alumni Table */}
      <div style={{
        background: 'rgba(30, 41, 59, 0.5)',
        backdropFilter: 'blur(12px)',
        borderRadius: '14px',
        border: '1px solid rgba(255,255,255,0.06)',
        overflow: 'hidden',
      }}>
        {/* Table Header */}
        <div style={{
          padding: '1rem 1.5rem',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div>
            <h2 style={{ color: 'white', fontSize: '1rem', fontWeight: '600' }}>
              {filterStatus === 'all' ? 'All Alumni' :
                filterStatus === 'pending' ? 'Pending Submissions' :
                  filterStatus === 'approved' ? 'Approved Alumni' : 'Rejected Submissions'}
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.8rem', marginTop: '2px' }}>
              {filteredAlumni.length} {filteredAlumni.length === 1 ? 'record' : 'records'} found
            </p>
          </div>
        </div>

        {/* Table */}
        {filteredAlumni.length === 0 ? (
          <div style={{
            padding: '4rem 2rem',
            textAlign: 'center',
          }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: 'rgba(100,116,139,0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem',
            }}>
              <CheckCircle style={{ width: '28px', height: '28px', color: '#64748b' }} />
            </div>
            <p style={{ color: '#94a3b8', fontSize: '0.95rem', fontWeight: '500' }}>
              No {filterStatus === 'all' ? '' : filterStatus} alumni found
            </p>
            <p style={{ color: '#475569', fontSize: '0.8rem', marginTop: '0.25rem' }}>
              {filterStatus === 'pending' ? 'All submissions have been reviewed' : 'Try selecting a different filter'}
            </p>
          </div>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: 'rgba(255,255,255,0.03)' }}>
                    {['Name', 'Email', 'Batch', 'Department', 'Status', 'Submitted', 'Actions'].map(h => (
                      <th key={h} style={{
                        padding: '0.7rem 1rem',
                        textAlign: h === 'Actions' ? 'center' : 'left',
                        color: '#64748b',
                        fontSize: '0.7rem',
                        fontWeight: '600',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paginatedAlumni.map((alumni, idx) => (
                    <motion.tr
                      key={alumni._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: idx * 0.03 }}
                      style={{
                        borderBottom: '1px solid rgba(255,255,255,0.04)',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          {alumni.photo ? (
                            <img src={alumni.photo} alt={alumni.name} style={{
                              width: '32px', height: '32px', borderRadius: '8px', objectFit: 'cover',
                            }} />
                          ) : (
                            <div style={{
                              width: '32px', height: '32px', borderRadius: '8px',
                              background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              color: 'white', fontSize: '0.75rem', fontWeight: '600',
                            }}>
                              {alumni.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <span style={{ color: 'white', fontSize: '0.85rem', fontWeight: '500' }}>{alumni.name}</span>
                        </div>
                      </td>
                      <td style={{ padding: '0.85rem 1rem', color: '#94a3b8', fontSize: '0.8rem' }}>{alumni.email}</td>
                      <td style={{ padding: '0.85rem 1rem', color: '#94a3b8', fontSize: '0.8rem' }}>{alumni.batch}</td>
                      <td style={{ padding: '0.85rem 1rem', color: '#94a3b8', fontSize: '0.8rem' }}>{alumni.department}</td>
                      <td style={{ padding: '0.85rem 1rem' }}>{getStatusBadge(alumni.status)}</td>
                      <td style={{ padding: '0.85rem 1rem', color: '#94a3b8', fontSize: '0.8rem' }}>
                        {alumni.submittedAt || (alumni as any).createdAt
                          ? new Date(alumni.submittedAt || (alumni as any).createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit', month: 'short', year: 'numeric'
                            })
                          : 'N/A'}
                      </td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'center' }}>
                          {/* View */}
                          <button
                            onClick={() => setDetailModal({ show: true, alumni })}
                            title="View Details"
                            style={{
                              padding: '6px', backgroundColor: 'rgba(59,130,246,0.15)',
                              border: 'none', borderRadius: '6px', cursor: 'pointer',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}
                          >
                            <Eye style={{ width: '14px', height: '14px', color: '#60a5fa' }} />
                          </button>

                          {/* Approve (only for pending) */}
                          {alumni.status === 'pending' && (
                            <button
                              onClick={() => handleApprove(alumni._id)}
                              disabled={actionLoading === alumni._id}
                              title="Approve"
                              style={{
                                padding: '6px', backgroundColor: 'rgba(22,101,52,0.3)',
                                border: 'none', borderRadius: '6px', cursor: 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                              }}
                            >
                              {actionLoading === alumni._id ? (
                                <Loader2 style={{ width: '14px', height: '14px', color: '#86efac', animation: 'spin 1s linear infinite' }} />
                              ) : (
                                <Check style={{ width: '14px', height: '14px', color: '#86efac' }} />
                              )}
                            </button>
                          )}

                          {/* Reject (only for pending) */}
                          {alumni.status === 'pending' && (
                            <button
                              onClick={() => setRejectModal({ show: true, alumniId: alumni._id, name: alumni.name })}
                              disabled={actionLoading === alumni._id}
                              title="Reject"
                              style={{
                                padding: '6px', backgroundColor: 'rgba(153,27,27,0.3)',
                                border: 'none', borderRadius: '6px', cursor: 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                              }}
                            >
                              <X style={{ width: '14px', height: '14px', color: '#fca5a5' }} />
                            </button>
                          )}

                          {/* Edit */}
                          <button
                            onClick={() => openEditModal(alumni)}
                            title="Edit"
                            style={{
                              padding: '6px', backgroundColor: 'rgba(234,179,8,0.15)',
                              border: 'none', borderRadius: '6px', cursor: 'pointer',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}
                          >
                            <Pencil style={{ width: '14px', height: '14px', color: '#fbbf24' }} />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => setDeleteModal({ show: true, alumniId: alumni._id, name: alumni.name })}
                            title="Delete"
                            style={{
                              padding: '6px', backgroundColor: 'rgba(239,68,68,0.15)',
                              border: 'none', borderRadius: '6px', cursor: 'pointer',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}
                          >
                            <Trash2 style={{ width: '14px', height: '14px', color: '#f87171' }} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{
                padding: '1rem 1.5rem',
                borderTop: '1px solid rgba(255,255,255,0.04)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
                <p style={{ color: '#64748b', fontSize: '0.8rem' }}>
                  Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredAlumni.length)} of {filteredAlumni.length}
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    style={{
                      padding: '6px 10px',
                      backgroundColor: currentPage === 1 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: '8px',
                      cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                      color: currentPage === 1 ? '#475569' : '#94a3b8',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <ChevronLeft style={{ width: '16px', height: '16px' }} />
                  </button>

                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let page: number;
                    if (totalPages <= 5) {
                      page = i + 1;
                    } else if (currentPage <= 3) {
                      page = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      page = totalPages - 4 + i;
                    } else {
                      page = currentPage - 2 + i;
                    }
                    return (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        style={{
                          padding: '6px 12px',
                          backgroundColor: currentPage === page
                            ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)'
                            : 'rgba(255,255,255,0.03)',
                          background: currentPage === page
                            ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)'
                            : 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(255,255,255,0.08)',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          color: currentPage === page ? 'white' : '#94a3b8',
                          fontSize: '0.8rem',
                          fontWeight: currentPage === page ? '600' : '400',
                        }}
                      >
                        {page}
                      </button>
                    );
                  })}

                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    style={{
                      padding: '6px 10px',
                      backgroundColor: currentPage === totalPages ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: '8px',
                      cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                      color: currentPage === totalPages ? '#475569' : '#94a3b8',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <ChevronRight style={{ width: '16px', height: '16px' }} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ========== MODALS ========== */}

      {/* Reject Modal */}
      <AnimatePresence>
        {rejectModal.show && (
          <div style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '1rem', zIndex: 100,
          }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              style={{
                backgroundColor: '#1e293b', borderRadius: '16px', padding: '1.5rem',
                width: '100%', maxWidth: '420px', border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <h3 style={{ color: 'white', fontSize: '1.1rem', fontWeight: '600', marginBottom: '1rem' }}>
                Reject {rejectModal.name}?
              </h3>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Enter reason for rejection..."
                rows={4}
                style={{
                  width: '100%', padding: '0.75rem', backgroundColor: '#0f172a',
                  border: `1px solid ${rejectReason.length > 0 && rejectReason.length < 10 ? '#ef4444' : 'rgba(255,255,255,0.1)'}`,
                  borderRadius: '10px', color: 'white', fontSize: '0.875rem',
                  resize: 'none', marginBottom: '0.5rem', boxSizing: 'border-box',
                  outline: 'none',
                }}
              />
              <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: rejectReason.length < 10 ? '#ef4444' : '#10b981' }}>
                  {rejectReason.length < 10 ? '⚠️ Min 10 characters' : '✓ Valid reason'}
                </span>
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{rejectReason.length}/10</span>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => { setRejectModal({ show: false, alumniId: '', name: '' }); setRejectReason(''); }}
                  style={{
                    padding: '0.5rem 1rem', backgroundColor: 'transparent',
                    border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px',
                    color: '#94a3b8', cursor: 'pointer', fontSize: '0.85rem',
                  }}
                >Cancel</button>
                <button
                  onClick={handleReject}
                  disabled={rejectReason.length < 10 || actionLoading === rejectModal.alumniId}
                  style={{
                    padding: '0.5rem 1rem',
                    backgroundColor: rejectReason.length < 10 ? '#374151' : '#dc2626',
                    border: 'none', borderRadius: '8px', color: 'white',
                    cursor: rejectReason.length < 10 ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem',
                  }}
                >
                  {actionLoading === rejectModal.alumniId && (
                    <Loader2 style={{ width: '14px', height: '14px', animation: 'spin 1s linear infinite' }} />
                  )}
                  Reject
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Modal */}
      <AnimatePresence>
        {editModal.show && editModal.alumni && (
          <div style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '1rem', zIndex: 100,
          }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              style={{
                backgroundColor: '#1e293b', borderRadius: '16px', padding: '1.5rem',
                width: '100%', maxWidth: '520px', maxHeight: '85vh', overflowY: 'auto',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <h3 style={{ color: 'white', fontSize: '1.1rem', fontWeight: '600', marginBottom: '1.25rem' }}>
                Edit Alumni - {editModal.alumni.name}
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                {[
                  { key: 'name', label: 'Full Name', full: true },
                  { key: 'email', label: 'Email', full: true },
                  { key: 'phone', label: 'Phone' },
                  { key: 'batch', label: 'Batch' },
                  { key: 'department', label: 'Department' },
                  { key: 'role', label: 'Role/Designation' },
                  { key: 'company', label: 'Company' },
                  { key: 'location', label: 'Location' },
                  { key: 'linkedin', label: 'LinkedIn URL', full: true },
                  { key: 'bio', label: 'Bio', full: true, textarea: true },
                ].map(field => (
                  <div key={field.key} style={{ gridColumn: field.full ? '1 / -1' : undefined }}>
                    <label style={{
                      display: 'block', fontSize: '0.75rem', fontWeight: '500',
                      color: '#94a3b8', marginBottom: '0.3rem',
                    }}>{field.label}</label>
                    {field.textarea ? (
                      <textarea
                        value={(editForm as Record<string, string>)[field.key] || ''}
                        onChange={(e) => setEditForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                        rows={3}
                        style={{
                          width: '100%', padding: '0.6rem 0.75rem', backgroundColor: '#0f172a',
                          border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px',
                          color: 'white', fontSize: '0.85rem', resize: 'none',
                          boxSizing: 'border-box', outline: 'none',
                        }}
                      />
                    ) : (
                      <input
                        type="text"
                        value={(editForm as Record<string, string>)[field.key] || ''}
                        onChange={(e) => setEditForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                        style={{
                          width: '100%', padding: '0.6rem 0.75rem', backgroundColor: '#0f172a',
                          border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px',
                          color: 'white', fontSize: '0.85rem',
                          boxSizing: 'border-box', outline: 'none',
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button
                  onClick={() => { setEditModal({ show: false, alumni: null }); setEditForm({}); }}
                  style={{
                    padding: '0.5rem 1rem', backgroundColor: 'transparent',
                    border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px',
                    color: '#94a3b8', cursor: 'pointer', fontSize: '0.85rem',
                  }}
                >Cancel</button>
                <button
                  onClick={handleEdit}
                  disabled={actionLoading === editModal.alumni._id}
                  style={{
                    padding: '0.5rem 1.25rem',
                    background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                    border: 'none', borderRadius: '8px', color: 'white',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem',
                    fontSize: '0.85rem', fontWeight: '500',
                  }}
                >
                  {actionLoading === editModal.alumni._id && (
                    <Loader2 style={{ width: '14px', height: '14px', animation: 'spin 1s linear infinite' }} />
                  )}
                  Save Changes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteModal.show && (
          <div style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '1rem', zIndex: 100,
          }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              style={{
                backgroundColor: '#1e293b', borderRadius: '16px', padding: '1.5rem',
                width: '100%', maxWidth: '400px', textAlign: 'center',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <div style={{
                width: '56px', height: '56px', borderRadius: '50%',
                backgroundColor: 'rgba(239,68,68,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 1rem',
              }}>
                <AlertTriangle style={{ width: '28px', height: '28px', color: '#f87171' }} />
              </div>
              <h3 style={{ color: 'white', fontSize: '1.1rem', fontWeight: '600', marginBottom: '0.5rem' }}>
                Delete Alumni?
              </h3>
              <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                Are you sure you want to delete <strong style={{ color: 'white' }}>{deleteModal.name}</strong>? This action cannot be undone.
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                <button
                  onClick={() => setDeleteModal({ show: false, alumniId: '', name: '' })}
                  style={{
                    padding: '0.6rem 1.25rem', backgroundColor: 'transparent',
                    border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px',
                    color: '#94a3b8', cursor: 'pointer', fontSize: '0.85rem',
                  }}
                >Cancel</button>
                <button
                  onClick={handleDelete}
                  disabled={actionLoading === deleteModal.alumniId}
                  style={{
                    padding: '0.6rem 1.25rem', backgroundColor: '#dc2626',
                    border: 'none', borderRadius: '8px', color: 'white',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem',
                    fontSize: '0.85rem', fontWeight: '500',
                  }}
                >
                  {actionLoading === deleteModal.alumniId && (
                    <Loader2 style={{ width: '14px', height: '14px', animation: 'spin 1s linear infinite' }} />
                  )}
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Detail View Modal */}
      <AnimatePresence>
        {detailModal.show && detailModal.alumni && (
          <div style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '1rem', zIndex: 100,
          }}
            onClick={() => setDetailModal({ show: false, alumni: null })}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: '#1e293b', borderRadius: '16px', padding: '1.75rem',
                width: '100%', maxWidth: '500px', maxHeight: '80vh', overflowY: 'auto',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              {/* Profile Header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
                {detailModal.alumni.photo ? (
                  <img src={detailModal.alumni.photo} alt={detailModal.alumni.name} style={{
                    width: '64px', height: '64px', borderRadius: '16px', objectFit: 'cover',
                  }} />
                ) : (
                  <div style={{
                    width: '64px', height: '64px', borderRadius: '16px',
                    background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'white', fontSize: '1.5rem', fontWeight: '700',
                  }}>
                    {detailModal.alumni.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 style={{ color: 'white', fontSize: '1.2rem', fontWeight: '600' }}>
                    {detailModal.alumni.name}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
                    {getStatusBadge(detailModal.alumni.status)}
                    <span style={{ color: '#64748b', fontSize: '0.75rem' }}>
                      Batch {detailModal.alumni.batch}
                    </span>
                  </div>
                </div>
              </div>

              {/* Details Grid */}
              <div style={{
                display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem',
                backgroundColor: '#0f172a', borderRadius: '12px', padding: '1rem',
              }}>
                {[
                  { label: 'Email', value: detailModal.alumni.email },
                  { label: 'Phone', value: detailModal.alumni.phone },
                  { label: 'Department', value: detailModal.alumni.department },
                  { label: 'Batch', value: detailModal.alumni.batch },
                  { label: 'Company', value: detailModal.alumni.company },
                  { label: 'Role', value: detailModal.alumni.role },
                  { label: 'Location', value: detailModal.alumni.location },
                  { label: 'Submitted', value: new Date(detailModal.alumni.submittedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) },
                ].filter(d => d.value).map(detail => (
                  <div key={detail.label}>
                    <p style={{ color: '#64748b', fontSize: '0.7rem', fontWeight: '600', textTransform: 'uppercase', marginBottom: '2px' }}>
                      {detail.label}
                    </p>
                    <p style={{ color: '#e2e8f0', fontSize: '0.85rem' }}>{detail.value}</p>
                  </div>
                ))}
              </div>

              {detailModal.alumni.linkedin && (
                <div style={{ marginTop: '0.75rem' }}>
                  <a href={detailModal.alumni.linkedin} target="_blank" rel="noopener noreferrer"
                    style={{
                      color: '#60a5fa', fontSize: '0.85rem', textDecoration: 'none',
                    }}
                  >
                    🔗 View LinkedIn Profile
                  </a>
                </div>
              )}

              {detailModal.alumni.bio && (
                <div style={{ marginTop: '0.75rem' }}>
                  <p style={{ color: '#64748b', fontSize: '0.7rem', fontWeight: '600', textTransform: 'uppercase', marginBottom: '4px' }}>Bio</p>
                  <p style={{ color: '#cbd5e1', fontSize: '0.85rem', lineHeight: 1.5 }}>{detailModal.alumni.bio}</p>
                </div>
              )}

              <button
                onClick={() => setDetailModal({ show: false, alumni: null })}
                style={{
                  marginTop: '1.25rem', width: '100%', padding: '0.6rem',
                  backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', fontSize: '0.85rem',
                }}
              >Close</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style jsx global>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
