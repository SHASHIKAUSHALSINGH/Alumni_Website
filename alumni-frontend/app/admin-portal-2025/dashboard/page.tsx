"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  RefreshCw,
  Upload,
  Users,
  XCircle,
} from "lucide-react";
import { adminApi } from "@/lib/api";
import type { Institution } from "@/types";
import AlumniAvatar, {
  resolveAlumniPhoto,
} from "@/components/admin/AlumniAvatar";

interface DashboardStatsPayload {
  totalApplications: number;
  approvedAlumni: number;
  pendingApprovals: number;
  underReview: number;
  correctionRequests: number;
  rejectedApplications: number;
  publishedAlumni: number;
  incompleteProfiles: number;
  potentialDuplicates: number;
  unassignedInstitutions: number;
  monthlyRegistrations: Array<{ month: string; count: number }>;
  recentSubmissions: Array<{
    _id: string;
    name: string;
    email: string;
    batch: string;
    department: string;
    approvalStatus?: string;
    submittedAt?: string;
    profilePhoto?: string;
    photo?: string;
    photoUrl?: string;
  }>;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStatsPayload | null>(null);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [selectedInstitution, setSelectedInstitution] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(
    async (instId: string) => {
      const token = localStorage.getItem("adminToken");
      if (!token) {
        router.push("/admin-portal-2025");
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        const [dashRes, instRes] = await Promise.all([
          adminApi.getDashboardStats(token, instId || undefined),
          adminApi.getInstitutions(token),
        ]);
        if (dashRes?.data) {
          setStats(dashRes.data as DashboardStatsPayload);
        }
        if (Array.isArray(instRes?.data)) {
          setInstitutions(instRes.data as Institution[]);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load dashboard"
        );
      } finally {
        setIsLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    void loadDashboard(selectedInstitution);
  }, [loadDashboard, selectedInstitution]);

  if (isLoading && !stats) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <Loader2 className="w-9 h-9 text-[#C6F432] animate-spin" />
      </div>
    );
  }

  const pendingCount = stats?.pendingApprovals ?? 0;
  const maxMonthly = Math.max(
    1,
    ...(stats?.monthlyRegistrations?.map((m) => m.count) || [1])
  );

  const dataQualityPills = [
    {
      label: "Incomplete Profiles",
      value: stats?.incompleteProfiles ?? 0,
      href: "/admin-portal-2025/alumni",
      dotClass: "bg-[#EBE7E2]/55",
      icon: AlertTriangle,
    },
    {
      label: "Potential Duplicates",
      value: stats?.potentialDuplicates ?? 0,
      href: "/admin-portal-2025/approvals?status=PENDING",
      dotClass: "bg-[#F43F9E]",
      icon: Users,
    },
    {
      label: "Correction Required",
      value: stats?.correctionRequests ?? 0,
      href: "/admin-portal-2025/approvals?status=CORRECTION_REQUIRED",
      dotClass: "bg-[#FFB800]",
      icon: AlertTriangle,
    },
    {
      label: "Rejected",
      value: stats?.rejectedApplications ?? 0,
      href: "/admin-portal-2025/approvals?status=REJECTED",
      dotClass: "bg-[#FF4D5E]",
      icon: XCircle,
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1380px] mx-auto text-[#EBE7E2]">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#EBE7E2]">
            Admin Dashboard
          </h1>
          <p className="text-sm text-[#EBE7E2]/60 mt-1">
            Institution-scoped overview of alumni applications, reviews, and
            data quality.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by Institution"
            value={selectedInstitution}
            onChange={(e) => setSelectedInstitution(e.target.value)}
            className="h-10 px-3.5 rounded-xl bg-[#131711] border border-[#EBE7E2]/12 text-sm text-[#EBE7E2] outline-none focus:border-[#F43F9E] cursor-pointer"
          >
            <option value="">All Accessible Institutions</option>
            {institutions.map((inst) => (
              <option key={inst._id} value={inst._id}>
                {inst.shortName || inst.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void loadDashboard(selectedInstitution)}
            className="h-10 px-3.5 rounded-xl bg-[#131711] border border-[#EBE7E2]/12 hover:border-[#EBE7E2]/25 text-sm text-[#EBE7E2]/85 hover:text-[#EBE7E2] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 ${isLoading ? "animate-spin text-[#C6F432]" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl bg-[#FF4D5E]/12 border border-[#FF4D5E]/35 text-[#FF4D5E] px-4 py-3 text-sm font-medium"
        >
          {error}
        </div>
      )}

      {/* Top KPI Row (4 Balanced Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <Link
          href="/admin-portal-2025/approvals"
          className={`group rounded-2xl bg-[#131711] p-5 border transition-all duration-200 no-underline flex items-center justify-between ${
            pendingCount > 0
              ? "border-[#F43F9E]/55 shadow-[0_0_28px_rgba(244,63,158,0.14)] hover:border-[#F43F9E]"
              : "border-[#EBE7E2]/[0.08] hover:border-[#EBE7E2]/20"
          }`}
        >
          <div>
            <p className="text-xs font-medium text-[#EBE7E2]/60 mb-1.5">
              Pending Approvals
            </p>
            <p className="text-3xl font-bold text-[#EBE7E2] tabular-nums">
              {pendingCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#F43F9E]/12 border border-[#F43F9E]/25 flex items-center justify-center">
            <Clock className="w-5 h-5 text-[#F43F9E]" />
          </div>
        </Link>

        <Link
          href="/admin-portal-2025/alumni?visibilityStatus=PUBLISHED"
          className="group rounded-2xl bg-[#131711] p-5 border border-[#EBE7E2]/[0.08] hover:border-[#EBE7E2]/20 transition-all duration-200 no-underline flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-medium text-[#EBE7E2]/60 mb-1.5">
              Published Alumni
            </p>
            <p className="text-3xl font-bold text-[#EBE7E2] tabular-nums">
              {stats?.publishedAlumni ?? 0}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#C6F432]/12 border border-[#C6F432]/25 flex items-center justify-center">
            <Eye className="w-5 h-5 text-[#C6F432]" />
          </div>
        </Link>

        <Link
          href="/admin-portal-2025/alumni"
          className="group rounded-2xl bg-[#131711] p-5 border border-[#EBE7E2]/[0.08] hover:border-[#EBE7E2]/20 transition-all duration-200 no-underline flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-medium text-[#EBE7E2]/60 mb-1.5">
              Total Applications
            </p>
            <p className="text-3xl font-bold text-[#EBE7E2] tabular-nums">
              {stats?.totalApplications ?? 0}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#EBE7E2]/[0.06] border border-[#EBE7E2]/12 flex items-center justify-center">
            <Users className="w-5 h-5 text-[#EBE7E2]/80" />
          </div>
        </Link>

        <Link
          href="/admin-portal-2025/approvals?status=UNDER_REVIEW"
          className="group rounded-2xl bg-[#131711] p-5 border border-[#EBE7E2]/[0.08] hover:border-[#EBE7E2]/20 transition-all duration-200 no-underline flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-medium text-[#EBE7E2]/60 mb-1.5">
              Under Review
            </p>
            <p className="text-3xl font-bold text-[#EBE7E2] tabular-nums">
              {stats?.underReview ?? 0}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#FFB800]/12 border border-[#FFB800]/25 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5 text-[#FFB800]" />
          </div>
        </Link>
      </div>

      {/* Compact Data Quality Strip */}
      <div className="rounded-2xl bg-[#131711] border border-[#EBE7E2]/[0.08] px-4 py-3 mb-6 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#EBE7E2]/45">
          Data Quality &amp; Exceptions
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {dataQualityPills.map((pill) => (
            <Link
              key={pill.label}
              href={pill.href}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0A0D09]/70 border border-[#EBE7E2]/[0.08] hover:border-[#EBE7E2]/25 text-xs font-medium text-[#EBE7E2]/80 hover:text-[#EBE7E2] transition-colors no-underline"
            >
              <span className={`w-2 h-2 rounded-full ${pill.dotClass}`} />
              <span>{pill.label}</span>
              <span className="font-bold text-[#EBE7E2] tabular-nums">
                {pill.value}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6">
        <Link
          href="/admin-portal-2025/approvals"
          className="rounded-2xl bg-[#131711] border border-[#F43F9E]/25 hover:border-[#F43F9E]/55 p-4 no-underline flex items-center gap-3.5 transition-all"
        >
          <div className="w-10 h-10 rounded-xl bg-[#F43F9E]/12 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 text-[#F43F9E]" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#EBE7E2] truncate">
              Verification Queue
            </p>
            <p className="text-xs text-[#EBE7E2]/55 truncate">
              {pendingCount} pending submissions
            </p>
          </div>
        </Link>

        <Link
          href="/admin-portal-2025/alumni"
          className="rounded-2xl bg-[#131711] border border-[#C6F432]/20 hover:border-[#C6F432]/50 p-4 no-underline flex items-center gap-3.5 transition-all"
        >
          <div className="w-10 h-10 rounded-xl bg-[#C6F432]/12 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-[#C6F432]" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#EBE7E2] truncate">
              Alumni Directory
            </p>
            <p className="text-xs text-[#EBE7E2]/55 truncate">
              Search, edit, export &amp; bulk actions
            </p>
          </div>
        </Link>

        <Link
          href="/admin-portal-2025/bulk-import"
          className="rounded-2xl bg-[#131711] border border-[#EBE7E2]/[0.08] hover:border-[#EBE7E2]/25 p-4 no-underline flex items-center gap-3.5 transition-all"
        >
          <div className="w-10 h-10 rounded-xl bg-[#EBE7E2]/[0.06] flex items-center justify-center shrink-0">
            <Upload className="w-5 h-5 text-[#EBE7E2]/80" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#EBE7E2] truncate">
              Staged Bulk Import
            </p>
            <p className="text-xs text-[#EBE7E2]/55 truncate">
              Preview duplicates &amp; commit
            </p>
          </div>
        </Link>

        <Link
          href="/admin-portal-2025/analytics"
          className="rounded-2xl bg-[#131711] border border-[#EBE7E2]/[0.08] hover:border-[#EBE7E2]/25 p-4 no-underline flex items-center gap-3.5 transition-all"
        >
          <div className="w-10 h-10 rounded-xl bg-[#FFB800]/12 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5 text-[#FFB800]" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#EBE7E2] truncate">
              Detailed Analytics
            </p>
            <p className="text-xs text-[#EBE7E2]/55 truncate">
              Batches, sectors &amp; employers
            </p>
          </div>
        </Link>
      </div>

      {/* Bottom Grid: Monthly Registrations + Recent Pending Submissions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-[#131711] border border-[#EBE7E2]/[0.08] p-5">
          <h2 className="text-base font-semibold text-[#EBE7E2] mb-4 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#C6F432]" />
            <span>Monthly Registrations (Last 6 Months)</span>
          </h2>
          {!stats?.monthlyRegistrations?.length ? (
            <p className="text-sm text-[#EBE7E2]/55">
              No recent registrations recorded.
            </p>
          ) : (
            <div className="space-y-3.5">
              {stats.monthlyRegistrations.map((row) => (
                <div key={row.month}>
                  <div className="flex justify-between text-xs text-[#EBE7E2]/70 mb-1.5">
                    <span>{row.month}</span>
                    <span className="font-semibold text-[#EBE7E2] tabular-nums">
                      {row.count}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0A0D09] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#F43F9E] to-[#C6F432]"
                      style={{
                        width: `${Math.round((row.count / maxMonthly) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#131711] border border-[#EBE7E2]/[0.08] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#EBE7E2]">
              Recent Pending Submissions
            </h2>
            <Link
              href="/admin-portal-2025/approvals"
              className="text-xs font-semibold text-[#C6F432] hover:underline no-underline"
            >
              Open Full Queue →
            </Link>
          </div>
          {!stats?.recentSubmissions?.length ? (
            <p className="text-sm text-[#EBE7E2]/55">
              All caught up! No pending submissions right now.
            </p>
          ) : (
            <div className="space-y-2.5">
              {stats.recentSubmissions.map((item) => (
                <div
                  key={item._id}
                  className="rounded-xl bg-[#0A0D09]/65 border border-[#EBE7E2]/[0.06] hover:border-[#EBE7E2]/18 px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AlumniAvatar
                      src={resolveAlumniPhoto(item)}
                      name={item.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#EBE7E2] truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-[#EBE7E2]/55 truncate">
                        {item.department} • Batch {item.batch}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/admin-portal-2025/approvals?selected=${item._id}`}
                    className="h-8 px-3 rounded-lg bg-[#C6F432]/12 border border-[#C6F432]/30 hover:bg-[#C6F432] text-[#C6F432] hover:text-[#0A0D09] text-xs font-semibold inline-flex items-center gap-1 transition-all no-underline shrink-0"
                  >
                    <span>Review</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
