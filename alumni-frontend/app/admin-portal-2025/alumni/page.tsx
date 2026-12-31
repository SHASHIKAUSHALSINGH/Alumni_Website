"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
  X,
} from "lucide-react";
import { adminApi } from "@/lib/api";
import type { Alumni, Department, Institution } from "@/types";
import AlumniAvatar, {
  resolveAlumniPhoto,
} from "@/components/admin/AlumniAvatar";

interface ReviewLogItem {
  action?: string;
  fromStatus?: string;
  toStatus?: string;
  reason?: string;
  reviewedByUsername?: string;
  createdAt?: string;
}

function getApprovalPillClass(status: string): string {
  switch (status.toUpperCase()) {
    case "APPROVED":
      return "bg-[#C6F432]/12 border-[#C6F432]/30 text-[#C6F432]";
    case "PENDING":
      return "bg-[#F43F9E]/12 border-[#F43F9E]/35 text-[#F43F9E]";
    case "UNDER_REVIEW":
    case "CORRECTION_REQUIRED":
      return "bg-[#FFB800]/12 border-[#FFB800]/35 text-[#FFB800]";
    case "REJECTED":
      return "bg-[#FF4D5E]/12 border-[#FF4D5E]/35 text-[#FF4D5E]";
    default:
      return "bg-[#EBE7E2]/10 border-[#EBE7E2]/20 text-[#EBE7E2]/80";
  }
}

function getVisibilityPillClass(visibility: string): string {
  switch (visibility.toUpperCase()) {
    case "PUBLISHED":
      return "bg-[#1E241B] border-[#C6F432]/25 text-[#EBE7E2]";
    case "HIDDEN":
      return "bg-[#FFB800]/10 border-[#FFB800]/25 text-[#FFB800]/90";
    case "ARCHIVED":
      return "bg-[#FF4D5E]/10 border-[#FF4D5E]/25 text-[#FF4D5E]/90";
    default:
      return "bg-[#EBE7E2]/[0.06] border-[#EBE7E2]/15 text-[#EBE7E2]/65";
  }
}

const INPUT_DARK =
  "w-full h-10 px-3 rounded-xl bg-[#0A0D09] border border-[#EBE7E2]/12 text-sm text-[#EBE7E2] placeholder:text-[#EBE7E2]/40 outline-none focus:border-[#F43F9E] transition-colors";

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
  const [q, setQ] = useState("");
  const [institutionId, setInstitutionId] = useState("");
  const [approvalStatus, setApprovalStatus] = useState("");
  const [visibilityStatus, setVisibilityStatus] = useState("");
  const [registrationSource, setRegistrationSource] = useState("");
  const [batch, setBatch] = useState("");

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    phone: "",
    institutionId: "",
    departmentId: "",
    batch: String(new Date().getFullYear() - 1),
    role: "",
    company: "",
    employmentSector: "",
    location: "",
    linkedin: "",
    bio: "",
    autoApprove: true,
  });

  // Edit Modal
  const [editing, setEditing] = useState<Alumni | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    role: "",
    company: "",
    employmentSector: "",
    location: "",
    linkedin: "",
    bio: "",
  });

  // History Modal
  const [historyModal, setHistoryModal] = useState<{
    name: string;
    items: ReviewLogItem[];
  } | null>(null);

  // Bulk assign target
  const [bulkInstitutionId, setBulkInstitutionId] = useState("");

  // Support optional URL query params like ?visibilityStatus=PUBLISHED
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const vis = params.get("visibilityStatus");
    const app = params.get("approvalStatus");
    if (vis) setVisibilityStatus(vis);
    if (app) setApprovalStatus(app);
  }, []);

  const loadAlumni = useCallback(async () => {
    const token = localStorage.getItem("adminToken");
    if (!token) {
      router.push("/admin-portal-2025");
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
      if (Array.isArray(instRes?.data))
        setInstitutions(instRes.data as Institution[]);
      if (Array.isArray(deptRes?.data))
        setDepartments(deptRes.data as Department[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load alumni");
    } finally {
      setIsLoading(false);
    }
  }, [
    router,
    q,
    institutionId,
    approvalStatus,
    visibilityStatus,
    registrationSource,
    batch,
    page,
  ]);

  useEffect(() => {
    void loadAlumni();
  }, [loadAlumni]);

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allOnPageSelected =
    alumni.length > 0 && alumni.every((item) => selectedIds.includes(item._id));

  const handleToggleSelectAll = () => {
    if (allOnPageSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !alumni.some((a) => a._id === id))
      );
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...alumni.map((a) => a._id)]))
      );
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem("adminToken");
    if (!token) return;
    setError(null);
    try {
      await adminApi.createAlumni(token, createForm);
      setCreateOpen(false);
      setNotice("Alumni profile created successfully.");
      setCreateForm({
        name: "",
        email: "",
        phone: "",
        institutionId: "",
        departmentId: "",
        batch: String(new Date().getFullYear() - 1),
        role: "",
        company: "",
        employmentSector: "",
        location: "",
        linkedin: "",
        bio: "",
        autoApprove: true,
      });
      await loadAlumni();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create alumni");
    }
  };

  const openEdit = (item: Alumni) => {
    setEditing(item);
    setEditForm({
      name: item.name || "",
      phone: item.phone || "",
      role: item.currentDesignation || item.role || "",
      company: item.currentCompany || item.company || "",
      employmentSector: item.employmentSector || "",
      location: item.currentCity || item.location || "",
      linkedin: item.linkedInUrl || item.linkedin || "",
      bio: item.bio || "",
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem("adminToken");
    if (!token || !editing) return;
    try {
      await adminApi.update(editing._id, editForm, token);
      setEditing(null);
      setNotice("Alumni record updated.");
      await loadAlumni();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleVisibility = async (
    id: string,
    nextVisibility: "PUBLISHED" | "HIDDEN" | "ARCHIVED"
  ) => {
    const token = localStorage.getItem("adminToken");
    if (!token) return;
    try {
      await adminApi.updateVisibility(id, nextVisibility, token);
      setNotice(`Visibility updated to ${nextVisibility}.`);
      await loadAlumni();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Visibility update failed"
      );
    }
  };

  const handleToggleFeatured = async (item: Alumni) => {
    const token = localStorage.getItem("adminToken");
    if (!token) return;
    try {
      await adminApi.updateFeatured(
        item._id,
        { isFeatured: !item.isFeatured, featuredOrder: item.featuredOrder ?? 10 },
        token
      );
      await loadAlumni();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Featured update failed");
    }
  };

  const handleBulkAction = async (
    action: "APPROVE" | "ARCHIVE" | "ASSIGN_INSTITUTION"
  ) => {
    const token = localStorage.getItem("adminToken");
    if (!token || selectedIds.length === 0) return;
    if (action === "ASSIGN_INSTITUTION" && !bulkInstitutionId) {
      setError("Select a target institution for bulk assignment.");
      return;
    }
    try {
      await adminApi.bulkAction(
        {
          action,
          ids: selectedIds,
          institutionId:
            action === "ASSIGN_INSTITUTION" ? bulkInstitutionId : undefined,
        },
        token
      );
      setSelectedIds([]);
      setNotice(`Bulk ${action} executed.`);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("admin-pending-updated"));
      }
      await loadAlumni();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk action failed");
    }
  };

  const handleOpenHistory = async (item: Alumni) => {
    const token = localStorage.getItem("adminToken");
    if (!token) return;
    try {
      const res = await adminApi.getAlumniHistory(item._id, token);
      setHistoryModal({
        name: item.name,
        items: (res?.data?.reviewHistory || []) as ReviewLogItem[],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load history");
    }
  };

  const handleExport = async (format: "csv" | "xlsx") => {
    const token = localStorage.getItem("adminToken");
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
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const dlUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = dlUrl;
      link.download = `alumni_export.${format}`;
      link.click();
      URL.revokeObjectURL(dlUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    }
  };

  const modalDepartments = createForm.institutionId
    ? departments.filter(
        (d) => String(d.institutionId) === createForm.institutionId
      )
    : departments;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto text-[#EBE7E2]">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#EBE7E2]">
            Alumni Directory Management{" "}
            <span className="text-[#C6F432] tabular-nums">({totalCount})</span>
          </h1>
          <p className="text-sm text-[#EBE7E2]/60 mt-1">
            Filterable roster with photo inspection, editing, visibility
            controls, featured status, bulk actions, and sanitized exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleExport("csv")}
            className="h-10 px-3.5 rounded-xl bg-[#131711] border border-[#EBE7E2]/12 hover:border-[#EBE7E2]/25 text-xs sm:text-sm font-medium text-[#EBE7E2]/85 hover:text-[#EBE7E2] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExport("xlsx")}
            className="h-10 px-3.5 rounded-xl bg-[#131711] border border-[#EBE7E2]/12 hover:border-[#EBE7E2]/25 text-xs sm:text-sm font-medium text-[#EBE7E2]/85 hover:text-[#EBE7E2] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export XLSX</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-10 px-4 rounded-xl bg-[#C6F432] text-[#0A0D09] hover:brightness-110 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Alumni</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-[#FF4D5E]/12 border border-[#FF4D5E]/35 text-[#FF4D5E] px-4 py-3 text-sm font-medium flex items-center justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="mb-4 rounded-xl bg-[#C6F432]/12 border border-[#C6F432]/30 text-[#C6F432] px-4 py-3 text-sm font-medium flex items-center justify-between"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="rounded-2xl bg-[#131711] border border-[#EBE7E2]/[0.08] p-4 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-[#EBE7E2]/40 absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            placeholder="Search name, email, company..."
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            className={`${INPUT_DARK} pl-9`}
          />
        </div>
        <select
          value={institutionId}
          onChange={(e) => {
            setInstitutionId(e.target.value);
            setPage(1);
          }}
          className={`${INPUT_DARK} cursor-pointer`}
        >
          <option value="">All Institutions</option>
          {institutions.map((i) => (
            <option key={i._id} value={i._id}>
              {i.shortName || i.name}
            </option>
          ))}
        </select>
        <select
          value={approvalStatus}
          onChange={(e) => {
            setApprovalStatus(e.target.value);
            setPage(1);
          }}
          className={`${INPUT_DARK} cursor-pointer`}
        >
          <option value="">All Approval Statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="UNDER_REVIEW">UNDER_REVIEW</option>
          <option value="CORRECTION_REQUIRED">CORRECTION_REQUIRED</option>
          <option value="APPROVED">APPROVED</option>
          <option value="REJECTED">REJECTED</option>
        </select>
        <select
          value={visibilityStatus}
          onChange={(e) => {
            setVisibilityStatus(e.target.value);
            setPage(1);
          }}
          className={`${INPUT_DARK} cursor-pointer`}
        >
          <option value="">All Visibilities</option>
          <option value="PUBLISHED">PUBLISHED</option>
          <option value="HIDDEN">HIDDEN</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>
        <div className="grid grid-cols-2 gap-2">
          <select
            value={registrationSource}
            onChange={(e) => {
              setRegistrationSource(e.target.value);
              setPage(1);
            }}
            className={`${INPUT_DARK} cursor-pointer text-xs`}
          >
            <option value="">All Sources</option>
            <option value="SELF_REGISTERED">Self</option>
            <option value="BULK_IMPORT">Import</option>
            <option value="ADMIN_CREATED">Admin</option>
          </select>
          <input
            type="text"
            placeholder="Batch"
            value={batch}
            onChange={(e) => {
              setBatch(e.target.value);
              setPage(1);
            }}
            className={`${INPUT_DARK} text-xs`}
          />
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="mb-4 rounded-2xl bg-[#F43F9E]/12 border border-[#F43F9E]/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-semibold text-[#EBE7E2]">
            {selectedIds.length} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleBulkAction("APPROVE")}
              className="h-9 px-3.5 rounded-lg bg-[#C6F432] text-[#0A0D09] text-xs font-semibold hover:brightness-110 cursor-pointer"
            >
              Approve Selected
            </button>
            <button
              type="button"
              onClick={() => void handleBulkAction("ARCHIVE")}
              className="h-9 px-3.5 rounded-lg bg-[#FF4D5E]/15 border border-[#FF4D5E]/40 text-[#FF4D5E] hover:bg-[#FF4D5E]/25 text-xs font-semibold cursor-pointer"
            >
              Archive Selected
            </button>
            <select
              value={bulkInstitutionId}
              onChange={(e) => setBulkInstitutionId(e.target.value)}
              className="h-9 px-3 rounded-lg bg-[#0A0D09] border border-[#EBE7E2]/15 text-xs text-[#EBE7E2] outline-none"
            >
              <option value="">Assign Institution...</option>
              {institutions.map((i) => (
                <option key={i._id} value={i._id}>
                  {i.shortName}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void handleBulkAction("ASSIGN_INSTITUTION")}
              className="h-9 px-3.5 rounded-lg bg-[#F43F9E] text-[#0A0D09] text-xs font-semibold hover:brightness-110 cursor-pointer"
            >
              Assign
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl bg-[#131711] border border-[#EBE7E2]/[0.08] overflow-x-auto">
        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-[#C6F432] animate-spin" />
            <p className="text-sm text-[#EBE7E2]/55">Loading directory...</p>
          </div>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#EBE7E2]/[0.08] text-left text-[11px] uppercase tracking-wider text-[#EBE7E2]/45">
                <th className="py-3.5 px-4 w-10">
                  <input
                    type="checkbox"
                    aria-label="Select all alumni on page"
                    checked={allOnPageSelected}
                    onChange={handleToggleSelectAll}
                    className="w-4 h-4 rounded accent-[#C6F432] bg-[#0A0D09] border-[#EBE7E2]/25 cursor-pointer"
                  />
                </th>
                <th className="py-3.5 px-4">Alumni</th>
                <th className="py-3.5 px-4">Campus / Dept / Batch</th>
                <th className="py-3.5 px-4">Career</th>
                <th className="py-3.5 px-4">Approval &amp; Visibility</th>
                <th className="py-3.5 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBE7E2]/[0.06]">
              {alumni.map((item) => {
                const instName =
                  typeof item.institutionId === "object" && item.institutionId
                    ? item.institutionId.shortName
                    : "Unassigned";
                const approval = (
                  item.approvalStatus ||
                  item.status ||
                  "PENDING"
                ).toUpperCase();
                const visibility = (
                  item.visibilityStatus || "PUBLISHED"
                ).toUpperCase();

                return (
                  <tr
                    key={item._id}
                    className="hover:bg-[#EBE7E2]/[0.025] transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <input
                        type="checkbox"
                        aria-label={`Select ${item.name}`}
                        checked={selectedIds.includes(item._id)}
                        onChange={() => handleToggleSelect(item._id)}
                        className="w-4 h-4 rounded accent-[#C6F432] bg-[#0A0D09] border-[#EBE7E2]/25 cursor-pointer"
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <AlumniAvatar
                          src={resolveAlumniPhoto(item)}
                          name={item.name}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#EBE7E2] truncate">
                            {item.name}
                          </div>
                          <div className="text-xs text-[#EBE7E2]/55 truncate">
                            {item.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-[#EBE7E2]/90 font-medium">
                        {instName} •{" "}
                        <span className="tabular-nums">{item.batch}</span>
                      </div>
                      <div className="text-xs text-[#EBE7E2]/55">
                        {item.department}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-[#EBE7E2]/90">
                        {item.currentDesignation || item.role || "—"}
                      </div>
                      <div className="text-xs text-[#EBE7E2]/55">
                        {item.currentCompany || item.company || "—"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-bold tracking-wide ${getApprovalPillClass(
                            approval
                          )}`}
                        >
                          {approval.replace(/_/g, " ")}
                        </span>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold tracking-wide ${getVisibilityPillClass(
                            visibility
                          )}`}
                        >
                          {visibility}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          title="Edit"
                          className="p-2 rounded-lg bg-[#EBE7E2]/[0.06] hover:bg-[#EBE7E2]/[0.14] text-[#EBE7E2]/80 hover:text-[#EBE7E2] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleFeatured(item)}
                          title="Toggle Featured"
                          className={`p-2 rounded-lg transition-colors cursor-pointer ${
                            item.isFeatured
                              ? "bg-[#FFB800]/20 text-[#FFB800]"
                              : "bg-[#EBE7E2]/[0.06] hover:bg-[#EBE7E2]/[0.14] text-[#EBE7E2]/70"
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                        {item.visibilityStatus === "HIDDEN" ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handleVisibility(item._id, "PUBLISHED")
                            }
                            title="Publish"
                            className="p-2 rounded-lg bg-[#C6F432]/15 hover:bg-[#C6F432]/25 text-[#C6F432] transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              void handleVisibility(item._id, "HIDDEN")
                            }
                            title="Hide"
                            className="p-2 rounded-lg bg-[#EBE7E2]/[0.06] hover:bg-[#EBE7E2]/[0.14] text-[#EBE7E2]/70 transition-colors cursor-pointer"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void handleVisibility(item._id, "ARCHIVED")
                          }
                          title="Archive"
                          className="p-2 rounded-lg bg-[#FF4D5E]/15 hover:bg-[#FF4D5E]/25 text-[#FF4D5E] transition-colors cursor-pointer"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleOpenHistory(item)}
                          title="Review History"
                          className="p-2 rounded-lg bg-[#EBE7E2]/[0.06] hover:bg-[#EBE7E2]/[0.14] text-[#F43F9E] transition-colors cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5" />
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
        <div className="flex items-center justify-center gap-3 mt-5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="h-9 px-4 rounded-xl bg-[#131711] border border-[#EBE7E2]/12 hover:border-[#EBE7E2]/25 text-xs font-semibold text-[#EBE7E2] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-xs text-[#EBE7E2]/60 tabular-nums">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="h-9 px-4 rounded-xl bg-[#131711] border border-[#EBE7E2]/12 hover:border-[#EBE7E2]/25 text-xs font-semibold text-[#EBE7E2] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}

      {/* Create Alumni Modal */}
      {createOpen && (
        <div className="fixed inset-0 bg-[#0A0D09]/80 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <form
            onSubmit={(e) => void handleCreate(e)}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#131711] border border-[#EBE7E2]/15 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#EBE7E2]">
                Add Alumni Record
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-[#EBE7E2]/55 hover:text-[#EBE7E2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid gap-3">
              <input
                required
                placeholder="Full Name"
                value={createForm.name}
                onChange={(e) =>
                  setCreateForm({ ...createForm, name: e.target.value })
                }
                className={INPUT_DARK}
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={createForm.email}
                onChange={(e) =>
                  setCreateForm({ ...createForm, email: e.target.value })
                }
                className={INPUT_DARK}
              />
              <select
                required
                value={createForm.institutionId}
                onChange={(e) =>
                  setCreateForm({
                    ...createForm,
                    institutionId: e.target.value,
                    departmentId: "",
                  })
                }
                className={`${INPUT_DARK} cursor-pointer`}
              >
                <option value="">Select Institution</option>
                {institutions.map((i) => (
                  <option key={i._id} value={i._id}>
                    {i.name}
                  </option>
                ))}
              </select>
              <select
                required
                value={createForm.departmentId}
                onChange={(e) =>
                  setCreateForm({ ...createForm, departmentId: e.target.value })
                }
                className={`${INPUT_DARK} cursor-pointer`}
              >
                <option value="">Select Department</option>
                {modalDepartments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Passout Year (e.g. 2020)"
                value={createForm.batch}
                onChange={(e) =>
                  setCreateForm({ ...createForm, batch: e.target.value })
                }
                className={INPUT_DARK}
              />
              <input
                placeholder="Phone"
                value={createForm.phone}
                onChange={(e) =>
                  setCreateForm({ ...createForm, phone: e.target.value })
                }
                className={INPUT_DARK}
              />
              <input
                placeholder="Designation"
                value={createForm.role}
                onChange={(e) =>
                  setCreateForm({ ...createForm, role: e.target.value })
                }
                className={INPUT_DARK}
              />
              <input
                placeholder="Company / Organization"
                value={createForm.company}
                onChange={(e) =>
                  setCreateForm({ ...createForm, company: e.target.value })
                }
                className={INPUT_DARK}
              />
              <input
                placeholder="City / Location"
                value={createForm.location}
                onChange={(e) =>
                  setCreateForm({ ...createForm, location: e.target.value })
                }
                className={INPUT_DARK}
              />
            </div>
            <div className="flex justify-end gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="h-10 px-4 rounded-xl bg-transparent border border-[#EBE7E2]/15 text-sm text-[#EBE7E2]/80 hover:text-[#EBE7E2] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-xl bg-[#C6F432] text-[#0A0D09] text-sm font-semibold hover:brightness-110 cursor-pointer"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Alumni Modal */}
      {editing && (
        <div className="fixed inset-0 bg-[#0A0D09]/80 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <form
            onSubmit={(e) => void handleSaveEdit(e)}
            className="w-full max-w-lg rounded-2xl bg-[#131711] border border-[#EBE7E2]/15 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#EBE7E2]">
                Edit {editing.name}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-[#EBE7E2]/55 hover:text-[#EBE7E2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid gap-3">
              <input
                required
                placeholder="Full Name"
                value={editForm.name}
                onChange={(e) =>
                  setEditForm({ ...editForm, name: e.target.value })
                }
                className={INPUT_DARK}
              />
              <input
                placeholder="Phone"
                value={editForm.phone}
                onChange={(e) =>
                  setEditForm({ ...editForm, phone: e.target.value })
                }
                className={INPUT_DARK}
              />
              <input
                placeholder="Role / Designation"
                value={editForm.role}
                onChange={(e) =>
                  setEditForm({ ...editForm, role: e.target.value })
                }
                className={INPUT_DARK}
              />
              <input
                placeholder="Company"
                value={editForm.company}
                onChange={(e) =>
                  setEditForm({ ...editForm, company: e.target.value })
                }
                className={INPUT_DARK}
              />
              <input
                placeholder="Location"
                value={editForm.location}
                onChange={(e) =>
                  setEditForm({ ...editForm, location: e.target.value })
                }
                className={INPUT_DARK}
              />
              <textarea
                rows={3}
                placeholder="Bio"
                value={editForm.bio}
                onChange={(e) =>
                  setEditForm({ ...editForm, bio: e.target.value })
                }
                className="w-full p-3 rounded-xl bg-[#0A0D09] border border-[#EBE7E2]/12 text-sm text-[#EBE7E2] placeholder:text-[#EBE7E2]/40 outline-none focus:border-[#F43F9E]"
              />
            </div>
            <div className="flex justify-end gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-10 px-4 rounded-xl bg-transparent border border-[#EBE7E2]/15 text-sm text-[#EBE7E2]/80 hover:text-[#EBE7E2] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-xl bg-[#C6F432] text-[#0A0D09] text-sm font-semibold hover:brightness-110 cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Review History Modal */}
      {historyModal && (
        <div className="fixed inset-0 bg-[#0A0D09]/80 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-2xl bg-[#131711] border border-[#EBE7E2]/15 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#EBE7E2]">
                Review History — {historyModal.name}
              </h2>
              <button
                type="button"
                onClick={() => setHistoryModal(null)}
                className="text-[#EBE7E2]/55 hover:text-[#EBE7E2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {historyModal.items.length === 0 ? (
              <p className="text-sm text-[#EBE7E2]/55">
                No review history entries yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {historyModal.items.map((entry, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#0A0D09] border border-[#EBE7E2]/[0.06] p-3.5 text-xs"
                  >
                    <div className="font-semibold text-[#C6F432]">
                      {entry.fromStatus || "—"} →{" "}
                      {entry.toStatus || entry.action}
                    </div>
                    {entry.reason && (
                      <div className="text-[#EBE7E2]/85 mt-1">
                        Note: {entry.reason}
                      </div>
                    )}
                    <div className="text-[#EBE7E2]/45 text-[11px] mt-1">
                      By {entry.reviewedByUsername || "System"}
                      {entry.createdAt
                        ? ` • ${new Date(entry.createdAt).toLocaleString()}`
                        : ""}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end mt-5">
              <button
                type="button"
                onClick={() => setHistoryModal(null)}
                className="h-9 px-4 rounded-xl bg-[#EBE7E2]/10 hover:bg-[#EBE7E2]/18 text-xs font-semibold text-[#EBE7E2] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
