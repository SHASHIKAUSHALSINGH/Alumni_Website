import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HomePage from '@/components/features/home/HomePage';
import { alumniApi, homeApi } from '@/lib/api';
import type { Alumni } from '@/types';

const mockPush = vi.fn();
const mockReplace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(''),
}));

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api')>('@/lib/api');
  return {
    ...actual,
    alumniApi: {
      ...actual.alumniApi,
      getStats: vi.fn(),
      getAlumni: vi.fn(),
    },
    homeApi: {
      ...actual.homeApi,
      getHomeData: vi.fn(),
    },
  };
});

const MOCK_FEATURED_ALUMNI: Alumni[] = [
  {
    _id: 'f1',
    publicId: 'sbp-one-111',
    name: 'Aarav Verma',
    batch: '2021',
    department: 'Civil Engineering',
    institutionId: {
      _id: 'inst1',
      name: 'Savitri Bai Phule Government Polytechnic, Azamgarh',
      shortName: 'SBP GP Azamgarh',
      slug: 'sbp-azamgarh',
      establishedYear: 1963,
    },
    role: 'Junior Engineer',
    company: 'UPPWD',
    location: 'Lucknow, India',
    bio: 'Working on state highway and bridge infrastructure.',
    linkedin: 'https://www.linkedin.com/in/aarav-verma',
    photo: '',
    status: 'approved',
  },
  {
    _id: 'f2',
    publicId: 'sbp-two-222',
    name: 'Priya Tiwari',
    batch: '2022',
    department: 'Electrical Engineering',
    institutionId: {
      _id: 'inst1',
      name: 'Savitri Bai Phule Government Polytechnic, Azamgarh',
      shortName: 'SBP GP Azamgarh',
      slug: 'sbp-azamgarh',
      establishedYear: 1963,
    },
    role: 'Assistant Engineer',
    company: 'UPPCL',
    location: 'Varanasi, India',
    bio: '',
    linkedin: '',
    photo: '',
    status: 'approved',
  },
  {
    _id: 'f3',
    publicId: 'bhilihili-one-333',
    name: 'Rohan Yadav',
    batch: '2020',
    department: 'Mechanical Engineering',
    institutionId: {
      _id: 'inst2',
      name: 'Government Polytechnic Bhilihili, Azamgarh',
      shortName: 'GP Bhilihili',
      slug: 'gp-bhilihili',
      establishedYear: 2010,
    },
    role: 'Production Engineer',
    company: 'L&T',
    location: 'Pune, India',
    bio: 'Specializing in precision manufacturing systems.',
    linkedin: 'https://www.linkedin.com/in/rohan-yadav',
    photo: '',
    status: 'approved',
  },
];

describe('HomePage Dynamic Statistics, Featured State & Neutral Branding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(alumniApi.getAlumni).mockResolvedValue({
      success: true,
      data: [],
      pagination: { total: 0, page: 1, pages: 0, limit: 12 },
      filters: {
        institutions: [],
        departments: [],
        graduationYears: [],
        companies: [],
      },
    });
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

  it('routes quick-search submissions to /search?q=... and exposes branch quick-jump links', async () => {
    const user = userEvent.setup();
    vi.mocked(alumniApi.getStats).mockResolvedValueOnce({
      success: true,
      data: {
        totalAlumni: 400,
        summary: {
          publishedAlumni: 400,
          activeInstitutions: 2,
          departments: 5,
          cities: 42,
          employers: 168,
          mentors: null,
        },
      },
    });

    render(<HomePage />);

    const searchInput = screen.getByRole('searchbox', {
      name: /Search alumni directory/i,
    });
    await user.type(searchInput, '  2022 DeHaat  ');
    await user.click(screen.getByRole('button', { name: /^Search$/i }));

    expect(mockPush).toHaveBeenCalledWith('/search?q=2022%20DeHaat');

    // Blank submission routes to /search
    await user.clear(searchInput);
    await user.click(screen.getByRole('button', { name: /^Search$/i }));
    expect(mockPush).toHaveBeenLastCalledWith('/search');

    // Quick-jump branch pills link to /search?department=...
    const branchTargets = [
      { label: 'Civil', href: '/search?department=civil' },
      { label: 'Electrical', href: '/search?department=electrical' },
      { label: 'Electronics', href: '/search?department=electronics' },
      { label: 'Mechanical', href: '/search?department=mechanical' },
    ];
    for (const { label, href } of branchTargets) {
      expect(screen.getByRole('link', { name: label })).toHaveAttribute(
        'href',
        href
      );
    }
  });

  it('renders Employer Marquee with WHERE OUR ALUMNI WORK and live/fallback pills', async () => {
    vi.mocked(alumniApi.getStats).mockResolvedValueOnce({
      success: true,
      data: {
        totalAlumni: 400,
        summary: {
          publishedAlumni: 400,
          activeInstitutions: 2,
          departments: 5,
          cities: 42,
          employers: 168,
          mentors: null,
        },
      },
    });

    // Fallback pills when live list has <4 companies
    const { unmount } = render(<HomePage />);
    expect(screen.getByText('WHERE OUR ALUMNI WORK')).toBeInTheDocument();
    expect(screen.getAllByText('UPPWD').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Indian Railways').length).toBeGreaterThan(0);
    expect(screen.getAllByText('DeHaat').length).toBeGreaterThan(0);
    unmount();

    // Live normalized companies from alumniApi.getAlumni
    vi.mocked(alumniApi.getStats).mockResolvedValueOnce({
      success: true,
      data: {
        totalAlumni: 400,
        summary: {
          publishedAlumni: 400,
          activeInstitutions: 2,
          departments: 5,
          cities: 42,
          employers: 168,
          mentors: null,
        },
      },
    });
    vi.mocked(alumniApi.getAlumni).mockResolvedValueOnce({
      success: true,
      data: [],
      pagination: { total: 0, page: 1, pages: 0, limit: 12 },
      filters: {
        institutions: [],
        departments: [],
        graduationYears: [],
        companies: [
          'Uttar Pradesh Public Works Department UPPWD',
          'Larsen & Toubro Limited',
          'DeHaat',
          'Tata Consultancy Services',
          'Student',
        ],
      },
    });

    render(<HomePage />);

    await waitFor(() => {
      expect(screen.getAllByText('L&T').length).toBeGreaterThan(0);
      expect(screen.getAllByText('TCS').length).toBeGreaterThan(0);
      expect(screen.getAllByText('UPPWD').length).toBeGreaterThan(0);
    });
    expect(screen.queryByText('Student')).not.toBeInTheDocument();
  });

  it('filters Featured Alumni by campus and opens Quick-Peek Drawer with Share Profile feedback and no Request Mentorship button', async () => {
    const user = userEvent.setup();
    vi.mocked(alumniApi.getStats).mockResolvedValueOnce({
      success: true,
      data: {
        totalAlumni: 400,
        summary: {
          publishedAlumni: 400,
          activeInstitutions: 2,
          departments: 5,
          cities: 42,
          employers: 168,
          mentors: null,
        },
      },
    });
    vi.mocked(homeApi.getHomeData).mockResolvedValueOnce({
      success: true,
      data: {
        featuredAlumni: MOCK_FEATURED_ALUMNI,
        institutions: [],
        counts: { publishedAlumni: 400, mentorsAvailable: 0 },
      },
    });

    render(<HomePage />);

    expect(await screen.findByText('Aarav Verma')).toBeInTheDocument();
    expect(screen.getByText('Priya Tiwari')).toBeInTheDocument();
    expect(screen.getByText('Rohan Yadav')).toBeInTheDocument();

    // Filter to GP Bhilihili
    await user.click(screen.getByRole('button', { name: 'GP Bhilihili' }));
    expect(screen.getByText('Rohan Yadav')).toBeInTheDocument();
    expect(screen.queryByText('Aarav Verma')).not.toBeInTheDocument();
    expect(screen.queryByText('Priya Tiwari')).not.toBeInTheDocument();

    // Filter to SBP GP
    await user.click(screen.getByRole('button', { name: 'SBP GP' }));
    expect(screen.getByText('Aarav Verma')).toBeInTheDocument();
    expect(screen.getByText('Priya Tiwari')).toBeInTheDocument();
    expect(screen.queryByText('Rohan Yadav')).not.toBeInTheDocument();

    // Reset to All and open Quick-Peek Drawer for Aarav Verma
    await user.click(screen.getByRole('button', { name: 'All' }));
    await user.click(screen.getByRole('button', { name: /Aarav Verma/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Aarav Verma')).toBeInTheDocument();
    expect(within(dialog).getByText('Batch of 2021')).toBeInTheDocument();
    expect(within(dialog).getByText('Lucknow, India')).toBeInTheDocument();
    expect(
      within(dialog).getByRole('link', { name: /View Full Profile/i })
    ).toHaveAttribute('href', '/alumni/sbp-one-111');
    expect(
      within(dialog).queryByRole('button', { name: /Request Mentorship/i })
    ).not.toBeInTheDocument();
    expect(
      within(dialog).queryByText(/Request Mentorship/i)
    ).not.toBeInTheDocument();

    // Share Profile copies URL and displays Copied! feedback
    await user.click(
      within(dialog).getByRole('button', { name: /Share Profile/i })
    );
    expect(await within(dialog).findByText('Copied!')).toBeInTheDocument();

    // Close drawer
    await user.click(
      within(dialog).getByRole('button', { name: /Close quick peek/i })
    );
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('renders Polytechnic Campuses and Community Bridge Strip without legacy 8th section or mentorship banner', async () => {
    vi.mocked(alumniApi.getStats).mockResolvedValueOnce({
      success: true,
      data: {
        totalAlumni: 400,
        summary: {
          publishedAlumni: 400,
          activeInstitutions: 2,
          departments: 5,
          cities: 42,
          employers: 168,
          mentors: null,
        },
      },
    });

    render(<HomePage />);

    // Wait for async HomePage data/stats effects to settle cleanly
    await waitFor(
      () => {
        expect(screen.getByText('400')).toBeInTheDocument();
      },
      { timeout: 2500 }
    );

    // Both campus cards link to valid institution routes with complete descriptions
    const sbpLink = screen.getByRole('link', {
      name: /Savitri Bai Phule Government Polytechnic, Azamgarh/i,
    });
    expect(sbpLink).toHaveAttribute('href', '/institution/sbp-azamgarh');

    const bhilihiliLink = screen.getByRole('link', {
      name: /Government Polytechnic Bhilihili, Azamgarh/i,
    });
    expect(bhilihiliLink).toHaveAttribute('href', '/institution/gp-bhilihili');

    // Community Bridge Strip 3 pillars
    expect(screen.getByText('Reconnect with Batches')).toBeInTheDocument();
    expect(screen.getByText('Share Opportunities')).toBeInTheDocument();
    expect(screen.getByText('Campus Reunions & Meets')).toBeInTheDocument();

    // Legacy 8th section and Alumni Mentorship Network banner must not exist
    expect(
      screen.queryByText(/Alumni Mentorship Network/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Published alumni profiles highlighted by the administration/i)
    ).not.toBeInTheDocument();
  });
});
