export type PreviewableAdminRole = 'INSTITUTION_ADMIN' | 'CONTENT_EDITOR';

export interface AdminRolePreview {
  role: PreviewableAdminRole;
  institutionIds: string[];
  institutionNames: string[];
}

const STORAGE_KEY = 'adminRolePreview';
export const ADMIN_PREVIEW_EVENT = 'admin-preview-changed';

export function getAdminPreview(): AdminRolePreview | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminRolePreview>;
    if (
      parsed.role !== 'INSTITUTION_ADMIN' &&
      parsed.role !== 'CONTENT_EDITOR'
    ) {
      return null;
    }
    const institutionIds = Array.isArray(parsed.institutionIds)
      ? parsed.institutionIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];
    const institutionNames = Array.isArray(parsed.institutionNames)
      ? parsed.institutionNames.filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
      : [];
    if (parsed.role === 'INSTITUTION_ADMIN' && institutionIds.length === 0) {
      return null;
    }
    return {
      role: parsed.role,
      institutionIds,
      institutionNames,
    };
  } catch {
    return null;
  }
}

export function setAdminPreview(preview: AdminRolePreview): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(preview));
  window.dispatchEvent(new Event(ADMIN_PREVIEW_EVENT));
}

export function clearAdminPreview(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(ADMIN_PREVIEW_EVENT));
}
