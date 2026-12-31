import type {
  AlumniEvent,
  AnnouncementItem,
  ContactEnquiryPayload,
  Department,
  DepartmentMetrics,
  GalleryItem,
  Institution,
  JobOpportunity,
  SocialLinks,
  SuccessStory,
  WebsiteSettingsData,
} from '@/types';
import { getAdminPreview } from '@/lib/adminPreview';

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export class ApiError extends Error {
  status: number;
  details?: Array<{ field: string; message: string }>;

  constructor(
    message: string,
    status: number,
    details?: Array<{ field: string; message: string }>
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

const DIRECTORY_UNAVAILABLE_MESSAGE =
  'Alumni directory is temporarily unavailable. Please try again.';

const parseJsonSafe = async (response: Response) => {
  try {
    return await response.json();
  } catch {
    return {};
  }
};

const handleResponse = async (response: Response) => {
  const data = await parseJsonSafe(response);

  if (!response.ok) {
    const rawDetails = Array.isArray(data?.details)
      ? (data.details as Array<{ field: string; message: string }>)
      : undefined;
    const detailMessage = rawDetails
      ? rawDetails.map((d) => d.message).filter(Boolean).join('. ')
      : '';
    const fallbackMessage =
      response.status === 502 || response.status === 503 || response.status === 504
        ? DIRECTORY_UNAVAILABLE_MESSAGE
        : 'Something went wrong';
    const message =
      detailMessage ||
      (typeof data?.error === 'string' && data.error ? data.error : '') ||
      fallbackMessage;
    throw new ApiError(message, response.status, rawDetails);
  }
  return data;
};

const DEFAULT_DIRECTORY_TIMEOUT_MS = 15000;

const fetchWithTimeout = async (
  url: string,
  options: { signal?: AbortSignal; timeoutMs?: number } = {}
): Promise<Response> => {
  const timeoutMs = options.timeoutMs ?? DEFAULT_DIRECTORY_TIMEOUT_MS;
  const controller = new AbortController();
  let didTimeout = false;

  const callerSignal = options.signal;
  const onCallerAbort = () => controller.abort();

  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  const timerId = setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, { signal: controller.signal });
  } catch (err) {
    if (didTimeout && !callerSignal?.aborted) {
      throw new ApiError(DIRECTORY_UNAVAILABLE_MESSAGE, 504);
    }
    throw err;
  } finally {
    clearTimeout(timerId);
    if (callerSignal) {
      callerSignal.removeEventListener('abort', onCallerAbort);
    }
  }
};

const toQueryString = (params: Record<string, unknown>): string => {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      sp.append(key, String(value));
    }
  });
  return sp.toString();
};

export const institutionApi = {
  list: async (signal?: AbortSignal): Promise<{ success: boolean; data: Institution[] }> => {
    const response = await fetch(`${API_BASE}/institutions`, { signal });
    return handleResponse(response);
  },

  getBySlug: async (
    slug: string,
    signal?: AbortSignal
  ): Promise<{ success: boolean; data: Institution }> => {
    const response = await fetch(
      `${API_BASE}/institutions/${encodeURIComponent(slug)}`,
      { signal }
    );
    return handleResponse(response);
  },

  getDepartments: async (
    institutionSlug: string,
    options: { forRegistration?: boolean; signal?: AbortSignal } = {}
  ): Promise<{ success: boolean; data: Department[] }> => {
    const query = options.forRegistration ? '?forRegistration=true' : '';
    const response = await fetch(
      `${API_BASE}/institutions/${encodeURIComponent(institutionSlug)}/departments${query}`,
      { signal: options.signal }
    );
    return handleResponse(response);
  },

  getDepartmentDetail: async (
    institutionSlug: string,
    departmentSlug: string,
    signal?: AbortSignal
  ): Promise<{
    success: boolean;
    data: {
      institution: Institution;
      department: Department;
      siblingDepartments?: Department[];
      metrics?: DepartmentMetrics;
    };
  }> => {
    const response = await fetch(
      `${API_BASE}/institutions/${encodeURIComponent(institutionSlug)}/departments/${encodeURIComponent(departmentSlug)}`,
      { signal }
    );
    return handleResponse(response);
  },
};

export const alumniApi = {
  getAlumni: async (
    params: {
      q?: string;
      institution?: string;
      institutionId?: string;
      department?: string;
      departmentId?: string;
      batch?: string;
      graduationYear?: string;
      location?: string;
      city?: string;
      company?: string;
      employmentSector?: string;
      availableForMentorship?: boolean | string;
      availableForReferrals?: boolean | string;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: string;
    } = {},
    options: { signal?: AbortSignal; timeoutMs?: number } = {}
  ) => {
    const qs = toQueryString(params);
    const response = await fetchWithTimeout(`${API_BASE}/alumni?${qs}`, {
      signal: options.signal,
      timeoutMs: options.timeoutMs,
    });
    return handleResponse(response);
  },

  search: async (
    query: string,
    page = 1,
    limit = 12,
    options: { signal?: AbortSignal; timeoutMs?: number } = {}
  ) => {
    const response = await fetchWithTimeout(
      `${API_BASE}/alumni?q=${encodeURIComponent(query)}&page=${page}&limit=${limit}`,
      { signal: options.signal, timeoutMs: options.timeoutMs }
    );
    return handleResponse(response);
  },

  getFeatured: async (signal?: AbortSignal) => {
    const response = await fetch(`${API_BASE}/alumni/featured`, { signal });
    return handleResponse(response);
  },

  getOne: async (idOrPublicId: string, signal?: AbortSignal) => {
    const response = await fetch(
      `${API_BASE}/alumni/${encodeURIComponent(idOrPublicId)}`,
      { signal }
    );
    return handleResponse(response);
  },

  getStats: async (signal?: AbortSignal) => {
    const response = await fetch(`${API_BASE}/alumni/stats`, { signal });
    return handleResponse(response);
  },

  submit: async (formData: FormData, signal?: AbortSignal) => {
    const response = await fetch(`${API_BASE}/alumni/submit`, {
      method: 'POST',
      body: formData,
      signal,
    });
    return handleResponse(response);
  },

  sendContactRequest: async (
    idOrPublicId: string,
    payload: { senderName: string; senderEmail: string; subject: string; message: string }
  ) => {
    const response = await fetch(
      `${API_BASE}/alumni/${encodeURIComponent(idOrPublicId)}/contact-request`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    return handleResponse(response);
  },
};

export const contactApi = {
  submit: async (payload: ContactEnquiryPayload) => {
    const response = await fetch(`${API_BASE}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },
};

export const settingsApi = {
  getPublic: async (
    signal?: AbortSignal
  ): Promise<{ success: boolean; data: WebsiteSettingsData }> => {
    const response = await fetch(`${API_BASE}/settings/public`, { signal });
    return handleResponse(response);
  },
};

export const homeApi = {
  getHomeData: async (signal?: AbortSignal) => {
    const response = await fetch(`${API_BASE}/home`, { signal });
    return handleResponse(response);
  },
};

export const storiesApi = {
  list: async (
    params: { q?: string; category?: string; institution?: string; page?: number; limit?: number } = {},
    signal?: AbortSignal
  ) => {
    const qs = toQueryString(params);
    const response = await fetch(`${API_BASE}/success-stories?${qs}`, { signal });
    return handleResponse(response);
  },
  getBySlug: async (slug: string, signal?: AbortSignal) => {
    const response = await fetch(`${API_BASE}/success-stories/${encodeURIComponent(slug)}`, { signal });
    return handleResponse(response);
  },
  submit: async (payload: {
    title: string;
    description: string;
    category: string;
    alumniName: string;
    alumniBatch?: string;
    submitterEmail?: string;
    institutionId?: string;
    achievementDate?: string;
    coverImage?: string;
    supportingDocumentUrl?: string;
  }) => {
    const response = await fetch(`${API_BASE}/success-stories/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },
};

export const opportunitiesApi = {
  list: async (
    params: {
      q?: string;
      opportunityType?: string;
      department?: string;
      batch?: string;
      workMode?: string;
      location?: string;
      institution?: string;
      page?: number;
      limit?: number;
    } = {},
    signal?: AbortSignal
  ) => {
    const qs = toQueryString(params);
    const response = await fetch(`${API_BASE}/opportunities?${qs}`, { signal });
    return handleResponse(response);
  },
  getBySlug: async (slug: string, signal?: AbortSignal) => {
    const response = await fetch(`${API_BASE}/opportunities/${encodeURIComponent(slug)}`, { signal });
    return handleResponse(response);
  },
  submit: async (payload: {
    title: string;
    company: string;
    opportunityType: string;
    description: string;
    eligibleDepartments?: string[];
    eligibleGraduationYears?: string[];
    requiredExperience?: string;
    location?: string;
    workMode?: 'ONSITE' | 'REMOTE' | 'HYBRID';
    salaryRange?: string;
    applicationDeadline: string;
    applicationUrl: string;
    postedByName: string;
    postedByEmail?: string;
    institutionId?: string;
  }) => {
    const response = await fetch(`${API_BASE}/opportunities/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },
  report: async (slug: string, payload: { reporterEmail?: string; reason: string }) => {
    const response = await fetch(`${API_BASE}/opportunities/${encodeURIComponent(slug)}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },
};

export const eventsApi = {
  list: async (
    params: { scope?: 'upcoming' | 'past' | 'all'; eventType?: string; institution?: string; page?: number; limit?: number } = {},
    signal?: AbortSignal
  ) => {
    const qs = toQueryString(params);
    const response = await fetch(`${API_BASE}/events?${qs}`, { signal });
    return handleResponse(response);
  },
  getBySlug: async (slug: string, signal?: AbortSignal) => {
    const response = await fetch(`${API_BASE}/events/${encodeURIComponent(slug)}`, { signal });
    return handleResponse(response);
  },
  register: async (
    slug: string,
    payload: { name: string; email: string; phone?: string; batch?: string; department?: string }
  ) => {
    const response = await fetch(`${API_BASE}/events/${encodeURIComponent(slug)}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },
  cancelRegistration: async (slug: string, payload: { email: string; cancellationToken: string }) => {
    const response = await fetch(`${API_BASE}/events/${encodeURIComponent(slug)}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },
};

export const announcementsApi = {
  list: async (params: { institution?: string; limit?: number } = {}, signal?: AbortSignal) => {
    const qs = toQueryString(params);
    const response = await fetch(`${API_BASE}/announcements?${qs}`, { signal });
    return handleResponse(response);
  },
};

export const galleryApi = {
  list: async (params: { institution?: string; category?: string; limit?: number } = {}, signal?: AbortSignal) => {
    const qs = toQueryString(params);
    const response = await fetch(`${API_BASE}/gallery?${qs}`, { signal });
    return handleResponse(response);
  },
};

export const mentorshipApi = {
  listMentors: async (
    params: { q?: string; topic?: string; institution?: string; department?: string; page?: number; limit?: number } = {},
    signal?: AbortSignal
  ) => {
    const qs = toQueryString(params);
    const response = await fetch(`${API_BASE}/mentorship/mentors?${qs}`, { signal });
    return handleResponse(response);
  },
  submitRequest: async (payload: {
    mentorAlumniId: string;
    requesterName: string;
    requesterEmail: string;
    requesterPhone?: string;
    requesterType?: 'STUDENT' | 'ALUMNI';
    requesterBatch?: string;
    requesterDepartment?: string;
    topic: string;
    message: string;
  }) => {
    const response = await fetch(`${API_BASE}/mentorship/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },
};

const buildAdminHeaders = (
  token: string,
  extra: Record<string, string> = {},
  includePreview = true
): Record<string, string> => {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    ...extra,
  };
  if (includePreview) {
    const preview = getAdminPreview();
    if (preview) {
      headers['X-Preview-Role'] = preview.role;
      if (preview.institutionIds.length > 0) {
        headers['X-Preview-Institutions'] = preview.institutionIds.join(',');
      }
    }
  }
  return headers;
};

export const adminApi = {
  login: async (username: string, password: string) => {
    const response = await fetch(`${API_BASE}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    return handleResponse(response);
  },

  verify: async (token: string) => {
    const response = await fetch(`${API_BASE}/admin/verify`, {
      headers: buildAdminHeaders(token, {}, false),
    });
    return handleResponse(response);
  },

  getStats: async (token: string, institutionId?: string) => {
    const qs = institutionId ? `?institutionId=${encodeURIComponent(institutionId)}` : '';
    const response = await fetch(`${API_BASE}/admin/stats${qs}`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },

  getDashboardStats: async (token: string, institutionId?: string) => {
    const qs = institutionId ? `?institutionId=${encodeURIComponent(institutionId)}` : '';
    const response = await fetch(`${API_BASE}/admin/dashboard-stats${qs}`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },

  getAnalytics: async (
    token: string,
    params: { institutionId?: string; departmentId?: string; batch?: string; fromDate?: string; toDate?: string } = {}
  ) => {
    const qs = toQueryString(params);
    const response = await fetch(`${API_BASE}/admin/analytics?${qs}`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },

  getPending: async (token: string, page = 1, limit = 10) => {
    const response = await fetch(`${API_BASE}/admin/pending?page=${page}&limit=${limit}`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },

  getAll: async (token: string, params: Record<string, string | number | undefined> = {}) => {
    const qs = toQueryString({ limit: 'all', ...params });
    const response = await fetch(`${API_BASE}/admin/all?${qs}`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },

  getAlumniDirectory: async (token: string, params: Record<string, string | number | undefined> = {}) => {
    const qs = toQueryString(params);
    const response = await fetch(`${API_BASE}/admin/alumni?${qs}`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },

  createAlumni: async (token: string, data: Record<string, unknown>) => {
    const response = await fetch(`${API_BASE}/admin/alumni`, {
      method: 'POST',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  approve: async (id: string, token: string, expectedStatus?: string) => {
    const response = await fetch(`${API_BASE}/admin/approve/${id}`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(expectedStatus ? { expectedStatus } : {}),
    });
    return handleResponse(response);
  },

  reject: async (id: string, reason: string, token: string, expectedStatus?: string) => {
    const response = await fetch(`${API_BASE}/admin/reject/${id}`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ reason, expectedStatus }),
    });
    return handleResponse(response);
  },

  reviewAlumni: async (
    id: string,
    payload: { toStatus: string; reason?: string; expectedStatus?: string },
    token: string
  ) => {
    const response = await fetch(`${API_BASE}/admin/alumni/${encodeURIComponent(id)}/review`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  updateVisibility: async (id: string, visibilityStatus: string, token: string) => {
    const response = await fetch(`${API_BASE}/admin/alumni/${encodeURIComponent(id)}/visibility`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ visibilityStatus }),
    });
    return handleResponse(response);
  },

  updateFeatured: async (
    id: string,
    payload: { isFeatured: boolean; featuredOrder?: number },
    token: string
  ) => {
    const response = await fetch(`${API_BASE}/admin/alumni/${encodeURIComponent(id)}/feature`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  bulkAction: async (
    payload: {
      action: 'ASSIGN_INSTITUTION' | 'ASSIGN_DEPARTMENT' | 'APPROVE' | 'ARCHIVE';
      ids: string[];
      institutionId?: string;
      departmentId?: string;
    },
    token: string
  ) => {
    const response = await fetch(`${API_BASE}/admin/alumni/bulk-action`, {
      method: 'POST',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  getAlumniHistory: async (id: string, token: string) => {
    const response = await fetch(`${API_BASE}/admin/alumni/${encodeURIComponent(id)}/history`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },

  getAlumniDuplicates: async (id: string, token: string) => {
    const response = await fetch(`${API_BASE}/admin/alumni/${encodeURIComponent(id)}/duplicates`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },

  update: async (id: string, data: Record<string, unknown>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/${id}`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  delete: async (id: string, token: string) => {
    const response = await fetch(`${API_BASE}/admin/${id}`, {
      method: 'DELETE',
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },

  bulkUpload: async (file: File, token: string) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${API_BASE}/admin/bulk-upload`, {
      method: 'POST',
      headers: buildAdminHeaders(token),
      body: formData,
    });
    return handleResponse(response);
  },

  previewImport: async (
    file: File,
    options: { institutionId?: string; columnMapping?: Record<string, string> },
    token: string
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    if (options.institutionId) formData.append('institutionId', options.institutionId);
    if (options.columnMapping) formData.append('columnMapping', JSON.stringify(options.columnMapping));
    const response = await fetch(`${API_BASE}/admin/import/preview`, {
      method: 'POST',
      headers: buildAdminHeaders(token),
      body: formData,
    });
    return handleResponse(response);
  },

  commitImport: async (
    file: File,
    options: { institutionId?: string; columnMapping?: Record<string, string> },
    token: string
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    if (options.institutionId) formData.append('institutionId', options.institutionId);
    if (options.columnMapping) formData.append('columnMapping', JSON.stringify(options.columnMapping));
    const response = await fetch(`${API_BASE}/admin/import/commit`, {
      method: 'POST',
      headers: buildAdminHeaders(token),
      body: formData,
    });
    return handleResponse(response);
  },

  getImportHistory: async (token: string) => {
    const response = await fetch(`${API_BASE}/admin/import/history`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },

  exportAlumniUrl: (params: Record<string, string | undefined>) => {
    const qs = toQueryString(params);
    return `${API_BASE}/admin/export?${qs}`;
  },

  // Institutions & Departments Admin CMS
  getInstitutions: async (token: string, options?: { skipPreview?: boolean }) => {
    const response = await fetch(`${API_BASE}/admin/institutions`, {
      headers: buildAdminHeaders(token, {}, !options?.skipPreview),
    });
    return handleResponse(response);
  },
  createInstitution: async (data: Partial<Institution>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/institutions`, {
      method: 'POST',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
  updateInstitution: async (id: string, data: Partial<Institution>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/institutions/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
  getDepartments: async (token: string, institutionId?: string) => {
    const qs = institutionId ? `?institutionId=${encodeURIComponent(institutionId)}` : '';
    const response = await fetch(`${API_BASE}/admin/departments${qs}`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },
  createDepartment: async (data: Partial<Department>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/departments`, {
      method: 'POST',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
  updateDepartment: async (id: string, data: Partial<Department>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/departments/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  // Admin Users & Activity Logs
  getAdminUsers: async (token: string) => {
    const response = await fetch(`${API_BASE}/admin/users`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },
  createAdminUser: async (data: Record<string, unknown>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/users`, {
      method: 'POST',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
  updateAdminUser: async (id: string, data: Record<string, unknown>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
  getActivityLogs: async (token: string, params: Record<string, string | number | undefined> = {}) => {
    const qs = toQueryString(params);
    const response = await fetch(`${API_BASE}/admin/activity-logs?${qs}`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },

  // Enquiries & Settings
  getEnquiries: async (
    token: string,
    params: { status?: string; page?: number; limit?: number } = {}
  ) => {
    const qs = toQueryString(params);
    const response = await fetch(`${API_BASE}/admin/enquiries?${qs}`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },

  updateEnquiryStatus: async (
    id: string,
    status: 'NEW' | 'READ' | 'RESOLVED',
    token: string
  ) => {
    const response = await fetch(`${API_BASE}/admin/enquiries/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ status }),
    });
    return handleResponse(response);
  },

  getSettings: async (token: string) => {
    const response = await fetch(`${API_BASE}/admin/settings`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },

  updateSettings: async (
    payload: {
      socialLinks?: SocialLinks;
      hero?: WebsiteSettingsData['hero'];
      registrationConfirmationText?: string;
      sectionVisibility?: WebsiteSettingsData['sectionVisibility'];
    },
    token: string
  ) => {
    const response = await fetch(`${API_BASE}/admin/settings`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  // Success Stories, Opportunities, Events, Announcements, Gallery, Mentorship Admin APIs
  getAdminStories: async (token: string, params: Record<string, string | undefined> = {}) => {
    const qs = toQueryString(params);
    const response = await fetch(`${API_BASE}/admin/success-stories?${qs}`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },
  createStory: async (data: Partial<SuccessStory>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/success-stories`, {
      method: 'POST',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
  moderateStory: async (id: string, data: Record<string, unknown>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/success-stories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  getAdminOpportunities: async (token: string, params: Record<string, string | undefined> = {}) => {
    const qs = toQueryString(params);
    const response = await fetch(`${API_BASE}/admin/opportunities?${qs}`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },
  createOpportunity: async (data: Partial<JobOpportunity>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/opportunities`, {
      method: 'POST',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
  moderateOpportunity: async (id: string, data: Record<string, unknown>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/opportunities/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  getAdminEvents: async (token: string) => {
    const response = await fetch(`${API_BASE}/admin/events`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },
  createEvent: async (data: Partial<AlumniEvent>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/events`, {
      method: 'POST',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
  updateEvent: async (id: string, data: Partial<AlumniEvent>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/events/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
  cancelEvent: async (id: string, token: string) => {
    const response = await fetch(`${API_BASE}/admin/events/${encodeURIComponent(id)}/cancel`, {
      method: 'PUT',
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },
  getEventParticipants: async (id: string, token: string) => {
    const response = await fetch(`${API_BASE}/admin/events/${encodeURIComponent(id)}/participants`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },
  markEventAttendance: async (eventId: string, regId: string, status: string, token: string) => {
    const response = await fetch(
      `${API_BASE}/admin/events/${encodeURIComponent(eventId)}/participants/${encodeURIComponent(regId)}`,
      {
        method: 'PUT',
        headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ status }),
      }
    );
    return handleResponse(response);
  },

  getAdminAnnouncements: async (token: string) => {
    const response = await fetch(`${API_BASE}/admin/announcements`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },
  createAnnouncement: async (data: Partial<AnnouncementItem>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/announcements`, {
      method: 'POST',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
  updateAnnouncement: async (id: string, data: Partial<AnnouncementItem>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/announcements/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  getAdminGallery: async (token: string) => {
    const response = await fetch(`${API_BASE}/admin/gallery`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },
  createGalleryItem: async (data: Partial<GalleryItem>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/gallery`, {
      method: 'POST',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
  deleteGalleryItem: async (id: string, token: string) => {
    const response = await fetch(`${API_BASE}/admin/gallery/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },

  getAdminMentorshipRequests: async (token: string, status?: string) => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    const response = await fetch(`${API_BASE}/admin/mentorship/requests${qs}`, {
      headers: buildAdminHeaders(token),
    });
    return handleResponse(response);
  },
  updateMentorshipRequestStatus: async (
    id: string,
    payload: { status: string; responseNote?: string; isReportedAbuse?: boolean; abuseReason?: string },
    token: string
  ) => {
    const response = await fetch(`${API_BASE}/admin/mentorship/requests/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },
};
