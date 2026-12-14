"use client";

import { useCallback, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export interface DirectoryParamState {
  q: string;
  institution: string;
  department: string;
  batch: string;
  employmentSector: string;
  city: string;
  company: string;
  availableForMentorship: boolean;
  availableForReferrals: boolean;
  sortBy: string;
  page: number;
}

export function parseDirectoryParams(
  searchParams: Pick<URLSearchParams, 'get'>
): DirectoryParamState {
  const q = (searchParams.get('q') || '').trim();
  const institution = (
    searchParams.get('institution') ||
    searchParams.get('institutionId') ||
    ''
  ).trim();
  const department = (
    searchParams.get('department') ||
    searchParams.get('departmentId') ||
    ''
  ).trim();
  const batch = (
    searchParams.get('batch') ||
    searchParams.get('graduationYear') ||
    ''
  ).trim();
  const employmentSector = (searchParams.get('employmentSector') || '').trim();
  const city = (searchParams.get('city') || searchParams.get('location') || '').trim();
  const company = (searchParams.get('company') || '').trim();
  const availableForMentorship = searchParams.get('availableForMentorship') === 'true';
  const availableForReferrals = searchParams.get('availableForReferrals') === 'true';
  const sortBy = (searchParams.get('sortBy') || '').trim();
  const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  return {
    q,
    institution,
    department,
    batch,
    employmentSector,
    city,
    company,
    availableForMentorship,
    availableForReferrals,
    sortBy,
    page,
  };
}

export function buildDirectoryQueryString(params: DirectoryParamState): string {
  const sp = new URLSearchParams();
  if (params.q.trim()) sp.set('q', params.q.trim());
  if (params.institution.trim()) sp.set('institution', params.institution.trim());
  if (params.department.trim()) sp.set('department', params.department.trim());
  if (params.batch.trim()) sp.set('batch', params.batch.trim());
  if (params.employmentSector.trim()) sp.set('employmentSector', params.employmentSector.trim());
  if (params.city.trim()) sp.set('city', params.city.trim());
  if (params.company.trim()) sp.set('company', params.company.trim());
  if (params.availableForMentorship) sp.set('availableForMentorship', 'true');
  if (params.availableForReferrals) sp.set('availableForReferrals', 'true');
  if (params.sortBy.trim()) sp.set('sortBy', params.sortBy.trim());
  if (params.page > 1) sp.set('page', String(params.page));
  return sp.toString();
}

export function useDirectoryParams() {
  const router = useRouter();
  const pathname = usePathname() || '/search';
  const searchParams = useSearchParams();

  const params = useMemo(() => parseDirectoryParams(searchParams), [searchParams]);

  const updateParams = useCallback(
    (
      updates: Partial<DirectoryParamState>,
      options: { historyMode?: 'replace' | 'push'; resetPage?: boolean } = {}
    ) => {
      const resetPage = options.resetPage ?? true;
      const next: DirectoryParamState = {
        ...params,
        ...updates,
        page: updates.page !== undefined ? updates.page : resetPage ? 1 : params.page,
      };
      const qs = buildDirectoryQueryString(next);
      const url = qs ? `${pathname}?${qs}` : pathname;

      if (options.historyMode === 'push') {
        router.push(url, { scroll: false });
      } else {
        router.replace(url, { scroll: false });
      }
    },
    [params, pathname, router]
  );

  const clearAll = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  return {
    params,
    updateParams,
    clearAll,
  };
}
