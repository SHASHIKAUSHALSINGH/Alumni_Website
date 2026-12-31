import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HomePage from '@/components/features/home/HomePage';
import { alumniApi, homeApi } from '@/lib/api';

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
      getHomeData: vi.fn(),
    },
  };
});

describe('HomePage Dynamic Statistics, Featured State & Neutral Branding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(homeApi.getHomeData).mockResolvedValue({
      success: true,
      data: {
        featuredAlumni: [],
        institutions: [],
        counts: { publishedAlumni: 0, mentorsAvailable: 0 },
      },
    });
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
          employers: 167,
          mentors: null,
        },
      },
    });

    render(<HomePage />);

    // Neutral institutional copy (never "Official Global Alumni Network")
    expect(
      screen.getAllByText(/Savitri Bai Phule Government Polytechnic, Azamgarh/i)
        .length
    ).toBeGreaterThan(0);
    expect(
      screen.queryByText(/Official Global Alumni Network/i)
    ).not.toBeInTheDocument();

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
        expect(screen.getByText('167')).toBeInTheDocument();
      },
      { timeout: 2500 }
    );
  });

  it('shows empty featured state without hardcoded fallback profiles when featuredAlumni is empty', async () => {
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
        expect(
          screen.getByText(/No featured alumni profiles are currently highlighted/i)
        ).toBeInTheDocument();
      },
      { timeout: 2500 }
    );

    // Must never fall back to hardcoded alumni names
    expect(screen.queryByText('Shubham Chaurasiya')).not.toBeInTheDocument();
    expect(screen.queryByText('Vikas Kumar Mishra')).not.toBeInTheDocument();
  });

  it('distinguishes API failures with Retry button instead of silent empty or fake zero states', async () => {
    const user = userEvent.setup();
    vi.mocked(alumniApi.getStats)
      .mockRejectedValueOnce(new Error('Stats service unavailable'))
      .mockResolvedValueOnce({
        success: true,
        data: {
          totalAlumni: 10,
          summary: {
            publishedAlumni: 10,
            activeInstitutions: 2,
            departments: 3,
            cities: 5,
            employers: 4,
            mentors: 0,
          },
        },
      });
    vi.mocked(homeApi.getHomeData).mockRejectedValueOnce(
      new Error('Home service unavailable')
    );

    render(<HomePage />);

    expect(
      await screen.findByText('Stats service unavailable')
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Home service unavailable')
    ).toBeInTheDocument();

    const retryButtons = screen.getAllByRole('button', { name: 'Retry' });
    await user.click(retryButtons[0]);

    await waitFor(
      () => {
        expect(screen.getByText('10')).toBeInTheDocument();
      },
      { timeout: 2500 }
    );
  });
});
