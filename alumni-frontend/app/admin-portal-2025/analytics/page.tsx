"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Users,
  TrendingUp,
  GraduationCap,
  Building2,
  MapPin,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { motion } from 'framer-motion';
import { adminApi } from '@/lib/api';

interface StatsData {
  totalApproved: number;
  totalPending: number;
  totalRejected: number;
  total: number;
  batchStats: { batch: string; count: number }[];
  departmentStats: { department: string; count: number }[];
  recentSubmissions: {
    _id: string;
    name: string;
    email: string;
    batch: string;
    department: string;
    submittedAt: string;
  }[];
}

export default function AnalyticsPage() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const router = useRouter();

  const fetchStats = async (showRefresh = false) => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }

    if (showRefresh) setIsRefreshing(true);

    try {
      const res = await adminApi.getStats(token);
      setStats(res.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <Loader2 style={{ width: '3rem', height: '3rem', color: '#3b82f6', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (!stats) return null;

  const maxBatchCount = Math.max(...(stats.batchStats?.map(b => b.count) || [1]), 1);
  const maxDeptCount = Math.max(...(stats.departmentStats?.map(d => d.count) || [1]), 1);

  // Color palette for departments
  const deptColors = [
    '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b',
    '#10b981', '#06b6d4', '#f97316', '#6366f1',
  ];

  // Calculate percentages for pie chart
  const totalForPie = stats.totalApproved + stats.totalPending + stats.totalRejected;
  const approvedPct = totalForPie > 0 ? (stats.totalApproved / totalForPie) * 100 : 0;
  const pendingPct = totalForPie > 0 ? (stats.totalPending / totalForPie) * 100 : 0;
  const rejectedPct = totalForPie > 0 ? (stats.totalRejected / totalForPie) * 100 : 0;

  // Conic gradient for pie chart
  const pieGradient = `conic-gradient(
    #16a34a 0% ${approvedPct}%,
    #eab308 ${approvedPct}% ${approvedPct + pendingPct}%,
    #dc2626 ${approvedPct + pendingPct}% 100%
  )`;

  return (
    <div style={{ padding: '1.5rem 2rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ color: 'white', fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.25rem' }}>
            Analytics
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem' }}>
            Overview of alumni network statistics
          </p>
        </div>
        <button
          onClick={() => fetchStats(true)}
          disabled={isRefreshing}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.5rem 1rem', backgroundColor: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px',
            color: '#94a3b8', cursor: 'pointer', fontSize: '0.85rem',
          }}
        >
          <RefreshCw style={{
            width: '16px', height: '16px',
            animation: isRefreshing ? 'spin 1s linear infinite' : 'none',
          }} />
          Refresh
        </button>
      </div>

      {/* Overview Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '1rem',
        marginBottom: '1.5rem',
      }}>
        {[
          { label: 'Total Alumni', value: stats.total, icon: Users, gradient: 'linear-gradient(135deg, #3b82f6, #1d4ed8)', iconColor: '#93c5fd' },
          { label: 'Approved', value: stats.totalApproved, icon: TrendingUp, gradient: 'linear-gradient(135deg, #16a34a, #15803d)', iconColor: '#86efac' },
          { label: 'Batches', value: stats.batchStats?.length || 0, icon: GraduationCap, gradient: 'linear-gradient(135deg, #8b5cf6, #6d28d9)', iconColor: '#c4b5fd' },
          { label: 'Departments', value: stats.departmentStats?.length || 0, icon: Building2, gradient: 'linear-gradient(135deg, #f59e0b, #d97706)', iconColor: '#fde68a' },
        ].map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              style={{
                background: 'rgba(30, 41, 59, 0.5)',
                backdropFilter: 'blur(12px)',
                borderRadius: '14px',
                padding: '1.25rem',
                border: '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '40px', height: '40px', borderRadius: '10px',
                  background: card.gradient,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon style={{ width: '20px', height: '20px', color: card.iconColor }} />
                </div>
                <div>
                  <p style={{ color: '#64748b', fontSize: '0.75rem' }}>{card.label}</p>
                  <p style={{ color: 'white', fontSize: '1.5rem', fontWeight: '700', lineHeight: 1 }}>{card.value}</p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '2fr 1fr',
        gap: '1rem',
        marginBottom: '1.5rem',
      }}>
        {/* Batch-wise Distribution (Bar Chart) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          style={{
            background: 'rgba(30, 41, 59, 0.5)',
            backdropFilter: 'blur(12px)',
            borderRadius: '14px',
            padding: '1.25rem',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <h3 style={{
            color: 'white', fontSize: '0.95rem', fontWeight: '600', marginBottom: '1rem',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
          }}>
            <BarChart3 style={{ width: '18px', height: '18px', color: '#60a5fa' }} />
            Batch-wise Distribution
          </h3>

          {stats.batchStats && stats.batchStats.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {stats.batchStats.map((batch, i) => (
                <div key={batch.batch} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span style={{ color: '#94a3b8', fontSize: '0.8rem', width: '48px', textAlign: 'right', flexShrink: 0 }}>
                    {batch.batch}
                  </span>
                  <div style={{ flex: 1, height: '28px', backgroundColor: '#0f172a', borderRadius: '6px', overflow: 'hidden' }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(batch.count / maxBatchCount) * 100}%` }}
                      transition={{ delay: 0.4 + i * 0.05, duration: 0.6, ease: 'easeOut' }}
                      style={{
                        height: '100%',
                        background: `linear-gradient(90deg, #3b82f6, #8b5cf6)`,
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        paddingRight: '8px',
                        minWidth: '32px',
                      }}
                    >
                      <span style={{ color: 'white', fontSize: '0.7rem', fontWeight: '600' }}>
                        {batch.count}
                      </span>
                    </motion.div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#64748b', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>
              No batch data available
            </p>
          )}
        </motion.div>

        {/* Status Distribution (Pie Chart) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          style={{
            background: 'rgba(30, 41, 59, 0.5)',
            backdropFilter: 'blur(12px)',
            borderRadius: '14px',
            padding: '1.25rem',
            border: '1px solid rgba(255,255,255,0.06)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <h3 style={{
            color: 'white', fontSize: '0.95rem', fontWeight: '600', marginBottom: '1.25rem',
            alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '0.5rem',
          }}>
            <TrendingUp style={{ width: '18px', height: '18px', color: '#34d399' }} />
            Status Overview
          </h3>

          {/* Pie Chart */}
          <div style={{
            width: '160px', height: '160px', borderRadius: '50%',
            background: totalForPie > 0 ? pieGradient : '#1e293b',
            position: 'relative',
            marginBottom: '1.25rem',
          }}>
            <div style={{
              position: 'absolute', inset: '30px',
              borderRadius: '50%', backgroundColor: '#1e293b',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexDirection: 'column',
            }}>
              <p style={{ color: 'white', fontSize: '1.25rem', fontWeight: '700' }}>{totalForPie}</p>
              <p style={{ color: '#64748b', fontSize: '0.65rem' }}>Total</p>
            </div>
          </div>

          {/* Legend */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%' }}>
            {[
              { label: 'Approved', value: stats.totalApproved, pct: approvedPct, color: '#16a34a' },
              { label: 'Pending', value: stats.totalPending, pct: pendingPct, color: '#eab308' },
              { label: 'Rejected', value: stats.totalRejected, pct: rejectedPct, color: '#dc2626' },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '3px', backgroundColor: item.color }} />
                  <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{item.label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ color: 'white', fontSize: '0.8rem', fontWeight: '600' }}>{item.value}</span>
                  <span style={{ color: '#64748b', fontSize: '0.7rem' }}>({item.pct.toFixed(0)}%)</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Department Distribution + Recent Submissions */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '1rem',
      }}>
        {/* Department Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          style={{
            background: 'rgba(30, 41, 59, 0.5)',
            backdropFilter: 'blur(12px)',
            borderRadius: '14px',
            padding: '1.25rem',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <h3 style={{
            color: 'white', fontSize: '0.95rem', fontWeight: '600', marginBottom: '1rem',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
          }}>
            <Building2 style={{ width: '18px', height: '18px', color: '#f59e0b' }} />
            Department Distribution
          </h3>

          {stats.departmentStats && stats.departmentStats.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {stats.departmentStats.map((dept, i) => (
                <div key={dept.department}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <span style={{ color: '#e2e8f0', fontSize: '0.8rem' }}>{dept.department}</span>
                    <span style={{ color: '#94a3b8', fontSize: '0.8rem', fontWeight: '500' }}>{dept.count}</span>
                  </div>
                  <div style={{ height: '6px', backgroundColor: '#0f172a', borderRadius: '3px', overflow: 'hidden' }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(dept.count / maxDeptCount) * 100}%` }}
                      transition={{ delay: 0.6 + i * 0.05, duration: 0.5, ease: 'easeOut' }}
                      style={{
                        height: '100%',
                        backgroundColor: deptColors[i % deptColors.length],
                        borderRadius: '3px',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#64748b', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>
              No department data available
            </p>
          )}
        </motion.div>

        {/* Recent Submissions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          style={{
            background: 'rgba(30, 41, 59, 0.5)',
            backdropFilter: 'blur(12px)',
            borderRadius: '14px',
            padding: '1.25rem',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <h3 style={{
            color: 'white', fontSize: '0.95rem', fontWeight: '600', marginBottom: '1rem',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
          }}>
            <MapPin style={{ width: '18px', height: '18px', color: '#ec4899' }} />
            Recent Submissions
          </h3>

          {stats.recentSubmissions && stats.recentSubmissions.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {stats.recentSubmissions.map((sub) => (
                <div
                  key={sub._id}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem',
                    padding: '0.6rem 0.75rem',
                    backgroundColor: 'rgba(255,255,255,0.02)',
                    borderRadius: '8px',
                  }}
                >
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '10px',
                    background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'white', fontSize: '0.75rem', fontWeight: '600', flexShrink: 0,
                  }}>
                    {sub.name.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ color: 'white', fontSize: '0.85rem', fontWeight: '500' }}>{sub.name}</p>
                    <p style={{ color: '#64748b', fontSize: '0.7rem' }}>
                      {sub.department} • Batch {sub.batch}
                    </p>
                  </div>
                  <span style={{ color: '#64748b', fontSize: '0.7rem', flexShrink: 0 }}>
                    {new Date(sub.submittedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#64748b', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>
              No recent submissions
            </p>
          )}
        </motion.div>
      </div>

      <style jsx global>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @media (max-width: 768px) {
          div[style*="grid-template-columns: 2fr 1fr"],
          div[style*="grid-template-columns: 1fr 1fr"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
