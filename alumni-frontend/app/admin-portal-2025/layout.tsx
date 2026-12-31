"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  Upload,
  BarChart3,
  Building2,
  Star,
  Award,
  Briefcase,
  Calendar,
  Megaphone,
  UserCheck,
  MessageSquare,
  UserCog,
  FileClock,
  Settings,
  LogOut,
  Menu,
  X,
  Shield,
  ChevronRight,
  Eye,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { adminApi, ApiError } from "@/lib/api";
import {
  ADMIN_PREVIEW_EVENT,
  clearAdminPreview,
  getAdminPreview,
  setAdminPreview,
  type AdminRolePreview,
  type PreviewableAdminRole,
} from "@/lib/adminPreview";
import { t } from "@/lib/i18n";
import type { AdminRole, Institution } from "@/types";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: AdminRole[];
  showPendingBadge?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "OVERVIEW",
    items: [
      {
        label: t("admin.dashboard"),
        href: "/admin-portal-2025/dashboard",
        icon: LayoutDashboard,
        roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN", "CONTENT_EDITOR"],
      },
      {
        label: t("admin.analytics"),
        href: "/admin-portal-2025/analytics",
        icon: BarChart3,
        roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN"],
      },
    ],
  },
  {
    title: "DIRECTORY & REVIEW",
    items: [
      {
        label: "Approvals",
        href: "/admin-portal-2025/approvals",
        icon: CheckSquare,
        roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN"],
        showPendingBadge: true,
      },
      {
        label: "Alumni",
        href: "/admin-portal-2025/alumni",
        icon: Users,
        roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN"],
      },
      {
        label: t("admin.bulkImport"),
        href: "/admin-portal-2025/bulk-import",
        icon: Upload,
        roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN"],
      },
      {
        label: "Institutions",
        href: "/admin-portal-2025/institutions",
        icon: Building2,
        roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN"],
      },
    ],
  },
  {
    title: "COMMUNITY",
    items: [
      {
        label: "Featured Alumni",
        href: "/admin-portal-2025/featured-alumni",
        icon: Star,
        roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN", "CONTENT_EDITOR"],
      },
      {
        label: "Success Stories",
        href: "/admin-portal-2025/success-stories",
        icon: Award,
        roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN", "CONTENT_EDITOR"],
      },
      {
        label: "Opportunities",
        href: "/admin-portal-2025/opportunities",
        icon: Briefcase,
        roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN", "CONTENT_EDITOR"],
      },
      {
        label: "Events",
        href: "/admin-portal-2025/events",
        icon: Calendar,
        roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN", "CONTENT_EDITOR"],
      },
      {
        label: "Announcements",
        href: "/admin-portal-2025/announcements",
        icon: Megaphone,
        roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN", "CONTENT_EDITOR"],
      },
      {
        label: "Mentorship",
        href: "/admin-portal-2025/mentorship",
        icon: UserCheck,
        roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN"],
      },
      {
        label: "Enquiries",
        href: "/admin-portal-2025/enquiries",
        icon: MessageSquare,
        roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN"],
      },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      {
        label: "Admin Users",
        href: "/admin-portal-2025/admin-users",
        icon: UserCog,
        roles: ["SUPER_ADMIN"],
      },
      {
        label: "Activity Logs",
        href: "/admin-portal-2025/activity-logs",
        icon: FileClock,
        roles: ["SUPER_ADMIN", "INSTITUTION_ADMIN"],
      },
      {
        label: "Settings",
        href: "/admin-portal-2025/settings",
        icon: Settings,
        roles: ["SUPER_ADMIN"],
      },
    ],
  },
];

function normalizeClientRole(
  parsed?: { normalizedRole?: string; role?: string } | null
): AdminRole {
  const candidate = (
    parsed?.normalizedRole ||
    parsed?.role ||
    "SUPER_ADMIN"
  ).toUpperCase();
  if (candidate === "INSTITUTION_ADMIN" || candidate === "CONTENT_EDITOR") {
    return candidate;
  }
  return "SUPER_ADMIN";
}

function getStoredAdminRole(): AdminRole {
  if (typeof window === "undefined") return "SUPER_ADMIN";
  try {
    const raw = localStorage.getItem("adminUser");
    if (!raw) return "SUPER_ADMIN";
    const parsed = JSON.parse(raw) as {
      normalizedRole?: string;
      role?: string;
    };
    return normalizeClientRole(parsed);
  } catch {
    return "SUPER_ADMIN";
  }
}

const ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: "Super Admin",
  INSTITUTION_ADMIN: "Institution Admin",
  CONTENT_EDITOR: "Content Editor",
};

const subscribeAuthStore = () => () => {};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [verifiedRole, setVerifiedRole] = useState<AdminRole | null>(null);
  const [preview, setPreview] = useState<AdminRolePreview | null>(() =>
    getAdminPreview()
  );
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewInstitutions, setPreviewInstitutions] = useState<Institution[]>([]);
  const [previewLoadingInsts, setPreviewLoadingInsts] = useState(false);
  const [previewDraftRole, setPreviewDraftRole] =
    useState<PreviewableAdminRole>("INSTITUTION_ADMIN");
  const [previewDraftInstIds, setPreviewDraftInstIds] = useState<string[]>([]);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const isLoginPage = pathname === "/admin-portal-2025";

  const isAuthenticated = useSyncExternalStore(
    subscribeAuthStore,
    () => (isLoginPage ? true : Boolean(localStorage.getItem("adminToken"))),
    () => null
  );

  const storedRole = useSyncExternalStore(
    subscribeAuthStore,
    getStoredAdminRole,
    () => "SUPER_ADMIN" as AdminRole
  );

  const realRole = verifiedRole ?? storedRole;
  const activePreview = realRole === "SUPER_ADMIN" ? preview : null;
  const currentRole: AdminRole = activePreview ? activePreview.role : realRole;
  const previewKey = activePreview
    ? `${activePreview.role}:${activePreview.institutionIds.join(",")}`
    : realRole;

  const filteredGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.roles.includes(currentRole)),
  })).filter((group) => group.items.length > 0);

  const refreshPendingCount = useCallback(() => {
    if (isLoginPage) return;
    const token = localStorage.getItem("adminToken");
    if (!token) return;
    void adminApi
      .getDashboardStats(token)
      .then((res) => {
        const data = res?.data as { pendingApprovals?: number } | undefined;
        if (typeof data?.pendingApprovals === "number") {
          setPendingCount(data.pendingApprovals);
        }
      })
      .catch(() => {
        // Non-blocking badge refresh
      });
  }, [isLoginPage]);

  useEffect(() => {
    if (isLoginPage) return;
    const token = localStorage.getItem("adminToken");
    if (!token) {
      router.push("/admin-portal-2025");
      return;
    }
    let cancelled = false;
    void adminApi
      .verify(token)
      .then((res) => {
        if (cancelled) return;
        const adminData = res?.data?.admin as
          | { realRole?: string; normalizedRole?: string; role?: string }
          | undefined;
        if (adminData) {
          localStorage.setItem("adminUser", JSON.stringify(adminData));
          const resolvedRealRole = normalizeClientRole({
            normalizedRole: adminData.realRole || adminData.normalizedRole,
            role: adminData.role,
          });
          setVerifiedRole(resolvedRealRole);
          if (resolvedRealRole !== "SUPER_ADMIN") {
            clearAdminPreview();
            setPreview(null);
          }
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          clearAdminPreview();
          localStorage.removeItem("adminToken");
          localStorage.removeItem("adminUser");
          router.push("/admin-portal-2025");
        }
      });

    void adminApi
      .getDashboardStats(token)
      .then((res) => {
        if (cancelled) return;
        const data = res?.data as { pendingApprovals?: number } | undefined;
        if (typeof data?.pendingApprovals === "number") {
          setPendingCount(data.pendingApprovals);
        }
      })
      .catch(() => {
        // Non-blocking badge refresh
      });
    return () => {
      cancelled = true;
    };
  }, [pathname, isLoginPage, router, previewKey]);

  useEffect(() => {
    const onPreviewChanged = () => {
      setPreview(getAdminPreview());
    };
    window.addEventListener(ADMIN_PREVIEW_EVENT, onPreviewChanged);
    return () =>
      window.removeEventListener(ADMIN_PREVIEW_EVENT, onPreviewChanged);
  }, []);

  const openPreviewModal = async () => {
    const token = localStorage.getItem("adminToken");
    if (!token) return;
    setPreviewError(null);
    setPreviewDraftRole(activePreview?.role || "INSTITUTION_ADMIN");
    setPreviewDraftInstIds(activePreview?.institutionIds || []);
    setPreviewModalOpen(true);
    setPreviewLoadingInsts(true);
    try {
      const res = await adminApi.getInstitutions(token, { skipPreview: true });
      const list = Array.isArray(res?.data) ? (res.data as Institution[]) : [];
      setPreviewInstitutions(list);
      if (!activePreview && list.length > 0) {
        setPreviewDraftInstIds([list[0]._id]);
      }
    } catch {
      setPreviewError("Failed to load institutions for preview.");
    } finally {
      setPreviewLoadingInsts(false);
    }
  };

  const handleStartPreview = (e: React.FormEvent) => {
    e.preventDefault();
    setPreviewError(null);
    if (
      previewDraftRole === "INSTITUTION_ADMIN" &&
      previewDraftInstIds.length === 0
    ) {
      setPreviewError("Select at least one campus to preview as Institution Admin.");
      return;
    }
    const selectedNames = previewInstitutions
      .filter((inst) => previewDraftInstIds.includes(inst._id))
      .map((inst) => inst.shortName || inst.name);

    setAdminPreview({
      role: previewDraftRole,
      institutionIds: previewDraftInstIds,
      institutionNames: selectedNames,
    });
    setPreviewModalOpen(false);
    if (
      pathname === "/admin-portal-2025/admin-users" ||
      pathname === "/admin-portal-2025/settings"
    ) {
      router.push("/admin-portal-2025/dashboard");
    }
  };

  const handleExitPreview = () => {
    clearAdminPreview();
    setPreview(null);
  };

  useEffect(() => {
    const onQueueChanged = () => {
      refreshPendingCount();
    };
    window.addEventListener("admin-pending-updated", onQueueChanged);
    return () =>
      window.removeEventListener("admin-pending-updated", onQueueChanged);
  }, [refreshPendingCount]);

  const handleLogout = () => {
    clearAdminPreview();
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    router.push("/admin-portal-2025");
  };

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-[#0A0D09] flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-2 border-[#EBE7E2]/15 border-t-[#C6F432] animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  const renderNavGroups = (expanded: boolean, closeMobile?: () => void) => (
    <nav className="flex-1 px-2.5 py-3 overflow-y-auto space-y-5">
      {filteredGroups.map((group) => (
        <div key={group.title}>
          {expanded && (
            <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#EBE7E2]/40">
              {group.title}
            </p>
          )}
          <div className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <button
                  key={item.href}
                  type="button"
                  title={!expanded ? item.label : undefined}
                  onClick={() => {
                    router.push(item.href);
                    closeMobile?.();
                  }}
                  className={`relative w-full flex items-center ${
                    expanded ? "justify-between px-3" : "justify-center px-2"
                  } py-2.5 rounded-lg text-sm transition-all duration-150 cursor-pointer ${
                    isActive
                      ? "bg-[#F43F9E]/12 text-[#EBE7E2] font-semibold border-l-2 border-[#F43F9E] rounded-l-none"
                      : "text-[#EBE7E2]/60 hover:text-[#EBE7E2] hover:bg-[#EBE7E2]/[0.04] border-l-2 border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        isActive ? "text-[#F43F9E]" : "text-[#EBE7E2]/55"
                      }`}
                    />
                    {expanded && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </span>

                  {item.showPendingBadge && pendingCount > 0 && (
                    expanded ? (
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-[#F43F9E] text-[#0A0D09] text-[11px] font-bold tabular-nums shrink-0 shadow-[0_0_12px_rgba(244,63,158,0.4)]">
                        {pendingCount}
                      </span>
                    ) : (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#F43F9E]" />
                    )
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div
      className="flex min-h-screen bg-[#0A0D09] text-[#EBE7E2] relative"
      style={{
        backgroundImage:
          "radial-gradient(600px circle at 92% 6%, rgba(244, 63, 158, 0.08), transparent 60%), radial-gradient(520px circle at 76% 14%, rgba(198, 244, 50, 0.06), transparent 62%)",
      }}
    >
      {/* Desktop Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarOpen ? 264 : 74 }}
        transition={{ duration: 0.25, ease: "easeInOut" }}
        className="hidden md:flex fixed top-0 left-0 h-screen bg-[#131711] border-r border-[#EBE7E2]/[0.08] z-40 flex-col overflow-hidden"
      >
        {/* Sidebar Header */}
        <div
          className={`min-h-16 border-b border-[#EBE7E2]/[0.08] flex items-center ${
            sidebarOpen ? "justify-between px-4" : "justify-center px-2"
          } gap-2`}
        >
          {sidebarOpen && (
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#1E241B] border border-[#F43F9E]/35 flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(244,63,158,0.18)]">
                <Shield className="w-4 h-4 text-[#C6F432]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#EBE7E2] leading-tight truncate">
                  Admin Studio
                </p>
                <p className="text-[11px] text-[#C6F432]/80 font-medium truncate">
                  {activePreview
                    ? `Preview: ${ROLE_LABELS[activePreview.role]}`
                    : ROLE_LABELS[currentRole]}
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            className="p-1.5 rounded-lg bg-[#EBE7E2]/[0.05] hover:bg-[#EBE7E2]/[0.1] text-[#EBE7E2]/65 hover:text-[#EBE7E2] transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight
              className={`w-4 h-4 transition-transform duration-200 ${
                sidebarOpen ? "rotate-180" : "rotate-0"
              }`}
            />
          </button>
        </div>

        {/* Grouped Navigation */}
        {renderNavGroups(sidebarOpen)}

        {/* Role Preview & Logout Footer */}
        <div className="p-2.5 border-t border-[#EBE7E2]/[0.08] space-y-1">
          {realRole === "SUPER_ADMIN" && (
            <button
              type="button"
              onClick={() => void openPreviewModal()}
              title={!sidebarOpen ? "View As Role" : undefined}
              className={`w-full flex items-center ${
                sidebarOpen ? "justify-start px-3" : "justify-center px-2"
              } gap-3 py-2.5 rounded-lg text-sm font-medium ${
                activePreview
                  ? "text-[#FFB800] bg-[#FFB800]/10 hover:bg-[#FFB800]/15"
                  : "text-[#C6F432] hover:bg-[#C6F432]/10"
              } transition-colors cursor-pointer`}
            >
              <Eye className="w-[18px] h-[18px] shrink-0" />
              {sidebarOpen && (
                <span>{activePreview ? "Switch Preview Role" : "View As Role"}</span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className={`w-full flex items-center ${
              sidebarOpen ? "justify-start px-3" : "justify-center px-2"
            } gap-3 py-2.5 rounded-lg text-sm font-medium text-[#FF4D5E] hover:bg-[#FF4D5E]/10 transition-colors cursor-pointer`}
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </motion.aside>

      {/* Mobile Top Bar */}
      <div className="md:hidden fixed top-0 inset-x-0 h-14 bg-[#131711]/95 backdrop-blur-md border-b border-[#EBE7E2]/[0.08] z-40 flex items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#1E241B] border border-[#F43F9E]/35 flex items-center justify-center">
            <Shield className="w-4 h-4 text-[#C6F432]" />
          </div>
          <span className="text-sm font-bold text-[#EBE7E2]">Admin Studio</span>
          {pendingCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#F43F9E] text-[#0A0D09] text-[10px] font-bold">
              {pendingCount} pending
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle admin menu"
          className="p-1.5 rounded-lg text-[#EBE7E2]/80 hover:bg-[#EBE7E2]/[0.08] cursor-pointer"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden fixed inset-0 bg-[#0A0D09]/75 backdrop-blur-xs z-45"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 26, stiffness: 240 }}
              className="md:hidden fixed top-0 left-0 w-72 h-screen bg-[#131711] border-r border-[#EBE7E2]/[0.08] z-50 flex flex-col"
            >
              <div className="h-14 px-4 border-b border-[#EBE7E2]/[0.08] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#1E241B] border border-[#F43F9E]/35 flex items-center justify-center">
                    <Shield className="w-4 h-4 text-[#C6F432]" />
                  </div>
                  <span className="text-sm font-bold text-[#EBE7E2]">
                    Admin Studio
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-[#EBE7E2]/65 hover:text-[#EBE7E2]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderNavGroups(true, () => setMobileMenuOpen(false))}
              <div className="p-3 border-t border-[#EBE7E2]/[0.08] space-y-1">
                {realRole === "SUPER_ADMIN" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void openPreviewModal();
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#C6F432] hover:bg-[#C6F432]/10 cursor-pointer"
                  >
                    <Eye className="w-[18px] h-[18px]" />
                    <span>{activePreview ? "Switch Preview Role" : "View As Role"}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#FF4D5E] hover:bg-[#FF4D5E]/10 cursor-pointer"
                >
                  <LogOut className="w-[18px] h-[18px]" />
                  <span>Logout</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <motion.main
        initial={false}
        animate={{ marginLeft: sidebarOpen ? 264 : 74 }}
        transition={{ duration: 0.25, ease: "easeInOut" }}
        className="flex-1 min-w-0 min-h-screen pt-14 md:pt-0 max-md:!ml-0"
      >
        {activePreview && (
          <div className="sticky top-0 z-30 bg-[#1B180B]/95 backdrop-blur-md border-b border-[#FFB800]/35 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#EBE7E2] min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFB800]/20 border border-[#FFB800]/40 text-[#FFB800] font-semibold text-xs shrink-0">
                <Eye className="w-3.5 h-3.5" />
                View As Mode
              </span>
              <span className="truncate">
                Previewing as{" "}
                <strong className="text-[#FFB800]">
                  {ROLE_LABELS[activePreview.role]}
                </strong>
                {activePreview.institutionNames.length > 0 && (
                  <>
                    {" "}
                    •{" "}
                    <span className="text-[#EBE7E2]/80">
                      {activePreview.institutionNames.join(", ")}
                    </span>
                  </>
                )}
                <span className="hidden lg:inline text-[#EBE7E2]/50">
                  {" "}
                  (Your Super Admin role is unchanged)
                </span>
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void openPreviewModal()}
                className="h-8 px-3 rounded-lg bg-[#EBE7E2]/[0.06] hover:bg-[#EBE7E2]/[0.12] border border-[#EBE7E2]/15 text-xs font-medium text-[#EBE7E2] transition-colors cursor-pointer"
              >
                Change
              </button>
              <button
                type="button"
                onClick={handleExitPreview}
                className="h-8 px-3 rounded-lg bg-[#C6F432] hover:bg-[#d4fa52] text-[#0A0D09] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Exit Preview → Super Admin</span>
              </button>
            </div>
          </div>
        )}
        <div key={previewKey}>{children}</div>
      </motion.main>

      {/* View As Role Preview Modal */}
      {previewModalOpen && realRole === "SUPER_ADMIN" && (
        <div className="fixed inset-0 z-50 bg-[#0A0D09]/80 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleStartPreview}
            className="w-full max-w-md rounded-2xl bg-[#131711] border border-[#EBE7E2]/15 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#EBE7E2]">
                  View As Another Role
                </h2>
                <p className="text-xs text-[#EBE7E2]/55 mt-0.5">
                  Safely test campus-scoped views &amp; approvals without changing your Super Admin account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalOpen(false)}
                className="p-1.5 rounded-lg text-[#EBE7E2]/60 hover:text-[#EBE7E2] hover:bg-[#EBE7E2]/[0.08] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {previewError && (
              <div className="mb-3 rounded-xl bg-[#FF4D5E]/15 border border-[#FF4D5E]/35 text-[#FF4D5E] px-3 py-2 text-xs font-medium">
                {previewError}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#EBE7E2]/55 mb-1.5">
                  Role to Preview
                </label>
                <select
                  value={previewDraftRole}
                  onChange={(e) => {
                    setPreviewError(null);
                    setPreviewDraftRole(e.target.value as PreviewableAdminRole);
                  }}
                  className="w-full h-10 px-3 rounded-xl bg-[#0A0D09] border border-[#EBE7E2]/15 text-sm text-[#EBE7E2] outline-none focus:border-[#C6F432]"
                >
                  <option value="INSTITUTION_ADMIN">Institution Admin</option>
                  <option value="CONTENT_EDITOR">Content Editor</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#EBE7E2]/55 mb-1.5">
                  Scoped Institutions
                </label>
                <div className="rounded-xl bg-[#0A0D09] border border-[#EBE7E2]/12 p-3 space-y-2 max-h-48 overflow-y-auto">
                  {previewLoadingInsts ? (
                    <p className="text-xs text-[#EBE7E2]/55">Loading institutions...</p>
                  ) : previewInstitutions.length === 0 ? (
                    <p className="text-xs text-[#EBE7E2]/55">No institutions found.</p>
                  ) : (
                    previewInstitutions.map((inst) => (
                      <label
                        key={inst._id}
                        className="flex items-start gap-2.5 text-xs text-[#EBE7E2]/85 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          className="mt-0.5 accent-[#C6F432]"
                          checked={previewDraftInstIds.includes(inst._id)}
                          onChange={(e) => {
                            setPreviewError(null);
                            setPreviewDraftInstIds((prev) =>
                              e.target.checked
                                ? [...prev, inst._id]
                                : prev.filter((id) => id !== inst._id)
                            );
                          }}
                        />
                        <span>
                          {inst.name}{" "}
                          <span className="text-[#EBE7E2]/45">
                            ({inst.shortName})
                          </span>
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 mt-5 pt-4 border-t border-[#EBE7E2]/[0.08]">
              {activePreview ? (
                <button
                  type="button"
                  onClick={() => {
                    handleExitPreview();
                    setPreviewModalOpen(false);
                  }}
                  className="text-xs font-semibold text-[#C6F432] hover:underline cursor-pointer"
                >
                  Return to Super Admin
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewModalOpen(false)}
                  className="h-9 px-3.5 rounded-xl border border-[#EBE7E2]/15 text-xs font-medium text-[#EBE7E2]/80 hover:text-[#EBE7E2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-[#C6F432] hover:bg-[#d4fa52] text-[#0A0D09] text-xs font-bold cursor-pointer"
                >
                  Start Preview
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
