"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Users, 
  Clock, 
  CheckCircle, 
  XCircle, 
  LogOut, 
  Loader2,
  Check,
  X
} from 'lucide-react';
import { motion } from 'framer-motion';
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

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [allAlumni, setAllAlumni] = useState<Alumni[]>([]);
  const [filteredAlumni, setFilteredAlumni] = useState<Alumni[]>([]);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('pending');
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [rejectModal, setRejectModal] = useState<{ show: boolean; alumniId: string; name: string }>({
    show: false,
    alumniId: '',
    name: ''
  });
  const [rejectReason, setRejectReason] = useState('');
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
        adminApi.getAll(token) // Fetch all alumni
      ]);
      setStats(statsRes.data);
      setAllAlumni(allAlumniRes.data);
      // Initially show pending
      setFilteredAlumni(allAlumniRes.data.filter((a: Alumni) => a.status === 'pending'));
    } catch (error) {
      console.error('Error fetching data:', error);
      // If token is invalid, redirect to login
      localStorage.removeItem('adminToken');
      localStorage.removeItem('adminUser');
      router.push('/admin-portal-2025');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterChange = (status: FilterStatus) => {
    setFilterStatus(status);
    if (status === 'all') {
      setFilteredAlumni(allAlumni);
    } else {
      setFilteredAlumni(allAlumni.filter(a => a.status === status));
    }
  };

  const handleApprove = async (id: string) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;

    setActionLoading(id);
    try {
      await adminApi.approve(id, token);
      // Update local state
      setAllAlumni(prev => prev.map(a => 
        a._id === id ? { ...a, status: 'approved' } : a
      ));
      // Update filtered list
      if (filterStatus === 'pending') {
        setFilteredAlumni(prev => prev.filter(a => a._id !== id));
      } else if (filterStatus === 'all') {
        setFilteredAlumni(prev => prev.map(a => 
          a._id === id ? { ...a, status: 'approved' } : a
        ));
      }
      // Update stats
      if (stats) {
        setStats({
          ...stats,
          totalApproved: stats.totalApproved + 1,
          totalPending: stats.totalPending - 1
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
      // Update local state
      setAllAlumni(prev => prev.map(a => 
        a._id === rejectModal.alumniId ? { ...a, status: 'rejected' } : a
      ));
      // Update filtered list
      if (filterStatus === 'pending') {
        setFilteredAlumni(prev => prev.filter(a => a._id !== rejectModal.alumniId));
      } else if (filterStatus === 'all') {
        setFilteredAlumni(prev => prev.map(a => 
          a._id === rejectModal.alumniId ? { ...a, status: 'rejected' } : a
        ));
      }
      // Update stats
      if (stats) {
        setStats({
          ...stats,
          totalRejected: stats.totalRejected + 1,
          totalPending: stats.totalPending - 1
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

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    router.push('/admin-portal-2025');
  };

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: '#111827',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <Loader2 style={{ width: '3rem', height: '3rem', color: '#3b82f6', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  const getStatusLabel = () => {
    switch (filterStatus) {
      case 'all': return 'All Alumni';
      case 'pending': return 'Pending Submissions';
      case 'approved': return 'Approved Alumni';
      case 'rejected': return 'Rejected Submissions';
      default: return 'Alumni List';
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#111827' }}>
      {/* Header */}
      <header style={{
        backgroundColor: '#1f2937',
        borderBottom: '1px solid #374151',
        padding: '1rem 2rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h1 style={{ color: 'white', fontSize: '1.5rem', fontWeight: '600' }}>
          Admin Dashboard
        </h1>
        <button
          onClick={handleLogout}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            backgroundColor: 'transparent',
            border: '1px solid #4b5563',
            borderRadius: '0.5rem',
            color: '#d1d5db',
            cursor: 'pointer',
            fontSize: '0.875rem'
          }}
        >
          <LogOut style={{ width: '1rem', height: '1rem' }} />
          Logout
        </button>
      </header>

      {/* Main Content */}
      <main style={{ padding: '2rem' }}>
        {/* Stats Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1.5rem',
          marginBottom: '2rem'
        }}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => handleFilterChange('all')}
            style={{
              backgroundColor: filterStatus === 'all' ? '#1e40af' : '#1f2937',
              borderRadius: '0.75rem',
              padding: '1.5rem',
              border: filterStatus === 'all' ? '2px solid #3b82f6' : '1px solid #374151',
              cursor: 'pointer',
              transition: 'all 0.2s',
              transform: filterStatus === 'all' ? 'scale(1.02)' : 'scale(1)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '0.5rem',
                backgroundColor: filterStatus === 'all' ? '#2563eb' : '#1e40af',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Users style={{ width: '24px', height: '24px', color: '#93c5fd' }} />
              </div>
              <div>
                <p style={{ color: '#9ca3af', fontSize: '0.875rem' }}>Total Alumni</p>
                <p style={{ color: 'white', fontSize: '1.75rem', fontWeight: '700' }}>
                  {stats?.total || 0}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            onClick={() => handleFilterChange('pending')}
            style={{
              backgroundColor: filterStatus === 'pending' ? '#854d0e' : '#1f2937',
              borderRadius: '0.75rem',
              padding: '1.5rem',
              border: filterStatus === 'pending' ? '2px solid #ca8a04' : '1px solid #374151',
              cursor: 'pointer',
              transition: 'all 0.2s',
              transform: filterStatus === 'pending' ? 'scale(1.02)' : 'scale(1)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '0.5rem',
                backgroundColor: filterStatus === 'pending' ? '#a16207' : '#854d0e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Clock style={{ width: '24px', height: '24px', color: '#fde047' }} />
              </div>
              <div>
                <p style={{ color: '#9ca3af', fontSize: '0.875rem' }}>Pending</p>
                <p style={{ color: 'white', fontSize: '1.75rem', fontWeight: '700' }}>
                  {stats?.totalPending || 0}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            onClick={() => handleFilterChange('approved')}
            style={{
              backgroundColor: filterStatus === 'approved' ? '#166534' : '#1f2937',
              borderRadius: '0.75rem',
              padding: '1.5rem',
              border: filterStatus === 'approved' ? '2px solid #16a34a' : '1px solid #374151',
              cursor: 'pointer',
              transition: 'all 0.2s',
              transform: filterStatus === 'approved' ? 'scale(1.02)' : 'scale(1)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '0.5rem',
                backgroundColor: filterStatus === 'approved' ? '#15803d' : '#166534',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <CheckCircle style={{ width: '24px', height: '24px', color: '#86efac' }} />
              </div>
              <div>
                <p style={{ color: '#9ca3af', fontSize: '0.875rem' }}>Approved</p>
                <p style={{ color: 'white', fontSize: '1.75rem', fontWeight: '700' }}>
                  {stats?.totalApproved || 0}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            onClick={() => handleFilterChange('rejected')}
            style={{
              backgroundColor: filterStatus === 'rejected' ? '#991b1b' : '#1f2937',
              borderRadius: '0.75rem',
              padding: '1.5rem',
              border: filterStatus === 'rejected' ? '2px solid #dc2626' : '1px solid #374151',
              cursor: 'pointer',
              transition: 'all 0.2s',
              transform: filterStatus === 'rejected' ? 'scale(1.02)' : 'scale(1)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '0.5rem',
                backgroundColor: filterStatus === 'rejected' ? '#b91c1c' : '#991b1b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <XCircle style={{ width: '24px', height: '24px', color: '#fca5a5' }} />
              </div>
              <div>
                <p style={{ color: '#9ca3af', fontSize: '0.875rem' }}>Rejected</p>
                <p style={{ color: 'white', fontSize: '1.75rem', fontWeight: '700' }}>
                  {stats?.totalRejected || 0}
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Alumni List */}
        <div style={{
          backgroundColor: '#1f2937',
          borderRadius: '0.75rem',
          border: '1px solid #374151',
          overflow: 'hidden'
        }}>
          <div style={{
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid #374151',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <h2 style={{ color: 'white', fontSize: '1.125rem', fontWeight: '600' }}>
              {getStatusLabel()} ({filteredAlumni.length})
            </h2>
            {filterStatus !== 'pending' && (
              <span style={{ 
                color: '#9ca3af', 
                fontSize: '0.875rem',
                backgroundColor: '#374151',
                padding: '0.25rem 0.75rem',
                borderRadius: '0.375rem'
              }}>
                Viewing: {filterStatus.charAt(0).toUpperCase() + filterStatus.slice(1)}
              </span>
            )}
          </div>

          {filteredAlumni.length === 0 ? (
            <div style={{
              padding: '3rem',
              textAlign: 'center',
              color: '#9ca3af'
            }}>
              <CheckCircle style={{ width: '3rem', height: '3rem', margin: '0 auto 1rem', color: '#6b7280' }} />
              <p>No {filterStatus} alumni found</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#374151' }}>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'left', color: '#d1d5db', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase' }}>Name</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'left', color: '#d1d5db', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase' }}>Email</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'left', color: '#d1d5db', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase' }}>Batch</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'left', color: '#d1d5db', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase' }}>Department</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'left', color: '#d1d5db', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase' }}>Submitted</th>
                    {(filterStatus === 'pending' || filterStatus === 'all') && (
                      <th style={{ padding: '0.75rem 1rem', textAlign: 'center', color: '#d1d5db', fontSize: '0.75rem', fontWeight: '600', textTransform: 'uppercase' }}>Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filteredAlumni.map((alumni) => (
                    <tr key={alumni._id} style={{ borderBottom: '1px solid #374151' }}>
                      <td style={{ padding: '1rem', color: 'white', fontSize: '0.875rem' }}>{alumni.name}</td>
                      <td style={{ padding: '1rem', color: '#9ca3af', fontSize: '0.875rem' }}>{alumni.email}</td>
                      <td style={{ padding: '1rem', color: '#9ca3af', fontSize: '0.875rem' }}>{alumni.batch}</td>
                      <td style={{ padding: '1rem', color: '#9ca3af', fontSize: '0.875rem' }}>{alumni.department}</td>
                      <td style={{ padding: '1rem', color: '#9ca3af', fontSize: '0.875rem' }}>
                        {new Date(alumni.submittedAt).toLocaleDateString()}
                      </td>
                      {(filterStatus === 'pending' || filterStatus === 'all') && alumni.status === 'pending' && (
                        <td style={{ padding: '1rem', textAlign: 'center' }}>
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                            <button
                              onClick={() => handleApprove(alumni._id)}
                              disabled={actionLoading === alumni._id}
                              style={{
                                padding: '0.5rem',
                                backgroundColor: '#166534',
                                border: 'none',
                                borderRadius: '0.375rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              title="Approve"
                            >
                              {actionLoading === alumni._id ? (
                                <Loader2 style={{ width: '1rem', height: '1rem', color: 'white', animation: 'spin 1s linear infinite' }} />
                              ) : (
                                <Check style={{ width: '1rem', height: '1rem', color: 'white' }} />
                              )}
                            </button>
                            <button
                              onClick={() => setRejectModal({ show: true, alumniId: alumni._id, name: alumni.name })}
                              disabled={actionLoading === alumni._id}
                              style={{
                                padding: '0.5rem',
                                backgroundColor: '#991b1b',
                                border: 'none',
                                borderRadius: '0.375rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              title="Reject"
                            >
                              <X style={{ width: '1rem', height: '1rem', color: 'white' }} />
                            </button>
                          </div>
                        </td>
                      )}
                      {(filterStatus === 'all') && alumni.status !== 'pending' && (
                        <td style={{ padding: '1rem', textAlign: 'center' }}>
                          <span style={{
                            padding: '0.25rem 0.75rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: '600',
                            backgroundColor: alumni.status === 'approved' ? '#166534' : '#991b1b',
                            color: alumni.status === 'approved' ? '#86efac' : '#fca5a5'
                          }}>
                            {alumni.status.charAt(0).toUpperCase() + alumni.status.slice(1)}
                          </span>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Reject Modal */}
      {rejectModal.show && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          zIndex: 50
        }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              backgroundColor: '#1f2937',
              borderRadius: '0.75rem',
              padding: '1.5rem',
              width: '100%',
              maxWidth: '400px'
            }}
          >
            <h3 style={{ color: 'white', fontSize: '1.125rem', fontWeight: '600', marginBottom: '1rem' }}>
              Reject {rejectModal.name}?
            </h3>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter reason for rejection..."
              rows={4}
              style={{
                width: '100%',
                padding: '0.75rem',
                backgroundColor: '#374151',
                border: `1px solid ${rejectReason.length > 0 && rejectReason.length < 10 ? '#ef4444' : '#4b5563'}`,
                borderRadius: '0.5rem',
                color: 'white',
                fontSize: '0.875rem',
                resize: 'none',
                marginBottom: '0.5rem',
                boxSizing: 'border-box'
              }}
            />
            <div style={{ 
              marginBottom: '1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span style={{ 
                fontSize: '0.75rem',
                color: rejectReason.length < 10 ? '#ef4444' : '#10b981'
              }}>
                {rejectReason.length < 10 ? (
                  <>⚠️ Minimum 10 characters required</>
                ) : (
                  <>✓ Valid reason</>
                )}
              </span>
              <span style={{ 
                fontSize: '0.75rem',
                color: '#9ca3af'
              }}>
                {rejectReason.length}/10
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setRejectModal({ show: false, alumniId: '', name: '' });
                  setRejectReason('');
                }}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: 'transparent',
                  border: '1px solid #4b5563',
                  borderRadius: '0.5rem',
                  color: '#d1d5db',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={rejectReason.length < 10 || actionLoading === rejectModal.alumniId}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: rejectReason.length < 10 ? '#4b5563' : '#dc2626',
                  border: 'none',
                  borderRadius: '0.5rem',
                  color: 'white',
                  cursor: rejectReason.length < 10 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                {actionLoading === rejectModal.alumniId && (
                  <Loader2 style={{ width: '1rem', height: '1rem', animation: 'spin 1s linear infinite' }} />
                )}
                Reject
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <style jsx global>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
