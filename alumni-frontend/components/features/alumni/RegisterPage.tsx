"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useForm } from "react-hook-form";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Camera,
  Check,
  ChevronDown,
  Clock,
  Compass,
  Loader2,
  Lock,
  MessageCircle,
  Mic,
  Plus,
  Share2,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import Link from "next/link";
import confetti from "canvas-confetti";
import { alumniApi, institutionApi } from "@/lib/api";
import type { Department, Institution } from "@/types";
import LiveAlumniCard, { CompactStickyAlumniPreview } from "./LiveAlumniCard";

type FormValues = {
  firstName: string;
  lastName: string;
  email: string;
  countryCode: string;
  phone: string;
  institutionId: string;
  batch: string;
  departmentId: string;
  currentStatus: string;
  currentStatusOther: string;
  currentRole: string;
  currentCompany: string;
  employmentSector: string;
  location: string;
  hometown: string;
  linkedin: string;
  skills: string;
  availableForMentorship: boolean;
  availableForReferrals: boolean;
  availableForGuestLecture: boolean;
  allowContactRequests: boolean;
  bio: string;
};

const CURRENT_STATUS_OPTIONS = [
  "Working",
  "Business",
  "Studying B.Tech",
  "Studying Another Course",
  "Preparing for Competitive Exams",
  "Other",
] as const;

const COUNTRY_CODES = [
  { code: "+91", label: "+91 (IN)" },
  { code: "+1", label: "+1 (US/CA)" },
  { code: "+44", label: "+44 (UK)" },
  { code: "+971", label: "+971 (UAE)" },
  { code: "+61", label: "+61 (AU)" },
  { code: "+65", label: "+65 (SG)" },
  { code: "+49", label: "+49 (DE)" },
  { code: "+81", label: "+81 (JP)" },
];

const EMPLOYMENT_SECTOR_OPTIONS = [
  { value: "GOVERNMENT", label: "Government" },
  { value: "PSU", label: "PSU" },
  { value: "PRIVATE", label: "Private" },
  { value: "BUSINESS", label: "Business" },
  { value: "SELF_EMPLOYED", label: "Self Employed" },
  { value: "HIGHER_EDUCATION", label: "Higher Education" },
  { value: "JOB_SEEKING", label: "Job Seeking" },
  { value: "RETIRED", label: "Retired" },
  { value: "OTHER", label: "Other" },
] as const;

type MobileSelectDrawerType =
  | "countryCode"
  | "batch"
  | "department"
  | "sector"
  | null;

const STEPS = [
  { number: 1, label: "1. You" },
  { number: 2, label: "2. Campus" },
  { number: 3, label: "3. Career" },
];

const DEPARTMENT_SKILL_SUGGESTIONS: Array<{ match: RegExp; skills: string[] }> = [
  {
    match: /civil/i,
    skills: [
      "AutoCAD",
      "Surveying",
      "STAAD.Pro",
      "Site Engineering",
      "Project Management",
      "Structural Analysis",
    ],
  },
  {
    match: /electrical/i,
    skills: [
      "Power Systems",
      "PLC & SCADA",
      "Switchgear",
      "Circuit Design",
      "Electrical Maintenance",
      "AutoCAD Electrical",
    ],
  },
  {
    match: /electronic/i,
    skills: [
      "Embedded Systems",
      "PCB Design",
      "Microcontrollers",
      "IoT",
      "VLSI",
      "Signal Processing",
    ],
  },
  {
    match: /mechanical|production/i,
    skills: [
      "SolidWorks",
      "AutoCAD",
      "CNC Machining",
      "Production Planning",
      "Quality Control",
      "CAD/CAM",
    ],
  },
  {
    match: /drone|uav/i,
    skills: [
      "UAV Operations",
      "Flight Planning",
      "Photogrammetry",
      "GIS Mapping",
      "Drone Maintenance",
      "DGCA Compliance",
    ],
  },
];

const DEFAULT_SKILL_SUGGESTIONS = [
  "AutoCAD",
  "Project Management",
  "Site Engineering",
  "Quality Control",
  "Technical Support",
  "Team Leadership",
];

function getSuggestedSkills(departmentName?: string): string[] {
  if (!departmentName) return DEFAULT_SKILL_SUGGESTIONS;
  const matched = DEPARTMENT_SKILL_SUGGESTIONS.find((entry) =>
    entry.match.test(departmentName)
  );
  return matched ? matched.skills : DEFAULT_SKILL_SUGGESTIONS;
}

function createSubmissionKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `reg-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function validateEmailInput(raw: string): true | string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "Email address is required";
  if (/\s/.test(trimmed)) return "Email address cannot contain spaces";
  if (trimmed.includes("..")) return "Please enter a valid email address";
  const [local, domain, ...rest] = trimmed.split("@");
  if (!local || !domain || rest.length > 0) {
    return "Please enter a valid email address (e.g., name@example.com)";
  }
  if (local.startsWith(".") || local.endsWith(".")) {
    return "Please enter a valid email address";
  }
  if (
    !/^[A-Za-z0-9._%+-]+$/.test(local) ||
    !/^[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(domain)
  ) {
    return "Please enter a valid email address (e.g., name@example.com)";
  }
  return true;
}

function validatePhoneInput(raw: string, countryCode: string): true | string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "Mobile number is required";

  if (!/^[0-9+\-().\s]+$/.test(trimmed)) {
    return "Mobile number can only contain digits";
  }

  let cleaned = trimmed.replace(/[\s\-().]/g, "");
  if (cleaned.startsWith("00")) {
    cleaned = `+${cleaned.slice(2)}`;
  }

  if (cleaned.startsWith("+")) {
    const digits = cleaned.slice(1);
    if (digits.startsWith("91")) {
      let sub = digits.slice(2);
      if (sub.length === 11 && sub.startsWith("0")) sub = sub.slice(1);
      return (
        /^[6-9]\d{9}$/.test(sub) ||
        "Enter a valid 10-digit Indian mobile number starting with 6-9"
      );
    }
    return (
      /^\+[1-9]\d{6,14}$/.test(cleaned) ||
      "Enter a valid international mobile number"
    );
  }

  if ((countryCode || "+91") === "+91") {
    let sub = cleaned;
    if (sub.length === 11 && sub.startsWith("0")) sub = sub.slice(1);
    else if (sub.length === 12 && sub.startsWith("91")) sub = sub.slice(2);
    return (
      /^[6-9]\d{9}$/.test(sub) ||
      "Enter a valid 10-digit Indian mobile number starting with 6-9"
    );
  }

  const ccDigits = (countryCode || "").replace(/\D/g, "");
  return (
    /^\+[1-9]\d{6,14}$/.test(`+${ccDigits}${cleaned}`) ||
    "Enter a valid mobile number (7-15 digits)"
  );
}

const INPUT_BASE_CLASS =
  "w-full h-11 px-3.5 rounded-xl bg-[#EBE7E2]/35 border border-[#313607]/15 text-sm text-[#313607] placeholder:text-[#313607]/40 outline-none focus:bg-white focus:border-[#313607] focus:ring-4 focus:ring-[#D8369C]/15 transition-all duration-200";

const LABEL_CLASS =
  "block text-xs font-semibold uppercase tracking-wider text-[#313607]/75 mb-1.5";

interface RegisterPageProps {
  initialInstitutionSlug?: string;
}

export default function RegisterPage({
  initialInstitutionSlug,
}: RegisterPageProps = {}) {
  const prefersReducedMotion = useReducedMotion();

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedPublicId, setSubmittedPublicId] = useState<string | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toastTick, setToastTick] = useState(0);

  const showErrorToast = (message: string) => {
    setError(message);
    setToastTick((prev) => prev + 1);
  };

  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => {
      setError(null);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [error, toastTick]);

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [isLoadingInstitutions, setIsLoadingInstitutions] = useState(true);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);

  const [skillInput, setSkillInput] = useState("");
  const [mobilePreviewExpanded, setMobilePreviewExpanded] = useState(false);
  const [activeMobileDrawer, setActiveMobileDrawer] =
    useState<MobileSelectDrawerType>(null);
  const [shareToast, setShareToast] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);

  const submittingRef = useRef(false);
  const submissionKeyRef = useRef<string>(createSubmissionKey());
  const hasAppliedPreselectRef = useRef(false);
  const successSectionRef = useRef<HTMLDivElement | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    trigger,
    getFieldState,
    getValues,
    setValue,
    watch,
  } = useForm<FormValues>({
    shouldUnregister: false,
    mode: "onChange",
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      countryCode: "+91",
      phone: "",
      institutionId: "",
      batch: "",
      departmentId: "",
      currentStatus: "",
      currentStatusOther: "",
      currentRole: "",
      currentCompany: "",
      employmentSector: "",
      location: "",
      hometown: "",
      linkedin: "",
      skills: "",
      availableForMentorship: false,
      availableForReferrals: false,
      availableForGuestLecture: false,
      allowContactRequests: false,
      bio: "",
    },
  });

  const watched = watch();
  const selectedInstitutionId = watched.institutionId;

  const selectedInstitution = useMemo(
    () =>
      institutions.find((inst) => inst._id === selectedInstitutionId) || null,
    [institutions, selectedInstitutionId]
  );

  const selectedDepartment = useMemo(
    () =>
      departments.find((dept) => dept._id === watched.departmentId) || null,
    [departments, watched.departmentId]
  );

  const selectedSkills = useMemo(
    () =>
      (watched.skills || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [watched.skills]
  );

  const suggestedSkills = useMemo(
    () => getSuggestedSkills(selectedDepartment?.name),
    [selectedDepartment?.name]
  );

  // Dynamically generate graduation years from selected institution's history to current year (descending)
  const batches = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const minYear = selectedInstitution?.establishedYear || 1963;
    const length = Math.max(currentYear - minYear + 1, 1);
    return Array.from({ length }, (_, i) => String(currentYear - i));
  }, [selectedInstitution]);

  // Fetch active institutions on mount and preselect if initiated from an institution page
  useEffect(() => {
    const controller = new AbortController();

    institutionApi
      .list(controller.signal)
      .then((res) => {
        const list = res.data || [];
        setInstitutions(list);

        if (initialInstitutionSlug && !hasAppliedPreselectRef.current) {
          const normalized = initialInstitutionSlug.trim().toLowerCase();
          const matched = list.find(
            (inst) =>
              inst.slug.toLowerCase() === normalized ||
              (inst.legacyKey &&
                inst.legacyKey.toLowerCase() === normalized) ||
              inst._id === initialInstitutionSlug
          );
          if (matched && !getValues("institutionId")) {
            hasAppliedPreselectRef.current = true;
            setValue("institutionId", matched._id, { shouldValidate: false });
          }
        }
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          showErrorToast(
            "Unable to load institutions. Please refresh and try again."
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingInstitutions(false);
        }
      });

    return () => controller.abort();
  }, [initialInstitutionSlug, getValues, setValue]);

  // Fetch departments when selected institution changes and reset incompatible selections
  useEffect(() => {
    if (!selectedInstitution) {
      if (getValues("departmentId")) {
        setValue("departmentId", "", { shouldValidate: false });
      }
      return;
    }

    // Reset incompatible batch if older than newly selected institution's established year
    const currentBatch = getValues("batch");
    if (
      currentBatch &&
      Number.parseInt(currentBatch, 10) < selectedInstitution.establishedYear
    ) {
      setValue("batch", "", { shouldValidate: false });
    }

    const controller = new AbortController();

    institutionApi
      .getDepartments(selectedInstitution.slug, {
        forRegistration: true,
        signal: controller.signal,
      })
      .then((res) => {
        const list = res.data || [];
        setDepartments(list);

        const currentDeptId = getValues("departmentId");
        if (currentDeptId && !list.some((d) => d._id === currentDeptId)) {
          setValue("departmentId", "", { shouldValidate: false });
        }
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          setDepartments([]);
          showErrorToast("Unable to load departments for the selected institution.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingDepartments(false);
        }
      });

    return () => controller.abort();
  }, [selectedInstitution, getValues, setValue]);

  // Peak-End Celebration Confetti Burst + Auto-scroll to Official Card on submission
  useEffect(() => {
    if (!isSubmitted) return;

    const scrollBehavior: ScrollBehavior = prefersReducedMotion
      ? "auto"
      : "smooth";
    const rafId = window.requestAnimationFrame(() => {
      if (successSectionRef.current) {
        successSectionRef.current.scrollIntoView({
          behavior: scrollBehavior,
          block: "start",
        });
      } else {
        window.scrollTo({ top: 0, behavior: scrollBehavior });
      }
    });

    if (!prefersReducedMotion) {
      try {
        void confetti({
          particleCount: 70,
          spread: 68,
          origin: { y: 0.6 },
          colors: ["#D8369C", "#313607", "#EBE7E2"],
          disableForReducedMotion: true,
        });
      } catch {
        // Canvas may not be available in headless test environments
      }
    }

    return () => window.cancelAnimationFrame(rafId);
  }, [isSubmitted, prefersReducedMotion]);

  // Lock body scroll & handle Escape when any mobile select drawer is open
  useEffect(() => {
    if (!activeMobileDrawer) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveMobileDrawer(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeMobileDrawer]);

  const handleSelectInstitution = (instId: string) => {
    if (instId !== selectedInstitutionId) {
      setIsLoadingDepartments(true);
    }
    setValue("institutionId", instId, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const processPhotoFile = (file?: File | null) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showErrorToast("Please upload a valid image file (JPG, PNG, or WebP)");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showErrorToast("Photo size should be less than 5MB");
      return;
    }

    setError(null);
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    processPhotoFile(e.target.files?.[0]);
  };

  const handlePhotoDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingPhoto(false);
    processPhotoFile(e.dataTransfer.files?.[0]);
  };

  const removePhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPhotoFile(null);
    setPhotoPreview(null);
    if (photoInputRef.current) {
      photoInputRef.current.value = "";
    }
  };

  // Interactive skill chips helpers
  const updateSkillsList = (nextSkills: string[]) => {
    setValue("skills", nextSkills.join(", "), {
      shouldDirty: true,
      shouldValidate: false,
    });
  };

  const addSkill = (raw: string) => {
    const cleaned = raw.trim().replace(/,+$/, "").trim();
    if (!cleaned) return;
    const exists = selectedSkills.some(
      (s) => s.toLowerCase() === cleaned.toLowerCase()
    );
    if (exists) {
      setSkillInput("");
      return;
    }
    updateSkillsList([...selectedSkills, cleaned]);
    setSkillInput("");
  };

  const toggleSkill = (skill: string) => {
    const exists = selectedSkills.some(
      (s) => s.toLowerCase() === skill.toLowerCase()
    );
    if (exists) {
      updateSkillsList(
        selectedSkills.filter((s) => s.toLowerCase() !== skill.toLowerCase())
      );
    } else {
      updateSkillsList([...selectedSkills, skill]);
    }
  };

  const handleSkillKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      e.stopPropagation();
      addSkill(skillInput);
    } else if (
      e.key === "Backspace" &&
      !skillInput &&
      selectedSkills.length > 0
    ) {
      updateSkillsList(selectedSkills.slice(0, -1));
    }
  };

  const totalSteps = 3;

  const nextStep = async (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.preventDefault();
    e?.stopPropagation();

    let fieldsToValidate: Array<keyof FormValues> = [];

    if (step === 1) {
      fieldsToValidate = ["firstName", "lastName", "email", "phone"];
    } else if (step === 2) {
      fieldsToValidate = ["institutionId", "batch", "departmentId"];
    }

    const isValid = await trigger(fieldsToValidate);
    if (isValid) {
      setError(null);
      setDirection(1);
      setStep((prev) => Math.min(prev + 1, totalSteps));
    } else {
      setShakeTick((prev) => prev + 1);
      const firstError = fieldsToValidate
        .map((field) => getFieldState(field).error?.message)
        .find(Boolean);
      showErrorToast(
        firstError || "Please fill in all required fields correctly."
      );
    }
  };

  const prevStep = () => {
    setDirection(-1);
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const handleFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (step < totalSteps && e.key === "Enter") {
      const target = e.target as HTMLElement;
      const targetTag = target?.tagName;
      if (targetTag !== "TEXTAREA" && targetTag !== "BUTTON") {
        e.preventDefault();
        void nextStep();
      }
    }
  };

  const onSubmit = async (data: FormValues) => {
    if (step < totalSteps) {
      await nextStep();
      return;
    }
    if (submittingRef.current) return;

    const submitFields: Array<keyof FormValues> = [
      "firstName",
      "lastName",
      "email",
      "phone",
      "institutionId",
      "batch",
      "departmentId",
      "currentStatus",
      "currentStatusOther",
      "hometown",
      "linkedin",
    ];
    const allValid = await trigger(submitFields);
    if (!allValid) {
      setShakeTick((prev) => prev + 1);
      const firstError = submitFields
        .map((field) => getFieldState(field).error?.message)
        .find(Boolean);
      showErrorToast(
        firstError || "Please fill in all required fields correctly."
      );
      return;
    }

    submittingRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const pendingSkill = skillInput.trim().replace(/,+$/, "").trim();
      const finalSkills = pendingSkill
        ? Array.from(new Set([...selectedSkills, pendingSkill])).join(", ")
        : (data.skills || "").trim();

      const resolvedStatus =
        data.currentStatus === "Other"
          ? (data.currentStatusOther || "").trim()
          : (data.currentStatus || "").trim();

      const formData = new FormData();
      formData.append("firstName", data.firstName.trim());
      formData.append("lastName", data.lastName.trim());
      formData.append("email", data.email.trim());
      formData.append("countryCode", data.countryCode || "+91");
      formData.append("phone", (data.phone || "").trim());
      formData.append("institutionId", data.institutionId);
      formData.append("batch", data.batch);
      formData.append("departmentId", data.departmentId);
      formData.append("currentStatus", resolvedStatus);
      formData.append("currentRole", (data.currentRole || "").trim());
      formData.append("currentCompany", (data.currentCompany || "").trim());
      if (data.employmentSector)
        formData.append("employmentSector", data.employmentSector);
      formData.append("location", (data.location || "").trim());
      formData.append("hometown", (data.hometown || "").trim());
      formData.append("linkedin", (data.linkedin || "").trim());
      if (finalSkills) formData.append("skills", finalSkills);
      formData.append(
        "availableForMentorship",
        String(Boolean(data.availableForMentorship))
      );
      formData.append(
        "availableForReferrals",
        String(Boolean(data.availableForReferrals))
      );
      formData.append(
        "availableForGuestLecture",
        String(Boolean(data.availableForGuestLecture))
      );
      formData.append(
        "allowContactRequests",
        String(Boolean(data.allowContactRequests))
      );
      formData.append("bio", (data.bio || "").trim());
      formData.append("submissionKey", submissionKeyRef.current);

      if (photoFile) {
        formData.append("photo", photoFile);
      }

      const res = await alumniApi.submit(formData);
      const resData = res?.data as { publicId?: string; id?: string } | undefined;
      if (resData?.publicId) {
        setSubmittedPublicId(resData.publicId);
      }
      setIsSubmitted(true);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Failed to submit registration"
      );
    } finally {
      submittingRef.current = false;
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    if (step < totalSteps) {
      e.preventDefault();
      void nextStep();
      return;
    }
    void handleSubmit(onSubmit, (fieldErrors) => {
      setShakeTick((prev) => prev + 1);
      const firstError = Object.values(fieldErrors)
        .map((err) => err?.message)
        .find(Boolean);
      showErrorToast(
        firstError || "Please check all required fields before submitting."
      );
    })(e);
  };

  const handleShareProfileLink = async () => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const shareUrl = submittedPublicId
      ? `${origin}/alumni/${submittedPublicId}`
      : `${origin}/search`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
    setShareToast(true);
    window.setTimeout(() => setShareToast(false), 2600);
  };

  const resolvedCurrentStatus =
    watched.currentStatus === "Other"
      ? (watched.currentStatusOther || "").trim()
      : (watched.currentStatus || "").trim();

  const resolvedCardLocation =
    (watched.location || "").trim() || (watched.hometown || "").trim();

  const shimmerKey = [
    watched.firstName,
    watched.lastName,
    watched.institutionId,
    watched.departmentId,
    watched.batch,
    resolvedCurrentStatus,
    watched.currentRole,
    watched.currentCompany,
    resolvedCardLocation,
    watched.skills,
    watched.availableForMentorship,
    watched.availableForReferrals,
    watched.availableForGuestLecture,
    watched.allowContactRequests,
    photoPreview ? "has-photo" : "",
  ]
    .filter(Boolean)
    .join("|");

  const cardProps = {
    firstName: watched.firstName || "",
    lastName: watched.lastName || "",
    photoPreview,
    institutionName: selectedInstitution?.name || "",
    institutionShortName: selectedInstitution?.shortName || "",
    departmentName: selectedDepartment?.name || "",
    batch: watched.batch || "",
    currentStatus: resolvedCurrentStatus,
    currentRole: watched.currentRole || "",
    currentCompany: watched.currentCompany || "",
    location: resolvedCardLocation,
    skills: selectedSkills,
    availableForMentorship: Boolean(watched.availableForMentorship),
    availableForReferrals: Boolean(watched.availableForReferrals),
    availableForGuestLecture: Boolean(watched.availableForGuestLecture),
    allowContactRequests: Boolean(watched.allowContactRequests),
    shimmerKey,
  };

  const shakeMotion = (hasError: boolean) =>
    hasError && !prefersReducedMotion
      ? { x: [0, -6, 6, -4, 4, 0] }
      : { x: 0 };

  const stepVariants = {
    enter: (dir: number) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : { opacity: 0, x: dir > 0 ? 24 : -24 },
    center: { opacity: 1, x: 0 },
    exit: (dir: number) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : { opacity: 0, x: dir > 0 ? -24 : 24 },
  };

  // Peak-End Celebration State (Post-Submit)
  if (isSubmitted) {
    return (
      <div
        ref={successSectionRef}
        className="min-h-screen bg-[#EBE7E2] scroll-mt-20 py-12 sm:py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center"
      >
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-xl mx-auto text-center"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#313607]/8 border border-[#313607]/15 text-xs font-semibold text-[#313607] mb-4">
            <Sparkles className="w-3.5 h-3.5 text-[#D8369C]" />
            <span>Registration Submitted</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#313607] mb-2">
            Welcome to the Network!
          </h1>
          <p className="text-sm sm:text-base text-[#313607]/65 max-w-md mx-auto mb-8 leading-relaxed">
            Your alumni profile has been submitted for quick admin verification.
            Here is your Official Alumni Card.
          </p>

          {/* Official Alumni Card Front and Center */}
          <div className="max-w-md mx-auto text-left mb-8">
            <LiveAlumniCard {...cardProps} isOfficial shimmerKey="official" />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleShareProfileLink}
              className="w-full sm:w-auto h-12 px-6 rounded-xl bg-white border border-[#313607]/15 hover:border-[#313607]/40 text-[#313607] font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer active:scale-98"
            >
              <Share2 className="w-4 h-4 text-[#D8369C]" />
              <span>Share Profile Link</span>
            </button>

            <Link
              href="/search"
              className="w-full sm:w-auto h-12 px-7 rounded-xl bg-[#D8369C] hover:brightness-105 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-md shadow-[#D8369C]/25 transition-all no-underline hover:-translate-y-0.5"
            >
              <Compass className="w-4 h-4" />
              <span>Explore Directory →</span>
            </Link>
          </div>

          {/* Copy Confirmation Toast */}
          <AnimatePresence>
            {shareToast && (
              <motion.div
                role="status"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-[#313607] text-[#EBE7E2] text-xs font-semibold shadow-lg inline-flex items-center gap-2"
              >
                <Check className="w-3.5 h-3.5 text-[#D8369C]" />
                <span>Profile link copied to clipboard!</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    );
  }

  const bioValue = watched.bio || "";
  const giveBackOptions: Array<{
    field:
      | "availableForMentorship"
      | "availableForReferrals"
      | "availableForGuestLecture"
      | "allowContactRequests";
    label: string;
    icon: typeof Users;
  }> = [
    { field: "availableForMentorship", label: "Mentor juniors", icon: Users },
    {
      field: "availableForReferrals",
      label: "Share job referrals",
      icon: Share2,
    },
    {
      field: "availableForGuestLecture",
      label: "Guest lectures / talks",
      icon: Mic,
    },
    {
      field: "allowContactRequests",
      label: "Open to alumni DMs",
      icon: MessageCircle,
    },
  ];

  return (
    <div className="min-h-screen bg-[#EBE7E2] py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Mobile Always-Visible Sticky Live Preview Card (Single Morphing Card) */}
        <div className="lg:hidden sticky top-16 z-30 mb-5">
          <AnimatePresence mode="wait" initial={false}>
            {!mobilePreviewExpanded ? (
              <motion.div
                key="mobile-preview-mini"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
              >
                <CompactStickyAlumniPreview
                  firstName={cardProps.firstName}
                  lastName={cardProps.lastName}
                  photoPreview={cardProps.photoPreview}
                  institutionName={cardProps.institutionName}
                  institutionShortName={cardProps.institutionShortName}
                  departmentName={cardProps.departmentName}
                  batch={cardProps.batch}
                  currentStatus={cardProps.currentStatus}
                  currentRole={cardProps.currentRole}
                  currentCompany={cardProps.currentCompany}
                  expanded={false}
                  onToggle={() => setMobilePreviewExpanded(true)}
                />
              </motion.div>
            ) : (
              <motion.div
                key="mobile-preview-full"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
              >
                <LiveAlumniCard
                  {...cardProps}
                  compact
                  onCollapse={() => setMobilePreviewExpanded(false)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 60/40 Split-Screen Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT COLUMN (60%): Header, Stepper & Active Form Card */}
          <div className="lg:col-span-7">
            {/* Page Header */}
            <div className="mb-7">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#313607]/8 border border-[#313607]/12 text-xs font-semibold text-[#313607] mb-3">
                <Clock className="w-3.5 h-3.5 text-[#D8369C]" />
                <span>Takes ~90 seconds</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#313607]">
                Claim Your Alumni Profile
              </h1>
              <p className="mt-2 text-sm sm:text-base text-[#313607]/65 leading-relaxed">
                Connect with classmates from SBP &amp; Bhilihili Polytechnic in
                under 2 minutes.
              </p>
            </div>

            {/* Compact 3-Step Progress Bar */}
            <div
              className="mb-6 bg-white/75 backdrop-blur-sm rounded-2xl border border-[#313607]/10 px-4 sm:px-6 py-4"
              aria-label="Registration Progress"
            >
              <div className="flex items-center justify-between">
                {STEPS.map((s, idx) => {
                  const isActive = step === s.number;
                  const isCompleted = step > s.number;
                  return (
                    <div
                      key={s.number}
                      className={`flex items-center ${
                        idx < STEPS.length - 1 ? "flex-1" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2.5 shrink-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors duration-200 ${
                            isActive || isCompleted
                              ? "bg-[#313607] text-white"
                              : "bg-[#EBE7E2] text-[#313607]/55 border border-[#313607]/15"
                          }`}
                        >
                          {isCompleted ? (
                            <svg
                              viewBox="0 0 16 16"
                              fill="none"
                              className="w-4 h-4"
                              aria-hidden="true"
                            >
                              <motion.path
                                d="M3.5 8.5L6.5 11.5L12.5 4.5"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={
                                  prefersReducedMotion
                                    ? false
                                    : { pathLength: 0 }
                                }
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 0.3, ease: "easeOut" }}
                              />
                            </svg>
                          ) : (
                            <span>{s.number}</span>
                          )}
                        </div>
                        <span
                          className={`text-xs sm:text-sm font-semibold whitespace-nowrap ${
                            isActive || isCompleted
                              ? "text-[#313607]"
                              : "text-[#313607]/50"
                          }`}
                        >
                          {s.label}
                        </span>
                      </div>

                      {idx < STEPS.length - 1 && (
                        <div className="flex-1 mx-3 sm:mx-4 h-[2px] bg-[#313607]/12 rounded-full overflow-hidden">
                          <motion.div
                            className="h-full bg-[#313607] origin-left"
                            initial={false}
                            animate={{ scaleX: step > s.number ? 1 : 0 }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.3,
                              ease: "easeOut",
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active Form Card */}
            <div className="rounded-3xl bg-white border border-[#313607]/10 shadow-[0_14px_38px_-14px_rgba(49,54,7,0.12)] p-6 sm:p-8">
              <form
                onSubmit={handleFormSubmit}
                onKeyDown={handleFormKeyDown}
                noValidate
              >
                <AnimatePresence mode="wait" custom={direction}>
                  {/* STEP 1: Personal Info */}
                  {step === 1 && (
                    <motion.div
                      key="step1"
                      custom={direction}
                      variants={stepVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.25, ease: "easeOut" }}
                    >
                      <h2 className="text-xl sm:text-2xl font-bold text-[#313607] mb-1">
                        First, who are you?
                      </h2>
                      <p className="text-sm text-[#313607]/65 mb-6">
                        Let your batchmates know who is joining the network.
                      </p>

                      {/* Clickable + Drag-and-Drop Avatar Dropzone */}
                      <div className="mb-6 flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-[#EBE7E2]/40 border border-dashed border-[#313607]/20">
                        <div
                          role="button"
                          tabIndex={0}
                          aria-label="Upload profile photo"
                          onClick={() => photoInputRef.current?.click()}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              photoInputRef.current?.click();
                            }
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setIsDraggingPhoto(true);
                          }}
                          onDragLeave={() => setIsDraggingPhoto(false)}
                          onDrop={handlePhotoDrop}
                          className={`group relative w-20 h-20 rounded-full shrink-0 cursor-pointer transition-all duration-200 flex items-center justify-center ${
                            isDraggingPhoto
                              ? "ring-4 ring-[#D8369C]/30 scale-105 bg-white"
                              : "bg-white ring-2 ring-[#313607]/15 hover:ring-[#313607]/40"
                          }`}
                        >
                          {photoPreview ? (
                            <motion.img
                              key={photoPreview}
                              src={photoPreview}
                              alt="Profile preview"
                              initial={
                                prefersReducedMotion
                                  ? false
                                  : { scale: 0.6, opacity: 0 }
                              }
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{
                                type: "spring",
                                stiffness: 320,
                                damping: 20,
                              }}
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            <span className="text-lg font-bold text-[#313607]/45">
                              {[
                                watched.firstName?.trim()[0],
                                watched.lastName?.trim()[0],
                              ]
                                .filter(Boolean)
                                .join("")
                                .toUpperCase() || "+"}
                            </span>
                          )}

                          {/* Bougainvillea Pink Camera Badge */}
                          <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-[#D8369C] text-white flex items-center justify-center shadow-md ring-2 ring-white transition-transform duration-200 group-hover:scale-110">
                            <Camera className="w-3.5 h-3.5" />
                          </span>

                          {photoPreview && (
                            <button
                              type="button"
                              onClick={removePhoto}
                              aria-label="Remove photo"
                              className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#313607] text-white flex items-center justify-center shadow-sm hover:bg-red-600 transition-colors cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}

                          <input
                            ref={photoInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handlePhotoChange}
                            className="hidden"
                          />
                        </div>

                        <div className="text-center sm:text-left">
                          <p className="text-sm font-semibold text-[#313607]">
                            Add a photo so batchmates recognize you
                          </p>
                          <p className="text-xs text-[#313607]/60 mt-0.5">
                            Optional • JPG/PNG up to 5MB — click or drag &amp;
                            drop
                          </p>
                        </div>
                      </div>

                      {/* Name Row */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                        <motion.div
                          key={`firstName-${errors.firstName ? shakeTick : 0}`}
                          animate={shakeMotion(Boolean(errors.firstName))}
                          transition={{ duration: 0.3 }}
                        >
                          <label htmlFor="reg-first-name" className={LABEL_CLASS}>
                            First Name <span className="text-[#D8369C]">*</span>
                          </label>
                          <input
                            id="reg-first-name"
                            type="text"
                            placeholder="e.g., Rahul"
                            {...register("firstName", {
                              required: "First name is required",
                            })}
                            className={`${INPUT_BASE_CLASS} ${
                              errors.firstName ? "border-red-500" : ""
                            }`}
                          />
                          {errors.firstName && (
                            <p className="text-xs text-red-600 mt-1 font-medium">
                              {errors.firstName.message}
                            </p>
                          )}
                        </motion.div>

                        <motion.div
                          key={`lastName-${errors.lastName ? shakeTick : 0}`}
                          animate={shakeMotion(Boolean(errors.lastName))}
                          transition={{ duration: 0.3 }}
                        >
                          <label htmlFor="reg-last-name" className={LABEL_CLASS}>
                            Last Name <span className="text-[#D8369C]">*</span>
                          </label>
                          <input
                            id="reg-last-name"
                            type="text"
                            placeholder="e.g., Verma"
                            {...register("lastName", {
                              required: "Last name is required",
                            })}
                            className={`${INPUT_BASE_CLASS} ${
                              errors.lastName ? "border-red-500" : ""
                            }`}
                          />
                          {errors.lastName && (
                            <p className="text-xs text-red-600 mt-1 font-medium">
                              {errors.lastName.message}
                            </p>
                          )}
                        </motion.div>
                      </div>

                      {/* Email */}
                      <motion.div
                        key={`email-${errors.email ? shakeTick : 0}`}
                        animate={shakeMotion(Boolean(errors.email))}
                        transition={{ duration: 0.3 }}
                        className="mb-4"
                      >
                        <label htmlFor="reg-email" className={LABEL_CLASS}>
                          Email Address{" "}
                          <span className="text-[#D8369C]">*</span>
                        </label>
                        <input
                          id="reg-email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          placeholder="rahul.verma@gmail.com"
                          {...register("email", {
                            validate: (val) => validateEmailInput(val),
                          })}
                          className={`${INPUT_BASE_CLASS} ${
                            errors.email ? "border-red-500" : ""
                          }`}
                        />
                        {errors.email && (
                          <p className="text-xs text-red-600 mt-1 font-medium">
                            {errors.email.message}
                          </p>
                        )}
                      </motion.div>

                      {/* Phone Number */}
                      <motion.div
                        key={`phone-${errors.phone ? shakeTick : 0}`}
                        animate={shakeMotion(Boolean(errors.phone))}
                        transition={{ duration: 0.3 }}
                        className="mb-2"
                      >
                        <label htmlFor="reg-phone" className={LABEL_CLASS}>
                          Mobile No. <span className="text-[#D8369C]">*</span>
                        </label>
                        <div className="flex gap-2">
                          {/* Desktop native country code select */}
                          <select
                            aria-label="Country Code"
                            {...register("countryCode", {
                              onChange: () => {
                                if (getValues("phone")) void trigger("phone");
                              },
                            })}
                            className="hidden sm:block h-11 w-[124px] shrink-0 px-2.5 rounded-xl bg-[#EBE7E2]/35 border border-[#313607]/15 text-sm text-[#313607] outline-none focus:bg-white focus:border-[#313607] focus:ring-4 focus:ring-[#D8369C]/15 transition-all duration-200 cursor-pointer"
                          >
                            {COUNTRY_CODES.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.label}
                              </option>
                            ))}
                          </select>

                          {/* Mobile country code bottom drawer trigger */}
                          <button
                            type="button"
                            aria-label="Select country code"
                            aria-haspopup="dialog"
                            aria-expanded={activeMobileDrawer === "countryCode"}
                            onClick={() => setActiveMobileDrawer("countryCode")}
                            className="sm:hidden h-11 w-[116px] shrink-0 px-3 rounded-xl bg-[#EBE7E2]/35 border border-[#313607]/15 text-sm font-medium text-[#313607] flex items-center justify-between gap-1 cursor-pointer"
                          >
                            <span className="truncate tabular-nums">
                              {COUNTRY_CODES.find(
                                (c) => c.code === watched.countryCode
                              )?.label ||
                                watched.countryCode ||
                                "+91 (IN)"}
                            </span>
                            <ChevronDown
                              className="w-4 h-4 text-[#313607]/60 shrink-0"
                              aria-hidden="true"
                            />
                          </button>
                          <input
                            id="reg-phone"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel-national"
                            maxLength={16}
                            {...register("phone", {
                              onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                                const sanitized = e.target.value.replace(
                                  /[^0-9+\-().\s]/g,
                                  ""
                                );
                                if (sanitized !== e.target.value) {
                                  setValue("phone", sanitized, {
                                    shouldValidate: true,
                                    shouldDirty: true,
                                  });
                                }
                              },
                              validate: (val) =>
                                validatePhoneInput(
                                  val,
                                  getValues("countryCode")
                                ),
                            })}
                            placeholder="98765 43210"
                            className={`${INPUT_BASE_CLASS} ${
                              errors.phone ? "border-red-500" : ""
                            }`}
                          />
                        </div>
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#313607]/60">
                          <Lock className="w-3.5 h-3.5 text-[#313607]/50 shrink-0" />
                          <span>
                            We never spam or share your phone publicly
                          </span>
                        </p>
                        {errors.phone && (
                          <p className="text-xs text-red-600 mt-1 font-medium">
                            {errors.phone.message}
                          </p>
                        )}
                      </motion.div>
                    </motion.div>
                  )}

                  {/* STEP 2: Academic Details */}
                  {step === 2 && (
                    <motion.div
                      key="step2"
                      custom={direction}
                      variants={stepVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.25, ease: "easeOut" }}
                    >
                      <h2 className="text-xl sm:text-2xl font-bold text-[#313607] mb-1">
                        Your campus roots
                      </h2>
                      <p className="text-sm text-[#313607]/65 mb-6">
                        Select your polytechnic campus, branch, and graduation
                        batch.
                      </p>

                      {/* Institution Selectable Cards (Hick's Law) */}
                      <motion.div
                        key={`institution-${errors.institutionId ? shakeTick : 0}`}
                        animate={shakeMotion(Boolean(errors.institutionId))}
                        transition={{ duration: 0.3 }}
                        className="mb-5"
                      >
                        <span className={LABEL_CLASS}>
                          Institution <span className="text-[#D8369C]">*</span>
                        </span>
                        {/* Hidden registered input for react-hook-form validation */}
                        <input
                          type="hidden"
                          {...register("institutionId", {
                            required: "Institution is required",
                          })}
                        />

                        {isLoadingInstitutions ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {[0, 1].map((idx) => (
                              <div
                                key={idx}
                                className="h-28 rounded-2xl bg-[#EBE7E2]/60 animate-pulse border border-[#313607]/10"
                              />
                            ))}
                          </div>
                        ) : (
                          <div
                            role="radiogroup"
                            aria-label="Institution"
                            className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
                          >
                            {institutions.map((inst) => {
                              const isSelected =
                                selectedInstitutionId === inst._id;
                              return (
                                <button
                                  key={inst._id}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  onClick={() =>
                                    handleSelectInstitution(inst._id)
                                  }
                                  className={`relative text-left p-4 rounded-2xl transition-all duration-200 cursor-pointer active:scale-[0.98] ${
                                    isSelected
                                      ? "border-2 border-[#313607] bg-[#313607]/5 shadow-xs"
                                      : "border border-[#313607]/15 bg-[#EBE7E2]/25 hover:border-[#313607]/40 hover:bg-[#EBE7E2]/45"
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2 mb-2">
                                    <span
                                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                        isSelected
                                          ? "bg-[#313607] text-white"
                                          : "bg-white text-[#313607]/70 border border-[#313607]/12"
                                      }`}
                                    >
                                      <Building2 className="w-4 h-4" />
                                    </span>
                                    {isSelected && (
                                      <span className="w-6 h-6 rounded-full bg-[#313607] text-white flex items-center justify-center shrink-0">
                                        <Check className="w-3.5 h-3.5" />
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-sm font-bold text-[#313607] leading-snug">
                                    {inst.name}
                                  </p>
                                  <p className="text-xs text-[#313607]/60 mt-1">
                                    Est. {inst.establishedYear}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {errors.institutionId && (
                          <p className="text-xs text-red-600 mt-1.5 font-medium">
                            {errors.institutionId.message}
                          </p>
                        )}
                      </motion.div>

                      {/* Batch & Department Row */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                        <motion.div
                          key={`batch-${errors.batch ? shakeTick : 0}`}
                          animate={shakeMotion(Boolean(errors.batch))}
                          transition={{ duration: 0.3 }}
                        >
                          <label htmlFor="reg-batch" className={LABEL_CLASS}>
                            Batch/Year of Graduation{" "}
                            <span className="text-[#D8369C]">*</span>
                          </label>
                          {/* Desktop native select (also keeps form registration & tests intact) */}
                          <select
                            id="reg-batch"
                            {...register("batch", {
                              required: "Batch is required",
                            })}
                            className={`hidden sm:block ${INPUT_BASE_CLASS} cursor-pointer ${
                              errors.batch ? "border-red-500" : ""
                            }`}
                          >
                            <option value="">Select batch year</option>
                            {batches.map((year) => (
                              <option key={year} value={year}>
                                {year}
                              </option>
                            ))}
                          </select>

                          {/* Mobile trigger button opening Bottom Drawer */}
                          <button
                            type="button"
                            aria-haspopup="dialog"
                            aria-expanded={activeMobileDrawer === "batch"}
                            onClick={() => setActiveMobileDrawer("batch")}
                            className={`sm:hidden flex items-center justify-between text-left ${INPUT_BASE_CLASS} cursor-pointer ${
                              errors.batch ? "border-red-500" : ""
                            }`}
                          >
                            <span
                              className={
                                watched.batch
                                  ? "text-[#313607] font-medium tabular-nums"
                                  : "text-[#313607]/45"
                              }
                            >
                              {watched.batch || "Select batch year"}
                            </span>
                            <ChevronDown
                              className="w-4 h-4 text-[#313607]/60 shrink-0"
                              aria-hidden="true"
                            />
                          </button>

                          {errors.batch && (
                            <p className="text-xs text-red-600 mt-1 font-medium">
                              {errors.batch.message}
                            </p>
                          )}
                        </motion.div>

                        <motion.div
                          key={`dept-${errors.departmentId ? shakeTick : 0}`}
                          animate={shakeMotion(Boolean(errors.departmentId))}
                          transition={{ duration: 0.3 }}
                        >
                          <label
                            htmlFor="reg-department"
                            className={LABEL_CLASS}
                          >
                            Department <span className="text-[#D8369C]">*</span>
                          </label>
                          {/* Desktop native select */}
                          <select
                            id="reg-department"
                            disabled={
                              !selectedInstitutionId || isLoadingDepartments
                            }
                            {...register("departmentId", {
                              required: "Department is required",
                            })}
                            className={`hidden sm:block ${INPUT_BASE_CLASS} ${
                              !selectedInstitutionId
                                ? "opacity-60 cursor-not-allowed"
                                : "cursor-pointer"
                            } ${errors.departmentId ? "border-red-500" : ""}`}
                          >
                            <option value="">
                              {!selectedInstitutionId
                                ? "Select campus first"
                                : isLoadingDepartments
                                  ? "Loading branches..."
                                  : "Select branch"}
                            </option>
                            {departments.map((dept) => (
                              <option key={dept._id} value={dept._id}>
                                {dept.name}
                              </option>
                            ))}
                          </select>

                          {/* Mobile trigger button opening Department Bottom Drawer */}
                          <button
                            type="button"
                            disabled={
                              !selectedInstitutionId || isLoadingDepartments
                            }
                            aria-haspopup="dialog"
                            aria-expanded={activeMobileDrawer === "department"}
                            onClick={() => setActiveMobileDrawer("department")}
                            className={`sm:hidden flex items-center justify-between text-left ${INPUT_BASE_CLASS} ${
                              !selectedInstitutionId || isLoadingDepartments
                                ? "opacity-60 cursor-not-allowed"
                                : "cursor-pointer"
                            } ${errors.departmentId ? "border-red-500" : ""}`}
                          >
                            <span
                              className={`truncate ${
                                selectedDepartment
                                  ? "text-[#313607] font-medium"
                                  : "text-[#313607]/45"
                              }`}
                            >
                              {!selectedInstitutionId
                                ? "Select campus first"
                                : isLoadingDepartments
                                  ? "Loading branches..."
                                  : selectedDepartment?.name || "Select branch"}
                            </span>
                            <ChevronDown
                              className="w-4 h-4 text-[#313607]/60 shrink-0"
                              aria-hidden="true"
                            />
                          </button>
                          {errors.departmentId && (
                            <p className="text-xs text-red-600 mt-1 font-medium">
                              {errors.departmentId.message}
                            </p>
                          )}
                        </motion.div>
                      </div>

                      {/* Short Bio / Campus Memory with Live Counter */}
                      <div>
                        <label htmlFor="reg-bio" className={LABEL_CLASS}>
                          Short Bio or Campus Memory (Optional)
                        </label>
                        <div className="relative">
                          <textarea
                            id="reg-bio"
                            rows={3}
                            maxLength={200}
                            {...register("bio")}
                            placeholder="Share a favorite campus memory, hostel story, or what you're working on..."
                            className="w-full px-3.5 py-3 pb-7 rounded-xl bg-[#EBE7E2]/35 border border-[#313607]/15 text-sm text-[#313607] placeholder:text-[#313607]/40 outline-none focus:bg-white focus:border-[#313607] focus:ring-4 focus:ring-[#D8369C]/15 transition-all duration-200 resize-none"
                          />
                          <span className="pointer-events-none absolute bottom-2.5 right-3 text-[11px] font-medium text-[#313607]/50 tabular-nums">
                            {bioValue.length}/200
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 3: Professional Info */}
                  {step === 3 && (
                    <motion.div
                      key="step3"
                      custom={direction}
                      variants={stepVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.25, ease: "easeOut" }}
                    >
                      <h2 className="text-xl sm:text-2xl font-bold text-[#313607] mb-1">
                        Where are you now?
                      </h2>
                      <p className="text-sm text-[#313607]/65 mb-6">
                        Tell us your current status, home town, and optional
                        career details.
                      </p>

                      {/* Current Status (Required Radio Group + Other) */}
                      <motion.div
                        key={`currentStatus-${errors.currentStatus || errors.currentStatusOther ? shakeTick : 0}`}
                        animate={shakeMotion(
                          Boolean(errors.currentStatus || errors.currentStatusOther)
                        )}
                        transition={{ duration: 0.3 }}
                        className="mb-5"
                      >
                        <span className={LABEL_CLASS}>
                          Current Status <span className="text-[#D8369C]">*</span>
                        </span>
                        <input
                          type="hidden"
                          {...register("currentStatus", {
                            required: "Current status is required",
                          })}
                        />
                        <div
                          role="radiogroup"
                          aria-label="Current Status"
                          className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                        >
                          {CURRENT_STATUS_OPTIONS.map((option) => {
                            const isSelected = watched.currentStatus === option;
                            return (
                              <button
                                key={option}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                onClick={() => {
                                  setValue("currentStatus", option, {
                                    shouldValidate: true,
                                    shouldDirty: true,
                                  });
                                  if (option !== "Other") {
                                    setValue("currentStatusOther", "", {
                                      shouldValidate: true,
                                    });
                                  }
                                }}
                                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left text-sm font-medium transition-all duration-150 cursor-pointer ${
                                  isSelected
                                    ? "border-2 border-[#313607] bg-[#313607]/8 text-[#313607] font-semibold"
                                    : "border-[#313607]/15 bg-[#EBE7E2]/30 text-[#313607]/80 hover:border-[#313607]/35"
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                                    isSelected
                                      ? "border-[#313607] bg-[#313607]"
                                      : "border-[#313607]/35 bg-white"
                                  }`}
                                >
                                  {isSelected && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                  )}
                                </span>
                                <span>{option}</span>
                              </button>
                            );
                          })}
                        </div>
                        {watched.currentStatus === "Other" && (
                          <div className="mt-2.5">
                            <input
                              id="reg-current-status-other"
                              type="text"
                              placeholder="Please specify your current status..."
                              {...register("currentStatusOther", {
                                validate: (val) =>
                                  getValues("currentStatus") !== "Other" ||
                                  (val || "").trim().length >= 2 ||
                                  "Please specify your current status",
                              })}
                              className={`${INPUT_BASE_CLASS} ${
                                errors.currentStatusOther ? "border-red-500" : ""
                              }`}
                            />
                            {errors.currentStatusOther && (
                              <p className="text-xs text-red-600 mt-1 font-medium">
                                {errors.currentStatusOther.message}
                              </p>
                            )}
                          </div>
                        )}
                        {errors.currentStatus && (
                          <p className="text-xs text-red-600 mt-1.5 font-medium">
                            {errors.currentStatus.message}
                          </p>
                        )}
                      </motion.div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                        <div>
                          <label htmlFor="reg-role" className={LABEL_CLASS}>
                            Current Job Title / Role (if applicable)
                          </label>
                          <input
                            id="reg-role"
                            type="text"
                            {...register("currentRole")}
                            placeholder="e.g., Junior Engineer"
                            className={INPUT_BASE_CLASS}
                          />
                        </div>

                        <div>
                          <label htmlFor="reg-company" className={LABEL_CLASS}>
                            Organization / Company Name (if applicable)
                          </label>
                          <input
                            id="reg-company"
                            type="text"
                            {...register("currentCompany")}
                            placeholder="e.g., UPPWD / L&T"
                            className={INPUT_BASE_CLASS}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                        <div>
                          <label htmlFor="reg-location" className={LABEL_CLASS}>
                            Posting Location or Living in City
                          </label>
                          <input
                            id="reg-location"
                            type="text"
                            {...register("location")}
                            placeholder="Village, City, State, Country"
                            className={INPUT_BASE_CLASS}
                          />
                        </div>

                        <motion.div
                          key={`hometown-${errors.hometown ? shakeTick : 0}`}
                          animate={shakeMotion(Boolean(errors.hometown))}
                          transition={{ duration: 0.3 }}
                        >
                          <label htmlFor="reg-hometown" className={LABEL_CLASS}>
                            Home Town (Village, City, State, Country){" "}
                            <span className="text-[#D8369C]">*</span>
                          </label>
                          <input
                            id="reg-hometown"
                            type="text"
                            {...register("hometown", {
                              required: "Home town is required",
                              minLength: {
                                value: 2,
                                message: "Please enter your home town",
                              },
                            })}
                            placeholder="e.g., Azamgarh, Uttar Pradesh, India"
                            className={`${INPUT_BASE_CLASS} ${
                              errors.hometown ? "border-red-500" : ""
                            }`}
                          />
                          {errors.hometown && (
                            <p className="text-xs text-red-600 mt-1 font-medium">
                              {errors.hometown.message}
                            </p>
                          )}
                        </motion.div>
                      </div>

                      <div className="mb-4">
                        <label htmlFor="reg-sector" className={LABEL_CLASS}>
                          Employment Sector (Optional)
                        </label>
                        {/* Desktop native select */}
                        <select
                          id="reg-sector"
                          {...register("employmentSector")}
                          className={`hidden sm:block ${INPUT_BASE_CLASS} cursor-pointer`}
                        >
                          <option value="">Select sector (optional)</option>
                          {EMPLOYMENT_SECTOR_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>

                        {/* Mobile trigger button opening Sector Bottom Drawer */}
                        <button
                          type="button"
                          aria-haspopup="dialog"
                          aria-expanded={activeMobileDrawer === "sector"}
                          onClick={() => setActiveMobileDrawer("sector")}
                          className={`sm:hidden flex items-center justify-between text-left ${INPUT_BASE_CLASS} cursor-pointer`}
                        >
                          <span
                            className={
                              watched.employmentSector
                                ? "text-[#313607] font-medium"
                                : "text-[#313607]/45"
                            }
                          >
                            {EMPLOYMENT_SECTOR_OPTIONS.find(
                              (opt) => opt.value === watched.employmentSector
                            )?.label || "Select sector (optional)"}
                          </span>
                          <ChevronDown
                            className="w-4 h-4 text-[#313607]/60 shrink-0"
                            aria-hidden="true"
                          />
                        </button>
                      </div>

                      {/* Interactive Skill Tag Chip Selector */}
                      <div className="mb-4">
                        <label htmlFor="reg-skills" className={LABEL_CLASS}>
                          Skills
                        </label>
                        <input type="hidden" {...register("skills")} />

                        <div className="min-h-11 px-3 py-2 rounded-xl bg-[#EBE7E2]/35 border border-[#313607]/15 focus-within:bg-white focus-within:border-[#313607] focus-within:ring-4 focus-within:ring-[#D8369C]/15 transition-all duration-200 flex flex-wrap items-center gap-1.5">
                          {selectedSkills.map((skill) => (
                            <span
                              key={skill}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#313607] text-[#EBE7E2] text-xs font-medium"
                            >
                              <span>{skill}</span>
                              <button
                                type="button"
                                onClick={() => toggleSkill(skill)}
                                aria-label={`Remove ${skill}`}
                                className="hover:text-[#D8369C] transition-colors cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                          <input
                            id="reg-skills"
                            type="text"
                            value={skillInput}
                            onChange={(e) => setSkillInput(e.target.value)}
                            onKeyDown={handleSkillKeyDown}
                            onBlur={() => {
                              if (skillInput.trim()) addSkill(skillInput);
                            }}
                            placeholder={
                              selectedSkills.length === 0
                                ? "Type a skill and press Enter..."
                                : "Add another..."
                            }
                            className="flex-1 min-w-[140px] bg-transparent text-sm text-[#313607] placeholder:text-[#313607]/40 outline-none py-0.5"
                          />
                        </div>

                        {/* Department-Based Suggested Chips */}
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-medium text-[#313607]/55 mr-0.5">
                            Suggested:
                          </span>
                          {suggestedSkills.map((skill) => {
                            const active = selectedSkills.some(
                              (s) => s.toLowerCase() === skill.toLowerCase()
                            );
                            return (
                              <button
                                key={skill}
                                type="button"
                                onClick={() => toggleSkill(skill)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer active:scale-95 ${
                                  active
                                    ? "bg-[#313607]/12 border border-[#313607] text-[#313607]"
                                    : "bg-[#EBE7E2]/70 border border-[#313607]/12 text-[#313607]/75 hover:border-[#313607]/35"
                                }`}
                              >
                                {active ? (
                                  <Check className="w-3 h-3 text-[#D8369C]" />
                                ) : (
                                  <Plus className="w-3 h-3" />
                                )}
                                <span>{skill}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* LinkedIn */}
                      <motion.div
                        key={`linkedin-${errors.linkedin ? shakeTick : 0}`}
                        animate={shakeMotion(Boolean(errors.linkedin))}
                        transition={{ duration: 0.3 }}
                        className="mb-5"
                      >
                        <label htmlFor="reg-linkedin" className={LABEL_CLASS}>
                          LinkedIn Profile URL
                        </label>
                        <input
                          id="reg-linkedin"
                          type="url"
                          {...register("linkedin", {
                            validate: (val) => {
                              const trimmed = (val || "").trim();
                              if (!trimmed) return true;
                              return (
                                /^https?:\/\/\S+$/i.test(trimmed) ||
                                "Please enter a valid URL starting with http:// or https://"
                              );
                            },
                          })}
                          placeholder="https://linkedin.com/in/yourprofile"
                          className={`${INPUT_BASE_CLASS} ${
                            errors.linkedin ? "border-red-500" : ""
                          }`}
                        />
                        {errors.linkedin && (
                          <p className="text-xs text-red-600 mt-1 font-medium">
                            {errors.linkedin.message}
                          </p>
                        )}
                      </motion.div>

                      {/* Give Back Toggleable Icon Pills */}
                      <div>
                        <p className={LABEL_CLASS}>
                          How would you like to give back?
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {giveBackOptions.map(({ field, label, icon: Icon }) => {
                            const isChecked = Boolean(watched[field]);
                            return (
                              <button
                                key={field}
                                type="button"
                                role="switch"
                                aria-checked={isChecked}
                                onClick={() =>
                                  setValue(field, !isChecked, {
                                    shouldDirty: true,
                                  })
                                }
                                className={`flex items-center justify-between gap-2.5 px-4 py-3 rounded-xl border text-left text-sm font-semibold transition-all duration-150 cursor-pointer active:scale-95 ${
                                  isChecked
                                    ? "bg-[#313607]/10 border-[#313607] text-[#313607]"
                                    : "bg-[#EBE7E2]/30 border-[#313607]/15 text-[#313607]/75 hover:border-[#313607]/35"
                                }`}
                              >
                                <span className="inline-flex items-center gap-2.5">
                                  <Icon
                                    className={`w-4 h-4 shrink-0 ${
                                      isChecked
                                        ? "text-[#D8369C]"
                                        : "text-[#313607]/55"
                                    }`}
                                  />
                                  <span>{label}</span>
                                </span>
                                <span
                                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                    isChecked
                                      ? "bg-[#313607] text-white"
                                      : "border border-[#313607]/25 bg-white"
                                  }`}
                                >
                                  {isChecked && <Check className="w-3 h-3" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Navigation Footer */}
                <div className="mt-7 pt-5 border-t border-[#313607]/10 flex items-center justify-between gap-3">
                  {step > 1 ? (
                    <button
                      key="btn-prev"
                      type="button"
                      disabled={isLoading}
                      onClick={prevStep}
                      className="h-12 px-4 sm:px-5 rounded-xl bg-transparent hover:bg-[#313607]/8 text-[#313607] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  {step < totalSteps ? (
                    <button
                      key="btn-next"
                      type="button"
                      onClick={nextStep}
                      className={`h-12 px-6 rounded-xl bg-[#313607] hover:bg-[#313607]/90 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.99] ${
                        step === 1 ? "w-full sm:w-auto" : ""
                      }`}
                    >
                      <span>
                        {step === 1
                          ? "Continue to Academics"
                          : "Continue to Career"}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      key="btn-submit"
                      type="submit"
                      disabled={isLoading}
                      className="h-12 px-7 rounded-xl bg-[#D8369C] hover:brightness-105 hover:-translate-y-0.5 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md shadow-[#D8369C]/25 transition-all cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed active:scale-[0.99]"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <>
                          <span>Join the Network</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>

          {/* RIGHT COLUMN (40%): Sticky Live Alumni Card Preview */}
          <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24">
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#313607]/60">
                Real-time Directory Preview
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#313607]/65">
                <span className="w-2 h-2 rounded-full bg-[#D8369C] animate-pulse" />
                Live
              </span>
            </div>
            <LiveAlumniCard {...cardProps} />
            <p className="mt-3 text-xs text-[#313607]/55 px-1 leading-relaxed">
              This is how your card will appear to verified alumni once
              approved. Your email and phone number are never shown publicly.
            </p>
          </aside>
        </div>
      </div>

      {/* Unified Mobile Select Bottom Drawer (Country Code, Batch, Department, Sector) */}
      <AnimatePresence>
        {activeMobileDrawer && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              activeMobileDrawer === "countryCode"
                ? "Select country code"
                : activeMobileDrawer === "batch"
                  ? "Select batch year"
                  : activeMobileDrawer === "department"
                    ? "Select department"
                    : "Select employment sector"
            }
            className="sm:hidden fixed inset-0 z-50 flex items-end"
          >
            {/* Backdrop */}
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setActiveMobileDrawer(null)}
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            />

            {/* Bottom Sheet Panel */}
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
              animate={prefersReducedMotion ? { opacity: 1 } : { y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full rounded-t-3xl bg-[#FAF9F6] border-t border-[#313607]/15 shadow-2xl max-h-[72vh] flex flex-col"
            >
              {/* Drag Handle */}
              <div className="pt-3 pb-1 flex justify-center shrink-0">
                <span
                  aria-hidden="true"
                  className="w-10 h-1 rounded-full bg-[#313607]/20"
                />
              </div>

              {/* Drawer Header */}
              <div className="px-5 py-3 border-b border-[#313607]/10 flex items-center justify-between gap-3 shrink-0">
                <div>
                  <h3 className="text-base font-bold text-[#313607]">
                    {activeMobileDrawer === "countryCode"
                      ? "Select Country Code"
                      : activeMobileDrawer === "batch"
                        ? "Select Batch Year"
                        : activeMobileDrawer === "department"
                          ? "Select Department"
                          : "Select Employment Sector"}
                  </h3>
                  <p className="text-xs text-[#313607]/60 tabular-nums">
                    {activeMobileDrawer === "countryCode"
                      ? "Choose your phone dial code"
                      : activeMobileDrawer === "batch"
                        ? `${batches[batches.length - 1]} – ${batches[0]}`
                        : activeMobileDrawer === "department"
                          ? selectedInstitution?.shortName ||
                            "Choose your engineering branch"
                          : "Optional — tap to select or clear"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveMobileDrawer(null)}
                  aria-label="Close selector"
                  className="w-9 h-9 rounded-full bg-[#EBE7E2] text-[#313607] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Content by Type */}
              {activeMobileDrawer === "batch" && (
                <div className="p-4 pb-8 overflow-y-auto grid grid-cols-4 gap-2.5">
                  {batches.map((year) => {
                    const isSelected = watched.batch === year;
                    return (
                      <button
                        key={year}
                        type="button"
                        onClick={() => {
                          setValue("batch", year, {
                            shouldValidate: true,
                            shouldDirty: true,
                          });
                          setActiveMobileDrawer(null);
                        }}
                        className={`h-11 rounded-xl text-sm font-semibold tabular-nums flex items-center justify-center gap-1 transition-colors duration-150 cursor-pointer ${
                          isSelected
                            ? "bg-[#313607] text-white shadow-xs"
                            : "bg-white border border-[#313607]/12 text-[#313607] active:bg-[#EBE7E2]"
                        }`}
                      >
                        <span>{year}</span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[#D8369C] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeMobileDrawer === "department" && (
                <div className="p-4 pb-8 overflow-y-auto flex flex-col gap-2.5">
                  {departments.map((dept) => {
                    const isSelected = watched.departmentId === dept._id;
                    return (
                      <button
                        key={dept._id}
                        type="button"
                        onClick={() => {
                          setValue("departmentId", dept._id, {
                            shouldValidate: true,
                            shouldDirty: true,
                          });
                          setActiveMobileDrawer(null);
                        }}
                        className={`min-h-[48px] px-4 py-3 rounded-xl text-sm font-semibold text-left flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer ${
                          isSelected
                            ? "bg-[#313607] text-white shadow-xs"
                            : "bg-white border border-[#313607]/12 text-[#313607] active:bg-[#EBE7E2]"
                        }`}
                      >
                        <span>{dept.name}</span>
                        {isSelected && (
                          <Check className="w-4 h-4 text-[#D8369C] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeMobileDrawer === "sector" && (
                <div className="p-4 pb-8 overflow-y-auto space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    {EMPLOYMENT_SECTOR_OPTIONS.map((opt) => {
                      const isSelected = watched.employmentSector === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setValue("employmentSector", opt.value, {
                              shouldValidate: false,
                              shouldDirty: true,
                            });
                            setActiveMobileDrawer(null);
                          }}
                          className={`min-h-[46px] px-3.5 py-2.5 rounded-xl text-sm font-semibold text-left flex items-center justify-between gap-2 transition-colors duration-150 cursor-pointer ${
                            isSelected
                              ? "bg-[#313607] text-white shadow-xs"
                              : "bg-white border border-[#313607]/12 text-[#313607] active:bg-[#EBE7E2]"
                          }`}
                        >
                          <span className="truncate">{opt.label}</span>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-[#D8369C] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {watched.employmentSector && (
                    <button
                      type="button"
                      onClick={() => {
                        setValue("employmentSector", "", {
                          shouldValidate: false,
                          shouldDirty: true,
                        });
                        setActiveMobileDrawer(null);
                      }}
                      className="w-full h-11 rounded-xl border border-[#313607]/15 bg-[#EBE7E2]/60 text-xs font-semibold text-[#313607]/75 cursor-pointer"
                    >
                      Clear selection
                    </button>
                  )}
                </div>
              )}

              {activeMobileDrawer === "countryCode" && (
                <div className="p-4 pb-8 overflow-y-auto grid grid-cols-2 gap-2.5">
                  {COUNTRY_CODES.map((c) => {
                    const isSelected = watched.countryCode === c.code;
                    return (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => {
                          setValue("countryCode", c.code, {
                            shouldValidate: false,
                            shouldDirty: true,
                          });
                          if (getValues("phone")) void trigger("phone");
                          setActiveMobileDrawer(null);
                        }}
                        className={`min-h-[46px] px-3.5 py-2.5 rounded-xl text-sm font-semibold tabular-nums flex items-center justify-between gap-2 transition-colors duration-150 cursor-pointer ${
                          isSelected
                            ? "bg-[#313607] text-white shadow-xs"
                            : "bg-white border border-[#313607]/12 text-[#313607] active:bg-[#EBE7E2]"
                        }`}
                      >
                        <span>{c.label}</span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[#D8369C] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bottom Error Toast (Mobile-First, Always Visible) */}
      <AnimatePresence>
        {error && (
          <motion.div
            key={toastTick}
            role="alert"
            aria-live="assertive"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 36, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-2rem)] max-w-md rounded-2xl bg-[#1F1215] border border-red-400/40 text-white px-4 py-3.5 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.45)] flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <p className="text-sm font-medium leading-snug text-red-50 flex-1">
              {error}
            </p>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="p-1 -mr-1 -mt-0.5 rounded-lg text-red-200/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
