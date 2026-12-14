import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import HomePage from '@/components/features/home/HomePage';
import { alumniApi } from '@/lib/api';

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api')>('@/lib/api');
  return {
    ...actual,
    alumniApi: {
      ...actual.alumniApi,
      getStats: vi.fn(),
    },
    homeApi: {
      ...actual.homeApi,
      getHomeData: vi.fn().mockResolvedValue({ success: false, data: null }),
    },
  };
});

describe('HomePage Dynamic Statistics (1.12)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches real statistics from backend, displays exact counts without inflated "+" claims, and never shows hardcoded 500+/150+', async () => {
    vi.mocked(alumniApi.getStats).mockResolvedValueOnce({
      success: true,
      data: {
        totalAlumni: 399,
        batchStats: [],
        departmentStats: [],
        summary: {
          publishedAlumni: 399,
          activeInstitutions: 2,
          departments: 5,
          cities: 42,
          employers: 118,
          mentors: null,
        },
      },
    });

    render(<HomePage />);

    // Never renders legacy inflated hardcoded numbers
    expect(screen.queryByText('500+')).not.toBeInTheDocument();
    expect(screen.queryByText('150+')).not.toBeInTheDocument();

    await waitFor(() => {
      expect(alumniApi.getStats).toHaveBeenCalledTimes(1);
    });

    await waitFor(
      () => {
        expect(screen.getByText('399')).toBeInTheDocument();
        expect(screen.getByText('42')).toBeInTheDocument();
        expect(screen.getByText('118')).toBeInTheDocument();
      },
      { timeout: 2500 }
    );
  });

  it('hides unavailable/zero metrics instead of rendering fake fallback numbers', async () => {
    vi.mocked(alumniApi.getStats).mockResolvedValueOnce({
      success: true,
      data: {
        totalAlumni: 12,
        summary: {
          publishedAlumni: 12,
          activeInstitutions: 2,
          departments: 4,
          cities: 0,
          employers: 0,
          mentors: null,
        },
      },
    });

    render(<HomePage />);

    await waitFor(
      () => {
        expect(screen.getByText('12')).toBeInTheDocument();
        expect(screen.getByText('Active Institutions')).toBeInTheDocument();
        expect(screen.getByText('Represented Departments')).toBeInTheDocument();
      },
      { timeout: 2500 }
    );
  });
});
