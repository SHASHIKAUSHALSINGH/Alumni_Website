"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  ImageOff,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Mic,
  Pencil,
  Phone,
  RotateCcw,
  Save,
  Search,
  Share2,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { adminApi } from "@/lib/api";
import type { Alumni, ApprovalStatus, Department, Institution } from "@/types";
import AlumniAvatar, {
  resolveAlumniPhoto,
} from "@/components/admin/AlumniAvatar";

type WorkbenchTab = "PENDING" | "NEEDS_ACTION" | "REJECTED";

const TABS: Array<{ key: WorkbenchTab; label: string }> = [
  { key: "PENDING", label: "Pending Review" },
  { key: "NEEDS_ACTION", label: "Needs Action" },
  { key: "REJECTED", label: "Rejected" },
];

const CORRECTION_PRESETS = [
  "Upload a clear profile photo",
  "Select correct campus",
  "Verify batch/branch",
  "Add valid role or company details",
];

const REJECTION_PRESETS = [
  "Duplicate registration record",
  "Unable to verify campus or batch",
  "Test or spam submission",
];

const EMPLOYMENT_SECTORS = [
  { value: "", label: "Select sector (optional)" },
  { value: "GOVERNMENT", label: "Government" },
  { value: "PSU", label: "PSU" },
  { value: "PRIVATE", label: "Private" },
  { value: "BUSINESS", label: "Business" },
  { value: "SELF_EMPLOYED", label: "Self Employed" },
  { value: "HIGHER_EDUCATION", label: "Higher Education" },
  { value: "JOB_SEEKING", label: "Job Seeking" },
  { value: "RETIRED", label: "Retired" },
  { value: "OTHER", label: "Other" },
];

interface QueueCounts {
  PENDING: number;
  NEEDS_ACTION: number;
  REJECTED: number;
}

interface DuplicateMatch {
  _id: string;
  publicId?: string;
  name: string;
  email?: string;
  phone?: string;
  batch?: string;
  department?: string;
  approvalStatus: string;
  visibilityStatus: string;
  institutionId?: { name?: string; shortName?: string } | null;
  matchedOn: string[];
}

interface EditFormState {
  name: string;
  phone: string;
  institutionId: string;
  departmentId: string;
  batch: string;
  role: string;
  company: string;
  employmentSector: string;
  location: string;
  linkedin: string;
  skills: string;
  bio: string;
  availableForMentorship: boolean;
  availableForReferrals: boolean;
  availableForGuestLecture: boolean;
  allowContactRequests: boolean;
  clearPhoto: boolean;
}

const INPUT_DARK =
  "w-full h-10 px-3 rounded-xl bg-[#0A0D09] border border-[#EBE7E2]/15 text-sm text-[#EBE7E2] placeholder:text-[#EBE7E2]/35 outline-none focus:border-[#C6F432] focus:ring-2 focus:ring-[#C6F432]/20 transition-all";

const LABEL_DARK =
  "block text-[11px] font-semibold uppercase tracking-wider text-[#EBE7E2]/50 mb-1.5";

function getInstitutionIdString(item: Alumni): string {
  if (!item.institutionId) return "";
  if (typeof item.institutionId === "string") return item.institutionId;
  return item.institutionId._id || "";
}

function getDepartmentIdString(item: Alumni): string {
  if (!item.departmentId) return "";
  if (typeof item.departmentId === "string") return item.departmentId;
  return item.departmentId._id || "";
}

function getInstitutionDisplay(item: Alumni): {
  id: string;
  name: string;
  shortName: string;
  isUnassigned: boolean;
} {
  if (typeof item.institutionId === "object" && item.institutionId) {
    return {
      id: item.institutionId._id,
      name: item.institutionId.name || item.institutionId.shortName,
      shortName: item.institutionId.shortName || item.institutionId.name,
      isUnassigned: false,
    };
  }
  return {
    id: "",
    name: "Unassigned Campus",
    shortName: "Unassigned Campus",
    isUnassigned: true,
  };
}

function getEffectiveStatus(item: Alumni): ApprovalStatus {
  const raw = (item.approvalStatus || item.status || "PENDING").toUpperCase();
  if (
    raw === "PENDING" ||
    raw === "UNDER_REVIEW" ||
    raw === "CORRECTION_REQUIRED" ||
    raw === "APPROVED" ||
    raw === "REJECTED"
  ) {
    return raw;
  }
  return "PENDING";
}

function computeCompleteness(item: Alumni): number {
  const checks = [
    Boolean(resolveAlumniPhoto(item)),
    Boolean(item.name?.trim()),
    Boolean(item.email?.trim()),
    Boolean(item.phone?.trim()),
    Boolean(typeof item.institutionId === "object" && item.institutionId),
    Boolean(item.department?.trim()),
    Boolean(item.batch?.trim()),
    Boolean(
      (
        item.currentDesignation ||
        item.role ||
        item.currentCompany ||
        item.company
      )?.trim()
    ),
    Boolean((item.currentCity || item.location)?.trim()),
    Boolean(
      (item.linkedInUrl || item.linkedinProfile || item.linkedin)?.trim()
    ),
    Boolean((item.bio || item.biography)?.trim()),
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

function normalizePhone(raw?: string): string {
  return (raw || "").replace(/\D/g, "").slice(-10);
}

function buildEditForm(item: Alumni): EditFormState {
  return {
    name: item.name || "",
    phone: item.phone || "",
    institutionId: getInstitutionIdString(item),
    departmentId: getDepartmentIdString(item),
    batch: item.batch || "",
    role: item.currentDesignation || item.role || "",
    company: item.currentCompany || item.company || "",
    employmentSector: item.employmentSector || "",
    location: item.currentCity || item.location || "",
    linkedin: item.linkedInUrl || item.linkedinProfile || item.linkedin || "",
    skills: Array.isArray(item.skills) ? item.skills.join(", ") : "",
    bio: item.bio || item.biography || "",
    availableForMentorship: Boolean(item.availableForMentorship),
    availableForReferrals: Boolean(item.availableForReferrals),
    availableForGuestLecture: Boolean(item.availableForGuestLecture),
    allowContactRequests: Boolean(item.allowContactRequests),
    clearPhoto: false,
  };
}

export default function AdminApprovalsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<WorkbenchTab>("PENDING");
  const [rows, setRows] = useState<Alumni[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [counts, setCounts] = useState<QueueCounts>({
    PENDING: 0,
    NEEDS_ACTION: 0,
    REJECTED: 0,
  });

  // Left-rail search & campus filter
  const [searchQuery, setSearchQuery] = useState("");
  const [campusFilter, setCampusFilter] = useState<string>("ALL");

  // Institutions & Departments for Edit Mode + Campus Filter
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [editDepartments, setEditDepartments] = useState<Department[]>([]);
  const [loadingDepts, setLoadingDepts] = useState(false);

  // Inline Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [editForm, setEditForm] = useState<EditFormState | null>(null);
  const [savingMode, setSavingMode] = useState<"save" | "save_approve" | null>(
    null
  );
  const campusSelectRef = useRef<HTMLSelectElement | null>(null);

  // Backend duplicate check for selected applicant
  const [dbDuplicates, setDbDuplicates] = useState<DuplicateMatch[]>([]);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    tone: "success" | "amber" | "danger";
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [popoverAction, setPopoverAction] = useState<
    "CORRECTION_REQUIRED" | "REJECTED" | null
  >(null);
  const [reasonText, setReasonText] = useState("");
  const [deepLinkTargetId, setDeepLinkTargetId] = useState<string | null>(null);

  // Read optional ?status= and ?selected= deep link params on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const statusParam = params.get("status")?.toUpperCase();
    if (
      statusParam === "UNDER_REVIEW" ||
      statusParam === "CORRECTION_REQUIRED" ||
      statusParam === "NEEDS_ACTION"
    ) {
      setActiveTab("NEEDS_ACTION");
    } else if (statusParam === "REJECTED") {
      setActiveTab("REJECTED");
    } else if (statusParam === "PENDING") {
      setActiveTab("PENDING");
    }
    const selParam = params.get("selected");
    if (selParam) {
      setDeepLinkTargetId(selParam);
    }
  }, []);

  const showToast = useCallback(
    (message: string, tone: "success" | "amber" | "danger" = "success") => {
      const id = Date.now();
      setToast({ id, message, tone });
      window.setTimeout(() => {
        setToast((curr) => (curr?.id === id ? null : curr));
      }, 3200);
    },
    []
  );

  // Load institutions once for campus filter & edit dropdown
  useEffect(() => {
    const token = localStorage.getItem("adminToken");
    if (!token) return;
    void adminApi
      .getInstitutions(token)
      .then((res) => {
        if (Array.isArray(res?.data)) {
          setInstitutions(res.data as Institution[]);
        }
      })
      .catch(() => {
        // Non-blocking
      });
  }, []);

  const loadQueue = useCallback(async () => {
    const token = localStorage.getItem("adminToken");
    if (!token) {
      router.push("/admin-portal-2025");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const statsPromise = adminApi.getDashboardStats(token).catch(() => null);
      let list: Alumni[] = [];

      if (activeTab === "NEEDS_ACTION") {
        const [underRes, corrRes, statsRes] = await Promise.all([
          adminApi.getAlumniDirectory(token, {
            approvalStatus: "UNDER_REVIEW",
            limit: 50,
          }),
          adminApi.getAlumniDirectory(token, {
            approvalStatus: "CORRECTION_REQUIRED",
            limit: 50,
          }),
          statsPromise,
        ]);
        const merged = [
          ...((underRes?.data || []) as Alumni[]),
          ...((corrRes?.data || []) as Alumni[]),
        ];
        const seen = new Set<string>();
        list = merged.filter((item) => {
          if (seen.has(item._id)) return false;
          seen.add(item._id);
          return true;
        });
        if (statsRes?.data) {
          const d = statsRes.data as {
            pendingApprovals?: number;
            underReview?: number;
            correctionRequests?: number;
            rejectedApplications?: number;
          };
          setCounts({
            PENDING: d.pendingApprovals ?? 0,
            NEEDS_ACTION: (d.underReview ?? 0) + (d.correctionRequests ?? 0),
            REJECTED: d.rejectedApplications ?? 0,
          });
        }
      } else {
        const [queueRes, statsRes] = await Promise.all([
          adminApi.getAlumniDirectory(token, {
            approvalStatus: activeTab,
            limit: 50,
          }),
          statsPromise,
        ]);
        list = (queueRes?.data || []) as Alumni[];
        if (statsRes?.data) {
          const d = statsRes.data as {
            pendingApprovals?: number;
            underReview?: number;
            correctionRequests?: number;
            rejectedApplications?: number;
          };
          setCounts({
            PENDING: d.pendingApprovals ?? 0,
            NEEDS_ACTION: (d.underReview ?? 0) + (d.correctionRequests ?? 0),
            REJECTED: d.rejectedApplications ?? 0,
          });
        }
      }

      setRows(list);
      setSelectedId((prev) => {
        if (deepLinkTargetId && list.some((r) => r._id === deepLinkTargetId)) {
          return deepLinkTargetId;
        }
        if (prev && list.some((r) => r._id === prev)) {
          return prev;
        }
        return list[0]?._id || null;
      });
      if (deepLinkTargetId) {
        setDeepLinkTargetId(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load verification queue"
      );
    } finally {
      setIsLoading(false);
    }
  }, [router, activeTab, deepLinkTargetId]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  // Left-rail filtered list
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((item) => {
      const inst = getInstitutionDisplay(item);
      if (campusFilter === "UNASSIGNED" && !inst.isUnassigned) return false;
      if (
        campusFilter !== "ALL" &&
        campusFilter !== "UNASSIGNED" &&
        inst.id !== campusFilter
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.name,
        item.email,
        item.phone,
        item.batch,
        item.department,
        item.currentCompany || item.company,
        inst.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, searchQuery, campusFilter]);

  // Queue-level duplicate dots for left rail
  const queueDuplicateIds = useMemo(() => {
    const emailMap = new Map<string, string[]>();
    const phoneMap = new Map<string, string[]>();
    for (const r of rows) {
      const em = (r.email || "").trim().toLowerCase();
      if (em) emailMap.set(em, [...(emailMap.get(em) || []), r._id]);
      const ph = normalizePhone(r.phone);
      if (ph.length >= 10)
        phoneMap.set(ph, [...(phoneMap.get(ph) || []), r._id]);
    }
    const dups = new Set<string>();
    for (const ids of emailMap.values()) {
      if (ids.length > 1) ids.forEach((id) => dups.add(id));
    }
    for (const ids of phoneMap.values()) {
      if (ids.length > 1) ids.forEach((id) => dups.add(id));
    }
    return dups;
  }, [rows]);

  const selectedAlumni = useMemo(
    () =>
      filteredRows.find((r) => r._id === selectedId) ||
      filteredRows[0] ||
      null,
    [filteredRows, selectedId]
  );

  // Fetch backend duplicate matches against entire directory (including Published alumni)
  useEffect(() => {
    if (!selectedAlumni?._id) return;
    const token = localStorage.getItem("adminToken");
    if (!token) return;
    let cancelled = false;
    void adminApi
      .getAlumniDuplicates(selectedAlumni._id, token)
      .then((res) => {
        if (cancelled) return;
        const data = res?.data as { matches?: DuplicateMatch[] } | undefined;
        setDbDuplicates(Array.isArray(data?.matches) ? data.matches : []);
      })
      .catch(() => {
        if (!cancelled) setDbDuplicates([]);
      })
      .finally(() => {
        if (!cancelled) setCheckingDuplicates(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedAlumni?._id]);

  // Load campus-scoped departments whenever editForm.institutionId changes
  const editInstitutionId = editForm?.institutionId || "";
  useEffect(() => {
    if (!isEditing || !editInstitutionId) return;
    const token = localStorage.getItem("adminToken");
    if (!token) return;
    let cancelled = false;
    void adminApi
      .getDepartments(token, editInstitutionId)
      .then((res) => {
        if (cancelled) return;
        const list = (res?.data || []) as Department[];
        setEditDepartments(list);
      })
      .catch(() => {
        if (!cancelled) setEditDepartments([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingDepts(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEditing, editInstitutionId]);

  const editBatchOptions = useMemo(() => {
    const inst = institutions.find((i) => i._id === editInstitutionId);
    const currentYear = new Date().getFullYear();
    const minYear = inst?.establishedYear || 1963;
    const length = Math.max(currentYear - minYear + 1, 1);
    return Array.from({ length }, (_, i) => String(currentYear - i));
  }, [institutions, editInstitutionId]);

  const enterEditMode = useCallback(
    (item: Alumni, focusCampus = false) => {
      const initial = buildEditForm(item);
      setEditForm(initial);
      setIsDirty(false);
      setIsEditing(true);
      setPopoverAction(null);
      if (initial.institutionId) {
        setLoadingDepts(true);
      } else {
        setEditDepartments([]);
      }
      if (focusCampus) {
        window.setTimeout(() => {
          campusSelectRef.current?.focus();
        }, 60);
      }
    },
    []
  );

  const cancelEditMode = useCallback(() => {
    setIsEditing(false);
    setIsDirty(false);
    setEditForm(null);
  }, []);

  const selectApplicantSafe = useCallback(
    (nextId: string) => {
      if (nextId === selectedAlumni?._id) return;
      if (isEditing && isDirty) {
        const ok = window.confirm(
          "You have unsaved edits for this applicant. Discard changes and switch?"
        );
        if (!ok) return;
      }
      cancelEditMode();
      setPopoverAction(null);
      setError(null);
      setDbDuplicates([]);
      setCheckingDuplicates(true);
      setSelectedId(nextId);
    },
    [selectedAlumni?._id, isEditing, isDirty, cancelEditMode]
  );

  const handleTransition = useCallback(
    async (item: Alumni, toStatus: ApprovalStatus, reason?: string) => {
      // Campus & Branch Approval Guardrail
      if (toStatus === "APPROVED") {
        const inst = getInstitutionDisplay(item);
        const deptId = getDepartmentIdString(item);
        if (inst.isUnassigned || !deptId || !item.batch?.trim()) {
          setError(
            "Assign a valid Campus, Branch, and Batch Year before approving this profile."
          );
          enterEditMode(item, true);
          return;
        }
      }

      const token = localStorage.getItem("adminToken");
      if (!token) return;
      setBusyId(item._id);
      setError(null);
      try {
        const currentEffStatus = getEffectiveStatus(item);
        await adminApi.reviewAlumni(
          item._id,
          {
            toStatus,
            reason,
            expectedStatus: currentEffStatus,
          },
          token
        );

        const staysInTab =
          activeTab === "NEEDS_ACTION" &&
          (toStatus === "UNDER_REVIEW" || toStatus === "CORRECTION_REQUIRED");

        if (staysInTab) {
          setRows((prev) =>
            prev.map((r) =>
              r._id === item._id
                ? {
                    ...r,
                    approvalStatus: toStatus,
                    correctionReason:
                      toStatus === "CORRECTION_REQUIRED" ? reason : r.correctionReason,
                  }
                : r
            )
          );
        } else {
          setRows((prev) => {
            const idx = prev.findIndex((r) => r._id === item._id);
            const nextRows = prev.filter((r) => r._id !== item._id);
            const nextSelected =
              nextRows[Math.min(idx, nextRows.length - 1)]?._id || null;
            setSelectedId(nextSelected);
            return nextRows;
          });

          setCounts((prev) => {
            const next = { ...prev };
            next[activeTab] = Math.max(0, next[activeTab] - 1);
            if (
              toStatus === "UNDER_REVIEW" ||
              toStatus === "CORRECTION_REQUIRED"
            ) {
              next.NEEDS_ACTION += 1;
            } else if (toStatus === "REJECTED") {
              next.REJECTED += 1;
            }
            return next;
          });
        }

        setPopoverAction(null);
        setReasonText("");
        cancelEditMode();

        const actionLabel =
          toStatus === "APPROVED"
            ? `Approved ${item.name}`
            : toStatus === "CORRECTION_REQUIRED"
              ? `Requested correction for ${item.name}`
              : toStatus === "UNDER_REVIEW"
                ? `Marked ${item.name} under review`
                : `Rejected ${item.name}`;

        showToast(
          actionLabel,
          toStatus === "APPROVED"
            ? "success"
            : toStatus === "REJECTED"
              ? "danger"
              : "amber"
        );

        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("admin-pending-updated"));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Review action failed");
      } finally {
        setBusyId(null);
      }
    },
    [activeTab, enterEditMode, cancelEditMode, showToast]
  );

  const handleSaveEdit = async (andApprove: boolean) => {
    if (!selectedAlumni || !editForm) return;

    if (!editForm.name.trim()) {
      setError("Full name is required.");
      return;
    }
    if (andApprove) {
      if (
        !editForm.institutionId ||
        !editForm.departmentId ||
        !editForm.batch.trim()
      ) {
        setError(
          "Please select a valid Campus, Branch, and Batch Year to approve."
        );
        campusSelectRef.current?.focus();
        return;
      }
    }

    const token = localStorage.getItem("adminToken");
    if (!token) return;
    setSavingMode(andApprove ? "save_approve" : "save");
    setError(null);

    try {
      const skillsArray = editForm.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload: Record<string, unknown> = {
        name: editForm.name.trim(),
        phone: editForm.phone.trim(),
        role: editForm.role.trim(),
        company: editForm.company.trim(),
        employmentSector: editForm.employmentSector || null,
        location: editForm.location.trim(),
        linkedin: editForm.linkedin.trim(),
        bio: editForm.bio.trim(),
        skills: skillsArray,
        availableForMentorship: editForm.availableForMentorship,
        availableForReferrals: editForm.availableForReferrals,
        availableForGuestLecture: editForm.availableForGuestLecture,
        allowContactRequests: editForm.allowContactRequests,
      };

      if (editForm.institutionId) {
        payload.institutionId = editForm.institutionId;
      }
      if (editForm.departmentId) {
        payload.departmentId = editForm.departmentId;
      }
      if (editForm.batch.trim()) {
        payload.batch = editForm.batch.trim();
      }
      if (editForm.clearPhoto) {
        payload.clearPhoto = true;
      }

      const updateRes = await adminApi.update(
        selectedAlumni._id,
        payload,
        token
      );
      const updatedRecord = (updateRes?.data || selectedAlumni) as Alumni;

      // Update local row state immediately
      setRows((prev) =>
        prev.map((r) => (r._id === updatedRecord._id ? updatedRecord : r))
      );

      if (andApprove) {
        await handleTransition(updatedRecord, "APPROVED");
      } else {
        cancelEditMode();
        showToast(`Saved changes for ${updatedRecord.name}`, "success");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save profile changes"
      );
    } finally {
      setSavingMode(null);
    }
  };

  // Keyboard shortcuts: ↑ ↓ A E C R Esc
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isTyping =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable;

      if (e.key === "Escape") {
        if (popoverAction) {
          setPopoverAction(null);
          setReasonText("");
        } else if (isEditing && !isDirty) {
          cancelEditMode();
        }
        return;
      }

      if (isTyping || !selectedAlumni || busyId || savingMode) return;

      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const idx = filteredRows.findIndex((r) => r._id === selectedAlumni._id);
        if (idx === -1) return;
        const nextIdx =
          e.key === "ArrowDown"
            ? Math.min(filteredRows.length - 1, idx + 1)
            : Math.max(0, idx - 1);
        selectApplicantSafe(filteredRows[nextIdx]._id);
        return;
      }

      const key = e.key.toLowerCase();
      if (key === "e") {
        e.preventDefault();
        if (isEditing) {
          if (!isDirty) cancelEditMode();
        } else {
          enterEditMode(selectedAlumni);
        }
        return;
      }

      if (isEditing) return;

      if (key === "a") {
        e.preventDefault();
        void handleTransition(selectedAlumni, "APPROVED");
      } else if (key === "c") {
        e.preventDefault();
        setPopoverAction("CORRECTION_REQUIRED");
        setReasonText("");
      } else if (key === "r" && activeTab !== "REJECTED") {
        e.preventDefault();
        setPopoverAction("REJECTED");
        setReasonText("");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    filteredRows,
    selectedAlumni,
    busyId,
    savingMode,
    activeTab,
    popoverAction,
    isEditing,
    isDirty,
    enterEditMode,
    cancelEditMode,
    selectApplicantSafe,
    handleTransition,
  ]);

  const selectedPhoto = resolveAlumniPhoto(selectedAlumni);
  const selectedInst = selectedAlumni
    ? getInstitutionDisplay(selectedAlumni)
    : null;
  const selectedDeptId = selectedAlumni
    ? getDepartmentIdString(selectedAlumni)
    : "";
  const selectedLinkedin =
    selectedAlumni?.linkedInUrl ||
    selectedAlumni?.linkedinProfile ||
    selectedAlumni?.linkedin ||
    "";
  const selectedCompleteness = selectedAlumni
    ? computeCompleteness(selectedAlumni)
    : 0;
  const selectedNeedsCampusFix = Boolean(
    selectedAlumni &&
      (selectedInst?.isUnassigned || !selectedDeptId || !selectedAlumni.batch)
  );
  const selectedEffStatus = selectedAlumni
    ? getEffectiveStatus(selectedAlumni)
    : "PENDING";

  const updateField = <K extends keyof EditFormState>(
    field: K,
    val: EditFormState[K]
  ) => {
    setEditForm((prev) => (prev ? { ...prev, [field]: val } : prev));
    setIsDirty(true);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto text-[#EBE7E2]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#EBE7E2]">
            Alumni Verification Queue
          </h1>
          <p className="text-sm text-[#EBE7E2]/60 mt-1">
            Review photos, fix campus details inline, and approve new alumni
            profiles.
          </p>
        </div>

        {/* Keyboard shortcut legend */}
        <div className="hidden xl:flex items-center gap-2 text-[11px] text-[#EBE7E2]/45 bg-[#131711] border border-[#EBE7E2]/[0.08] px-3.5 py-1.5 rounded-full">
          <kbd className="px-1.5 py-0.5 rounded bg-[#EBE7E2]/[0.08] text-[#EBE7E2]/80 font-mono">
            ↑↓
          </kbd>
          <span>Queue</span>
          <kbd className="px-1.5 py-0.5 rounded bg-[#C6F432]/15 text-[#C6F432] font-mono">
            A
          </kbd>
          <span>Approve</span>
          <kbd className="px-1.5 py-0.5 rounded bg-[#EBE7E2]/12 text-[#EBE7E2] font-mono">
            E
          </kbd>
          <span>Edit</span>
          <kbd className="px-1.5 py-0.5 rounded bg-[#FFB800]/15 text-[#FFB800] font-mono">
            C
          </kbd>
          <span>Correction</span>
        </div>
      </div>

      {/* 3-Tab Segmented Pill Bar */}
      <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#131711] border border-[#EBE7E2]/[0.08] mb-5">
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          const count = counts[tab.key] ?? 0;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                if (isEditing && isDirty) {
                  if (
                    !window.confirm(
                      "Discard unsaved edits and switch tabs?"
                    )
                  ) {
                    return;
                  }
                }
                cancelEditMode();
                setPopoverAction(null);
                setReasonText("");
                setActiveTab(tab.key);
              }}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-150 inline-flex items-center gap-2 cursor-pointer ${
                active
                  ? "bg-[#F43F9E]/15 text-[#EBE7E2] border border-[#F43F9E]/40 shadow-[0_0_16px_rgba(244,63,158,0.14)]"
                  : "text-[#EBE7E2]/60 hover:text-[#EBE7E2] hover:bg-[#EBE7E2]/[0.04] border border-transparent"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                  active
                    ? "bg-[#F43F9E] text-[#0A0D09]"
                    : "bg-[#EBE7E2]/[0.08] text-[#EBE7E2]/65"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-[#FF4D5E]/12 border border-[#FF4D5E]/35 text-[#FF4D5E] px-4 py-3 text-sm font-medium flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-[#FF4D5E]/80 hover:text-[#FF4D5E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Split-Pane Workbench */}
      {isLoading ? (
        <div className="rounded-2xl bg-[#131711] border border-[#EBE7E2]/[0.08] py-20 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-[#C6F432] animate-spin" />
          <p className="text-sm text-[#EBE7E2]/60">
            Loading verification queue...
          </p>
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl bg-[#131711] border border-[#EBE7E2]/[0.08] py-16 px-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#C6F432]/12 border border-[#C6F432]/25 flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-6 h-6 text-[#C6F432]" />
          </div>
          <h2 className="text-lg font-semibold text-[#EBE7E2]">
            All caught up!
          </h2>
          <p className="text-sm text-[#EBE7E2]/60 mt-1">
            No alumni submissions in{" "}
            <span className="text-[#EBE7E2] font-medium">
              {TABS.find((t) => t.key === activeTab)?.label}
            </span>
            .
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:h-[calc(100vh-215px)] lg:min-h-[580px]">
          {/* LEFT RAIL: Search + Campus Filter + Applicant List */}
          <div className="lg:col-span-4 rounded-2xl bg-[#131711] border border-[#EBE7E2]/[0.08] flex flex-col overflow-hidden">
            {/* Search & Campus Filter */}
            <div className="p-3 border-b border-[#EBE7E2]/[0.08] space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#EBE7E2]/40 absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, email, batch..."
                  className="w-full h-9 pl-8 pr-3 rounded-xl bg-[#0A0D09] border border-[#EBE7E2]/12 text-xs text-[#EBE7E2] placeholder:text-[#EBE7E2]/40 outline-none focus:border-[#F43F9E]"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <select
                  aria-label="Filter queue by campus"
                  value={campusFilter}
                  onChange={(e) => setCampusFilter(e.target.value)}
                  className="flex-1 h-8 px-2.5 rounded-lg bg-[#0A0D09] border border-[#EBE7E2]/12 text-xs text-[#EBE7E2]/85 outline-none focus:border-[#F43F9E] cursor-pointer"
                >
                  <option value="ALL">All Campuses ({rows.length})</option>
                  <option value="UNASSIGNED">Unassigned Campus Only</option>
                  {institutions.map((inst) => (
                    <option key={inst._id} value={inst._id}>
                      {inst.shortName || inst.name}
                    </option>
                  ))}
                </select>
                <span className="text-[11px] font-semibold text-[#EBE7E2]/45 tabular-nums shrink-0">
                  {filteredRows.length} shown
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-2 max-h-[340px] lg:max-h-none">
              {filteredRows.length === 0 ? (
                <p className="text-xs text-[#EBE7E2]/50 text-center py-8">
                  No applicants match your filter.
                </p>
              ) : (
                <AnimatePresence mode="popLayout">
                  {filteredRows.map((item) => {
                    const isSelected = selectedAlumni?._id === item._id;
                    const inst = getInstitutionDisplay(item);
                    const photoUrl = resolveAlumniPhoto(item);
                    const hasNoPhoto = !photoUrl;
                    const hasRedFlag =
                      inst.isUnassigned || queueDuplicateIds.has(item._id);
                    const eff = getEffectiveStatus(item);

                    return (
                      <motion.button
                        key={item._id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 24 }}
                        transition={{ duration: 0.22 }}
                        type="button"
                        onClick={() => selectApplicantSafe(item._id)}
                        className={`w-full text-left p-3 rounded-xl border transition-all duration-150 flex items-center gap-3 cursor-pointer ${
                          isSelected
                            ? "bg-[#F43F9E]/12 border-[#F43F9E]/45 shadow-[0_0_20px_rgba(244,63,158,0.12)]"
                            : "bg-[#0A0D09]/50 border-[#EBE7E2]/[0.06] hover:border-[#EBE7E2]/20 hover:bg-[#EBE7E2]/[0.03]"
                        }`}
                      >
                        <AlumniAvatar
                          src={photoUrl}
                          name={item.name}
                          size="md"
                          enableLightbox={false}
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#EBE7E2] truncate">
                              {item.name}
                            </p>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {hasNoPhoto && (
                                <span
                                  title="No profile photo"
                                  className="w-2 h-2 rounded-full bg-[#FFB800]"
                                />
                              )}
                              {hasRedFlag && (
                                <span
                                  title={
                                    queueDuplicateIds.has(item._id)
                                      ? "Possible duplicate"
                                      : "Unassigned campus"
                                  }
                                  className="w-2 h-2 rounded-full bg-[#FF4D5E]"
                                />
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-[#EBE7E2]/65 truncate mt-0.5">
                            {item.department} • Batch {item.batch}
                          </p>
                          <div className="flex items-center justify-between gap-2 mt-0.5">
                            <p
                              className={`text-[11px] truncate ${
                                inst.isUnassigned
                                  ? "text-[#FF4D5E]"
                                  : "text-[#EBE7E2]/45"
                              }`}
                            >
                              {inst.shortName}
                            </p>
                            {activeTab === "NEEDS_ACTION" && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FFB800]/15 text-[#FFB800] shrink-0">
                                {eff === "CORRECTION_REQUIRED"
                                  ? "Correction"
                                  : "Reviewing"}
                              </span>
                            )}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>
          </div>

          {/* RIGHT PANE: Inspection Dossier / Inline Edit + Sticky Action Bar */}
          <div className="lg:col-span-8 rounded-2xl bg-[#131711] border border-[#EBE7E2]/[0.08] flex flex-col overflow-hidden relative">
            <AnimatePresence mode="wait">
              {selectedAlumni && selectedInst && (
                <motion.div
                  key={`${selectedAlumni._id}-${isEditing ? "edit" : "view"}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5"
                >
                  {/* Top Identity Header */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-5 border-b border-[#EBE7E2]/[0.08]">
                    <div className="flex flex-col items-center gap-2 shrink-0">
                      <AlumniAvatar
                        src={
                          isEditing && editForm?.clearPhoto ? "" : selectedPhoto
                        }
                        name={isEditing && editForm ? editForm.name : selectedAlumni.name}
                        size="xl"
                        glowRing={
                          Boolean(selectedPhoto) && !(isEditing && editForm?.clearPhoto)
                        }
                        showNoPhotoIndicator
                      />

                      {isEditing && selectedPhoto && editForm && (
                        <button
                          type="button"
                          onClick={() =>
                            updateField("clearPhoto", !editForm.clearPhoto)
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                            editForm.clearPhoto
                              ? "bg-[#EBE7E2]/10 border-[#EBE7E2]/25 text-[#EBE7E2]"
                              : "bg-[#FF4D5E]/12 border-[#FF4D5E]/35 text-[#FF4D5E] hover:bg-[#FF4D5E]/20"
                          }`}
                        >
                          {editForm.clearPhoto ? (
                            <>
                              <RotateCcw className="w-3 h-3" />
                              <span>Undo Remove</span>
                            </>
                          ) : (
                            <>
                              <Trash2 className="w-3 h-3" />
                              <span>Remove Photo</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 w-full">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              selectedInst.isUnassigned
                                ? "bg-[#FF4D5E]/15 text-[#FF4D5E] border border-[#FF4D5E]/30"
                                : "bg-[#EBE7E2]/[0.08] text-[#EBE7E2] border border-[#EBE7E2]/15"
                            }`}
                          >
                            <Building2 className="w-3 h-3" />
                            <span>{selectedInst.shortName}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#C6F432]/12 border border-[#C6F432]/25 text-[#C6F432] text-xs font-semibold tabular-nums">
                            <GraduationCap className="w-3 h-3" />
                            <span>Batch {selectedAlumni.batch}</span>
                          </span>
                          {isEditing && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#F43F9E]/15 border border-[#F43F9E]/35 text-[#F43F9E] text-xs font-semibold">
                              Editing Mode
                            </span>
                          )}
                        </div>

                        {/* Subtle secondary header actions (Under Review / Edit toggle) */}
                        {!isEditing && (
                          <div className="flex items-center gap-2">
                            {selectedEffStatus === "PENDING" && (
                              <button
                                type="button"
                                disabled={busyId === selectedAlumni._id}
                                onClick={() =>
                                  void handleTransition(
                                    selectedAlumni,
                                    "UNDER_REVIEW"
                                  )
                                }
                                className="px-2.5 py-1 rounded-lg bg-[#EBE7E2]/[0.05] hover:bg-[#EBE7E2]/[0.12] text-[11px] font-medium text-[#EBE7E2]/70 hover:text-[#EBE7E2] inline-flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <Clock className="w-3 h-3" />
                                <span>Mark Under Review</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => enterEditMode(selectedAlumni)}
                              className="px-2.5 py-1 rounded-lg bg-[#EBE7E2]/[0.08] hover:bg-[#EBE7E2]/[0.15] text-[11px] font-semibold text-[#EBE7E2] inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3 h-3 text-[#C6F432]" />
                              <span>Edit Details</span>
                            </button>
                          </div>
                        )}
                      </div>

                      <h2 className="text-2xl font-bold text-[#EBE7E2] tracking-tight truncate">
                        {selectedAlumni.name}
                      </h2>
                      <p className="text-sm text-[#EBE7E2]/65 mt-0.5">
                        {selectedAlumni.department}
                        {selectedAlumni.currentDesignation ||
                        selectedAlumni.role
                          ? ` • ${selectedAlumni.currentDesignation || selectedAlumni.role}`
                          : ""}
                        {selectedAlumni.currentCompany || selectedAlumni.company
                          ? ` at ${selectedAlumni.currentCompany || selectedAlumni.company}`
                          : ""}
                      </p>

                      {/* Profile Completeness Bar */}
                      <div className="mt-3 max-w-sm">
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="text-[#EBE7E2]/55 font-medium">
                            Profile Completeness
                          </span>
                          <span className="font-bold text-[#C6F432] tabular-nums">
                            {selectedCompleteness}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#0A0D09] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#F43F9E] to-[#C6F432] transition-all duration-300"
                            style={{ width: `${selectedCompleteness}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Anomaly / Trust Strip + One-Click Fix Campus */}
                  {!isEditing &&
                    (!selectedPhoto ||
                      selectedNeedsCampusFix ||
                      Boolean(selectedLinkedin)) && (
                      <div className="flex flex-wrap items-center gap-2">
                        {selectedNeedsCampusFix && (
                          <div className="inline-flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-full bg-[#FF4D5E]/12 border border-[#FF4D5E]/35 text-[#FF4D5E] text-xs font-semibold">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>
                              {selectedInst.isUnassigned
                                ? "Unassigned Campus"
                                : "Branch / Batch Missing"}
                            </span>
                            <button
                              type="button"
                              onClick={() => enterEditMode(selectedAlumni, true)}
                              className="ml-1 px-2.5 py-0.5 rounded-full bg-[#FF4D5E] text-white hover:brightness-110 text-[11px] font-bold transition-all cursor-pointer"
                            >
                              Fix Campus →
                            </button>
                          </div>
                        )}
                        {!selectedPhoto && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFB800]/12 border border-[#FFB800]/30 text-[#FFB800] text-xs font-semibold">
                            <ImageOff className="w-3.5 h-3.5" />
                            <span>No Profile Photo</span>
                          </span>
                        )}
                        {selectedLinkedin && (
                          <a
                            href={selectedLinkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C6F432]/12 border border-[#C6F432]/30 text-[#C6F432] hover:bg-[#C6F432]/20 text-xs font-semibold no-underline transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>LinkedIn Verified</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}

                  {/* Published / Directory Duplicate Detection Card */}
                  {!checkingDuplicates && dbDuplicates.length > 0 && (
                    <div className="rounded-xl bg-[#FF4D5E]/10 border border-[#FF4D5E]/35 p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#FF4D5E]">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>
                            Possible Duplicate Detected ({dbDuplicates.length}{" "}
                            matching{" "}
                            {dbDuplicates.length === 1 ? "record" : "records"}{" "}
                            in directory)
                          </span>
                        </div>
                        {activeTab !== "REJECTED" && !isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setPopoverAction("REJECTED");
                              setReasonText("Duplicate registration record");
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#FF4D5E]/20 hover:bg-[#FF4D5E]/30 text-[#FF4D5E] text-[11px] font-semibold cursor-pointer transition-colors"
                          >
                            Reject as Duplicate
                          </button>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        {dbDuplicates.map((match) => (
                          <div
                            key={match._id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0A0D09]/70 border border-[#EBE7E2]/[0.08] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-[#EBE7E2]">
                                {match.name}
                              </span>
                              <span className="text-[#EBE7E2]/55 ml-2">
                                {match.department} • Batch {match.batch}
                              </span>
                              <span className="ml-2 text-[11px] text-[#FFB800]">
                                Matched on {match.matchedOn.join(" & ")}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  match.approvalStatus === "APPROVED"
                                    ? "bg-[#C6F432]/15 text-[#C6F432]"
                                    : "bg-[#EBE7E2]/10 text-[#EBE7E2]/70"
                                }`}
                              >
                                {match.approvalStatus}
                              </span>
                              {match.publicId &&
                                match.approvalStatus === "APPROVED" && (
                                  <a
                                    href={`/alumni/${match.publicId}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C6F432] hover:underline no-underline"
                                  >
                                    <span>View Profile</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* INLINE EDIT FORM vs READ-ONLY DOSSIER */}
                  {isEditing && editForm ? (
                    <div className="space-y-4">
                      {/* Campus & Academic Details (highlighted at top for fast fixing) */}
                      <div className="rounded-xl bg-[#0A0D09]/70 border border-[#C6F432]/25 p-4 space-y-3.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#C6F432]">
                          Campus &amp; Academic Details
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="sm:col-span-1">
                            <label
                              htmlFor="edit-campus"
                              className={LABEL_DARK}
                            >
                              Campus *
                            </label>
                            <select
                              ref={campusSelectRef}
                              id="edit-campus"
                              value={editForm.institutionId}
                              onChange={(e) => {
                                const nextInstId = e.target.value;
                                updateField("institutionId", nextInstId);
                                updateField("departmentId", "");
                                if (nextInstId) setLoadingDepts(true);
                                else setEditDepartments([]);
                              }}
                              className={`${INPUT_DARK} cursor-pointer`}
                            >
                              <option value="">Select campus...</option>
                              {institutions.map((inst) => (
                                <option key={inst._id} value={inst._id}>
                                  {inst.shortName || inst.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-1">
                            <label
                              htmlFor="edit-department"
                              className={LABEL_DARK}
                            >
                              Branch / Department *
                            </label>
                            <select
                              id="edit-department"
                              disabled={!editForm.institutionId || loadingDepts}
                              value={editForm.departmentId}
                              onChange={(e) =>
                                updateField("departmentId", e.target.value)
                              }
                              className={`${INPUT_DARK} cursor-pointer disabled:opacity-50`}
                            >
                              <option value="">
                                {!editForm.institutionId
                                  ? "Select campus first"
                                  : loadingDepts
                                    ? "Loading branches..."
                                    : "Select branch..."}
                              </option>
                              {editDepartments.map((dept) => (
                                <option key={dept._id} value={dept._id}>
                                  {dept.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-1">
                            <label htmlFor="edit-batch" className={LABEL_DARK}>
                              Batch Year *
                            </label>
                            <select
                              id="edit-batch"
                              value={editForm.batch}
                              onChange={(e) =>
                                updateField("batch", e.target.value)
                              }
                              className={`${INPUT_DARK} cursor-pointer`}
                            >
                              <option value="">Select batch...</option>
                              {editBatchOptions.map((yr) => (
                                <option key={yr} value={yr}>
                                  {yr}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Identity & Contact */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label htmlFor="edit-name" className={LABEL_DARK}>
                            Full Name *
                          </label>
                          <input
                            id="edit-name"
                            type="text"
                            value={editForm.name}
                            onChange={(e) =>
                              updateField("name", e.target.value)
                            }
                            className={INPUT_DARK}
                          />
                        </div>
                        <div>
                          <label htmlFor="edit-phone" className={LABEL_DARK}>
                            Phone Number
                          </label>
                          <input
                            id="edit-phone"
                            type="tel"
                            value={editForm.phone}
                            onChange={(e) =>
                              updateField("phone", e.target.value)
                            }
                            placeholder="+91 98765 43210"
                            className={INPUT_DARK}
                          />
                        </div>
                      </div>

                      {/* Career & Location */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label htmlFor="edit-role" className={LABEL_DARK}>
                            Current Role
                          </label>
                          <input
                            id="edit-role"
                            type="text"
                            value={editForm.role}
                            onChange={(e) =>
                              updateField("role", e.target.value)
                            }
                            placeholder="e.g., Junior Engineer"
                            className={INPUT_DARK}
                          />
                        </div>
                        <div>
                          <label htmlFor="edit-company" className={LABEL_DARK}>
                            Company / Organization
                          </label>
                          <input
                            id="edit-company"
                            type="text"
                            value={editForm.company}
                            onChange={(e) =>
                              updateField("company", e.target.value)
                            }
                            placeholder="e.g., UPPWD / L&T"
                            className={INPUT_DARK}
                          />
                        </div>
                        <div>
                          <label htmlFor="edit-sector" className={LABEL_DARK}>
                            Employment Sector
                          </label>
                          <select
                            id="edit-sector"
                            value={editForm.employmentSector}
                            onChange={(e) =>
                              updateField("employmentSector", e.target.value)
                            }
                            className={`${INPUT_DARK} cursor-pointer`}
                          >
                            {EMPLOYMENT_SECTORS.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label htmlFor="edit-location" className={LABEL_DARK}>
                            Location
                          </label>
                          <input
                            id="edit-location"
                            type="text"
                            value={editForm.location}
                            onChange={(e) =>
                              updateField("location", e.target.value)
                            }
                            placeholder="e.g., Lucknow, Uttar Pradesh"
                            className={INPUT_DARK}
                          />
                        </div>
                      </div>

                      {/* LinkedIn & Skills */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label htmlFor="edit-linkedin" className={LABEL_DARK}>
                            LinkedIn URL
                          </label>
                          <input
                            id="edit-linkedin"
                            type="url"
                            value={editForm.linkedin}
                            onChange={(e) =>
                              updateField("linkedin", e.target.value)
                            }
                            placeholder="https://linkedin.com/in/..."
                            className={INPUT_DARK}
                          />
                        </div>
                        <div>
                          <label htmlFor="edit-skills" className={LABEL_DARK}>
                            Skills (comma-separated)
                          </label>
                          <input
                            id="edit-skills"
                            type="text"
                            value={editForm.skills}
                            onChange={(e) =>
                              updateField("skills", e.target.value)
                            }
                            placeholder="AutoCAD, Surveying, Project Management"
                            className={INPUT_DARK}
                          />
                        </div>
                      </div>

                      {/* Bio */}
                      <div>
                        <label htmlFor="edit-bio" className={LABEL_DARK}>
                          Bio / Campus Memory
                        </label>
                        <textarea
                          id="edit-bio"
                          rows={3}
                          value={editForm.bio}
                          onChange={(e) => updateField("bio", e.target.value)}
                          className="w-full p-3 rounded-xl bg-[#0A0D09] border border-[#EBE7E2]/15 text-sm text-[#EBE7E2] placeholder:text-[#EBE7E2]/35 outline-none focus:border-[#C6F432] resize-none"
                        />
                      </div>

                      {/* Give-Back Toggles */}
                      <div>
                        <p className={LABEL_DARK}>Give-Back Preferences</p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {(
                            [
                              ["availableForMentorship", "Mentor Juniors"],
                              ["availableForReferrals", "Job Referrals"],
                              ["availableForGuestLecture", "Guest Talks"],
                              ["allowContactRequests", "Open to DMs"],
                            ] as const
                          ).map(([field, label]) => {
                            const active = editForm[field];
                            return (
                              <button
                                key={field}
                                type="button"
                                onClick={() => updateField(field, !active)}
                                className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                                  active
                                    ? "bg-[#C6F432]/15 border-[#C6F432]/45 text-[#C6F432]"
                                    : "bg-[#0A0D09] border-[#EBE7E2]/12 text-[#EBE7E2]/60 hover:border-[#EBE7E2]/30"
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Existing Correction/Rejection Reason if present */}
                      {(selectedAlumni.correctionReason ||
                        selectedAlumni.rejectionReason) && (
                        <div className="rounded-xl bg-[#FFB800]/10 border border-[#FFB800]/30 px-4 py-3 text-xs text-[#FFB800]">
                          <span className="font-semibold uppercase tracking-wider mr-1.5">
                            Previous Note:
                          </span>
                          <span>
                            {selectedAlumni.correctionReason ||
                              selectedAlumni.rejectionReason}
                          </span>
                        </div>
                      )}

                      {/* Read-Only Structured Details Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="rounded-xl bg-[#0A0D09]/65 border border-[#EBE7E2]/[0.06] p-3.5">
                          <p className="text-[11px] uppercase tracking-wider text-[#EBE7E2]/45 flex items-center gap-1.5 mb-1">
                            <Mail className="w-3 h-3" /> Email
                          </p>
                          <p className="text-sm font-medium text-[#EBE7E2] break-all">
                            {selectedAlumni.email || "—"}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#0A0D09]/65 border border-[#EBE7E2]/[0.06] p-3.5">
                          <p className="text-[11px] uppercase tracking-wider text-[#EBE7E2]/45 flex items-center gap-1.5 mb-1">
                            <Phone className="w-3 h-3" /> Phone
                          </p>
                          <p className="text-sm font-medium text-[#EBE7E2]">
                            {selectedAlumni.phone || "Not provided"}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#0A0D09]/65 border border-[#EBE7E2]/[0.06] p-3.5">
                          <p className="text-[11px] uppercase tracking-wider text-[#EBE7E2]/45 flex items-center gap-1.5 mb-1">
                            <Building2 className="w-3 h-3" /> Institution
                          </p>
                          <p
                            className={`text-sm font-medium ${
                              selectedInst.isUnassigned
                                ? "text-[#FF4D5E]"
                                : "text-[#EBE7E2]"
                            }`}
                          >
                            {selectedInst.name}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#0A0D09]/65 border border-[#EBE7E2]/[0.06] p-3.5">
                          <p className="text-[11px] uppercase tracking-wider text-[#EBE7E2]/45 flex items-center gap-1.5 mb-1">
                            <GraduationCap className="w-3 h-3" /> Department
                            &amp; Batch
                          </p>
                          <p className="text-sm font-medium text-[#EBE7E2]">
                            {selectedAlumni.department} • Class of{" "}
                            {selectedAlumni.batch}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#0A0D09]/65 border border-[#EBE7E2]/[0.06] p-3.5">
                          <p className="text-[11px] uppercase tracking-wider text-[#EBE7E2]/45 flex items-center gap-1.5 mb-1">
                            <Briefcase className="w-3 h-3" /> Role &amp; Company
                          </p>
                          <p className="text-sm font-medium text-[#EBE7E2]">
                            {selectedAlumni.currentDesignation ||
                            selectedAlumni.role ||
                            selectedAlumni.currentCompany ||
                            selectedAlumni.company
                              ? [
                                  selectedAlumni.currentDesignation ||
                                    selectedAlumni.role,
                                  selectedAlumni.currentCompany ||
                                    selectedAlumni.company,
                                ]
                                  .filter(Boolean)
                                  .join(" at ")
                              : "—"}
                          </p>
                          {selectedAlumni.employmentSector && (
                            <p className="text-xs text-[#EBE7E2]/55 mt-0.5">
                              Sector:{" "}
                              {selectedAlumni.employmentSector.replace(
                                /_/g,
                                " "
                              )}
                            </p>
                          )}
                        </div>

                        <div className="rounded-xl bg-[#0A0D09]/65 border border-[#EBE7E2]/[0.06] p-3.5">
                          <p className="text-[11px] uppercase tracking-wider text-[#EBE7E2]/45 flex items-center gap-1.5 mb-1">
                            <MapPin className="w-3 h-3" /> Location
                          </p>
                          <p className="text-sm font-medium text-[#EBE7E2]">
                            {selectedAlumni.currentCity ||
                              selectedAlumni.location ||
                              "—"}
                          </p>
                        </div>
                      </div>

                      {/* Skills */}
                      {Array.isArray(selectedAlumni.skills) &&
                        selectedAlumni.skills.length > 0 && (
                          <div>
                            <p className="text-[11px] uppercase tracking-wider text-[#EBE7E2]/45 mb-2">
                              Skills
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {selectedAlumni.skills.map((skill) => (
                                <span
                                  key={skill}
                                  className="px-2.5 py-1 rounded-full bg-[#1E241B] border border-[#EBE7E2]/10 text-xs font-medium text-[#EBE7E2]"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                      {/* Give-Back Preferences */}
                      {(selectedAlumni.availableForMentorship ||
                        selectedAlumni.availableForReferrals ||
                        selectedAlumni.availableForGuestLecture ||
                        selectedAlumni.allowContactRequests) && (
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-[#EBE7E2]/45 mb-2">
                            Give-Back Preferences
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {selectedAlumni.availableForMentorship && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F43F9E]/12 border border-[#F43F9E]/25 text-[#F43F9E] text-xs font-semibold">
                                <Users className="w-3 h-3" /> Mentor Juniors
                              </span>
                            )}
                            {selectedAlumni.availableForReferrals && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C6F432]/12 border border-[#C6F432]/25 text-[#C6F432] text-xs font-semibold">
                                <Share2 className="w-3 h-3" /> Job Referrals
                              </span>
                            )}
                            {selectedAlumni.availableForGuestLecture && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBE7E2]/10 border border-[#EBE7E2]/20 text-[#EBE7E2] text-xs font-semibold">
                                <Mic className="w-3 h-3" /> Guest Lectures
                              </span>
                            )}
                            {selectedAlumni.allowContactRequests && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBE7E2]/10 border border-[#EBE7E2]/20 text-[#EBE7E2] text-xs font-semibold">
                                <MessageCircle className="w-3 h-3" /> Open to
                                DMs
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Bio */}
                      {(selectedAlumni.bio || selectedAlumni.biography) && (
                        <div className="rounded-xl bg-[#0A0D09]/65 border border-[#EBE7E2]/[0.06] p-4">
                          <p className="text-[11px] uppercase tracking-wider text-[#EBE7E2]/45 mb-1.5">
                            Bio / Campus Memory
                          </p>
                          <p className="text-sm text-[#EBE7E2]/85 leading-relaxed whitespace-pre-line">
                            {selectedAlumni.bio || selectedAlumni.biography}
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Slide-Up Correction / Reject Popover */}
            <AnimatePresence>
              {popoverAction && selectedAlumni && !isEditing && (
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 18 }}
                  transition={{ duration: 0.18 }}
                  className="border-t border-[#EBE7E2]/15 bg-[#0A0D09]/95 backdrop-blur-md px-5 py-4"
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <p
                      className={`text-sm font-bold ${
                        popoverAction === "CORRECTION_REQUIRED"
                          ? "text-[#FFB800]"
                          : "text-[#FF4D5E]"
                      }`}
                    >
                      {popoverAction === "CORRECTION_REQUIRED"
                        ? `Request Correction — ${selectedAlumni.name}`
                        : `Reject Application — ${selectedAlumni.name}`}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setPopoverAction(null);
                        setReasonText("");
                      }}
                      className="text-[#EBE7E2]/55 hover:text-[#EBE7E2] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 1-click preset chips */}
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {(popoverAction === "CORRECTION_REQUIRED"
                      ? CORRECTION_PRESETS
                      : REJECTION_PRESETS
                    ).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setReasonText(preset)}
                        className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                          reasonText === preset
                            ? popoverAction === "CORRECTION_REQUIRED"
                              ? "bg-[#FFB800]/20 border-[#FFB800] text-[#FFB800]"
                              : "bg-[#FF4D5E]/20 border-[#FF4D5E] text-[#FF4D5E]"
                            : "bg-[#131711] border-[#EBE7E2]/15 text-[#EBE7E2]/75 hover:border-[#EBE7E2]/35"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={reasonText}
                      onChange={(e) => setReasonText(e.target.value)}
                      placeholder="Enter custom note (min 10 chars) or pick a preset..."
                      className="flex-1 h-10 px-3.5 rounded-xl bg-[#131711] border border-[#EBE7E2]/15 text-sm text-[#EBE7E2] placeholder:text-[#EBE7E2]/40 outline-none focus:border-[#F43F9E]"
                    />
                    <button
                      type="button"
                      disabled={
                        !reasonText.trim() || busyId === selectedAlumni._id
                      }
                      onClick={() =>
                        void handleTransition(
                          selectedAlumni,
                          popoverAction,
                          reasonText.trim()
                        )
                      }
                      className={`h-10 px-5 rounded-xl font-semibold text-xs transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        popoverAction === "CORRECTION_REQUIRED"
                          ? "bg-[#FFB800] text-[#0A0D09] hover:brightness-110"
                          : "bg-[#FF4D5E] text-white hover:brightness-110"
                      }`}
                    >
                      Confirm{" "}
                      {popoverAction === "CORRECTION_REQUIRED"
                        ? "Correction"
                        : "Rejection"}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Sticky Bottom Action Bar (Edit Mode vs Focused 4-Action Bar) */}
            {selectedAlumni && (
              <div className="border-t border-[#EBE7E2]/[0.08] bg-[#131711]/95 backdrop-blur-md px-5 py-3.5 flex flex-wrap items-center justify-between gap-2.5">
                {isEditing ? (
                  <>
                    <button
                      type="button"
                      disabled={Boolean(savingMode)}
                      onClick={cancelEditMode}
                      className="h-10 px-4 rounded-xl bg-transparent border border-[#EBE7E2]/15 text-[#EBE7E2]/80 hover:text-[#EBE7E2] text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Cancel
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={Boolean(savingMode)}
                        onClick={() => void handleSaveEdit(false)}
                        className="h-10 px-4 rounded-xl bg-[#EBE7E2]/10 hover:bg-[#EBE7E2]/18 border border-[#EBE7E2]/20 text-[#EBE7E2] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        {savingMode === "save" ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                        <span>Save Changes</span>
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(savingMode)}
                        onClick={() => void handleSaveEdit(true)}
                        className="h-10 px-5 rounded-xl bg-[#C6F432] text-[#0A0D09] hover:brightness-110 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        {savingMode === "save_approve" ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4 stroke-[2.5]" />
                        )}
                        <span>Save &amp; Approve</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === selectedAlumni._id}
                        onClick={() =>
                          void handleTransition(selectedAlumni, "APPROVED")
                        }
                        className="h-10 px-5 rounded-xl bg-[#C6F432] text-[#0A0D09] font-semibold text-xs sm:text-sm hover:brightness-110 transition-all inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        {busyId === selectedAlumni._id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4 stroke-[2.5]" />
                        )}
                        <span>Approve &amp; Publish</span>
                        <kbd className="hidden sm:inline px-1.5 py-0.5 rounded bg-[#0A0D09]/15 text-[10px] font-mono">
                          A
                        </kbd>
                      </button>

                      <button
                        type="button"
                        disabled={busyId === selectedAlumni._id}
                        onClick={() => enterEditMode(selectedAlumni)}
                        className="h-10 px-4 rounded-xl bg-[#EBE7E2]/[0.06] hover:bg-[#EBE7E2]/[0.14] border border-[#EBE7E2]/15 text-[#EBE7E2] font-semibold text-xs sm:text-sm transition-all inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <Pencil className="w-3.5 h-3.5 text-[#C6F432]" />
                        <span>Edit</span>
                        <kbd className="hidden sm:inline px-1.5 py-0.5 rounded bg-[#EBE7E2]/10 text-[10px] font-mono">
                          E
                        </kbd>
                      </button>

                      <button
                        type="button"
                        disabled={busyId === selectedAlumni._id}
                        onClick={() => {
                          setPopoverAction((curr) =>
                            curr === "CORRECTION_REQUIRED"
                              ? null
                              : "CORRECTION_REQUIRED"
                          );
                          setReasonText("");
                        }}
                        className="h-10 px-4 rounded-xl bg-transparent border border-[#FFB800]/50 text-[#FFB800] hover:bg-[#FFB800]/12 font-semibold text-xs sm:text-sm transition-all inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        <span>Request Correction</span>
                        <kbd className="hidden sm:inline px-1.5 py-0.5 rounded bg-[#FFB800]/15 text-[10px] font-mono">
                          C
                        </kbd>
                      </button>
                    </div>

                    {activeTab !== "REJECTED" && (
                      <button
                        type="button"
                        disabled={busyId === selectedAlumni._id}
                        onClick={() => {
                          setPopoverAction((curr) =>
                            curr === "REJECTED" ? null : "REJECTED"
                          );
                          setReasonText("");
                        }}
                        className="h-10 px-4 rounded-xl bg-transparent border border-[#FF4D5E]/50 text-[#FF4D5E] hover:bg-[#FF4D5E]/12 font-semibold text-xs sm:text-sm transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <X className="w-4 h-4" />
                        <span>Reject</span>
                        <kbd className="hidden sm:inline px-1.5 py-0.5 rounded bg-[#FF4D5E]/15 text-[10px] font-mono">
                          R
                        </kbd>
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Dark Glass Action Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-[#131711]/95 backdrop-blur-xl border border-[#EBE7E2]/15 shadow-2xl flex items-center gap-2.5 text-sm font-medium text-[#EBE7E2]"
          >
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                toast.tone === "success"
                  ? "bg-[#C6F432]"
                  : toast.tone === "danger"
                    ? "bg-[#FF4D5E]"
                    : "bg-[#FFB800]"
              }`}
            />
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
