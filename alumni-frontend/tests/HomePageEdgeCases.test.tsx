import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, within, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HomePage from '@/components/features/home/HomePage';
import Footer from '@/components/common/Footer';
import Navbar from '@/components/common/Navbar';
import {
  extractUniqueEmployers,
  mapFeaturedAlumni,
  resolveCampusSlug,
  safeHttpUrl,
} from '@/components/features/home/homeHelpers';
import { alumniApi, homeApi, settingsApi } from '@/lib/api';
import type { Alumni, Institution } from '@/types';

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
    settingsApi: {
      ...actual.settingsApi,
      getPublic: vi.fn(),
    },
  };
});

const MOCK_INSTITUTIONS: Institution[] = [
  {
    _id: 'inst-sbp',
    slug: 'sbp-azamgarh',
    name: 'Savitri Bai Phule Government Polytechnic, Azamgarh',
    shortName: 'SBP GP Azamgarh',
    establishedYear: 1963,
  },
  {
    _id: 'inst-bhilihili',
    slug: 'gp-bhilihili',
    name: 'Government Polytechnic Bhilihili, Azamgarh',
    shortName: 'GP Bhilihili',
    establishedYear: 2010,
  },
];

function makeAlumni(overrides: Partial<Alumni> & Record<string, unknown> = {}): Alumni {
  return {
    _id: 'id-default',
    publicId: 'pub-default',
    name: 'Alumni User',
    batch: '2022',
    department: 'Civil Engineering',
    role: '',
    company: '',
    location: '',
    linkedin: '',
    bio: '',
    photo: '',
    status: 'approved',
    ...overrides,
  } as Alumni;
}

describe('HomePage Edge Cases & Boundary Regression Tests', () => {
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
        institutions: MOCK_INSTITUTIONS,
        counts: { publishedAlumni: 0, mentorsAvailable: 0 },
      },
    });
    vi.mocked(settingsApi.getPublic).mockResolvedValue({
      success: true,
      data: { socialLinks: {} },
    });
  });

  afterEach(() => {
    document.body.style.overflow = '';
  });

  describe('homeHelpers boundary behavior', () => {
    it('rejects malformed/unsafe URLs in safeHttpUrl and preserves valid http/https URLs', () => {
      expect(safeHttpUrl('javascript:alert(1)')).toBe('');
      expect(safeHttpUrl('JAVASCRIPT:alert(document.cookie)')).toBe('');
      expect(safeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe('');
      expect(safeHttpUrl('//evil.example/phish')).toBe('');
      expect(safeHttpUrl('https://')).toBe('');
      expect(safeHttpUrl('https://linkedin.com/in/foo bar')).toBe('');
      expect(safeHttpUrl('  https://www.linkedin.com/in/test-user  ')).toBe(
        'https://www.linkedin.com/in/test-user'
      );
      expect(safeHttpUrl('http://example.com/profile')).toBe(
        'http://example.com/profile'
      );
    });

    it('handles nullish institutionId, missing photoUrl, and trivial 1-char bios in mapFeaturedAlumni', () => {
      const mapped = mapFeaturedAlumni(
        makeAlumni({
          _id: 'raw-1',
          publicId: 'pub-1',
          name: 'Test Alumni',
          batch: '2022',
          department: 'Civil Engineering',
          institutionId: null,
          role: 'Engineer',
          company: 'DeHaat',
          location: 'Gurugram',
          bio: 's',
          linkedInUrl: 'javascript:alert(1)',
          photoUrl: undefined,
        }),
        MOCK_INSTITUTIONS
      );

      expect(mapped.campusSlug).toBeNull();
      expect(mapped.campusName).toBe('');
      expect(mapped.bio).toBe('');
      expect(mapped.linkedin).toBe('');
      expect(mapped.photoUrl).toBe('');
      expect(mapped.profileUrl).toBe('/alumni/pub-1');
    });

    it('resolves campus slugs from string IDs and legacy institutionName', () => {
      expect(
        resolveCampusSlug(
          makeAlumni({
            _id: '1',
            name: 'A',
            batch: '2022',
            department: 'Civil',
            institutionId: 'inst-bhilihili',
          }),
          MOCK_INSTITUTIONS
        )
      ).toBe('gp-bhilihili');

      expect(
        resolveCampusSlug(
          makeAlumni({
            _id: '2',
            name: 'B',
            batch: '2021',
            department: 'Civil',
            institutionId: '',
            institutionName: 'Savitri Bai Phule Government Polytechnic',
          }),
          MOCK_INSTITUTIONS
        )
      ).toBe('sbp-azamgarh');
    });

    it('filters noisy marriage hall entries, deduplicates company variants, and preserves featured/canonical PSUs over A-B alphabetical truncation', () => {
      // Exact sample modeled from live GET /api/alumni?limit=12 filters.companies + featuredAlumni
      const liveFilterCompanies = [
        'Adani Group',
        'Aditya Birla Hindalco Industries Limited',
        'Apco Infratech Pvt Ltd',
        'Archaeological Survey Of India',
        'Aumovio',
        'Aumovio Pvt Ltd Gurgaon Haryana',
        'Baba marriage hall',
        'Babu Banarasi Das Group',
        'Bahl builders pvt Ltd',
        'Basic education department',
        'Basic Shiksha Parishad',
        'BBN Infrastructure Pvt Ltd',
        'Bihar LRC',
        'BRO',
        'buddhi matrix private limited',
        'C S Infraconstrution Ltd',
        'Central Coalfields Limited (Subsidiary of Coal India Limited)',
        'DeHaat',
        'Indian Railways',
        'L&T',
        'Larsen & Toubro',
        'Larsen & tourbo',
        'TCS',
        'UP PWD',
        'UPPCL',
        'UPPWD',
        'Uttar Pradesh Public Works Department UPPWD',
      ];

      const featured: Alumni[] = [
        makeAlumni({
          _id: 'f1',
          publicId: 'mvl1q71xtp',
          name: 'Shashi Kaushal Singh',
          batch: '2022',
          department: 'Civil Engineering',
          institutionId: 'inst-bhilihili',
          company: 'DeHaat',
        }),
        makeAlumni({
          _id: 'f2',
          publicId: 'dmnevpu1e5',
          name: 'Ashok Prajapati',
          batch: '2014',
          department: 'Civil Engineering',
          institutionId: 'inst-sbp',
          company: 'Uttar Pradesh Public Works Department UPPWD',
        }),
      ];

      const result = extractUniqueEmployers(liveFilterCompanies, [], featured);

      // Must filter out "Baba marriage hall"
      expect(result.some((c) => /marriage\s*hall/i.test(c))).toBe(false);
      // Must deduplicate "Aumovio" vs "Aumovio Pvt Ltd Gurgaon Haryana"
      expect(result.filter((c) => /^aumovio/i.test(c)).length).toBeLessThanOrEqual(1);
      // Must deduplicate "Larsen & tourbo" with "L&T"
      expect(result.some((c) => /tourbo/i.test(c))).toBe(false);
      // Must not crowd out featured/canonical employers (DeHaat, UPPWD) behind A-B alphabetical entries
      expect(result).toContain('DeHaat');
      expect(result).toContain('UPPWD');
    });
  });

  describe('ImpactStatsSection & HeroSearchZone edge cases', () => {
    it('renders Active Institutions without "+" suffix when cities === 0 and Represented Departments without "+" when employers === 0', async () => {
      vi.mocked(alumniApi.getStats).mockResolvedValueOnce({
        success: true,
        data: {
          totalAlumni: 40,
          summary: {
            publishedAlumni: 40,
            activeInstitutions: 2,
            departments: 5,
            cities: 0,
            employers: 0,
            mentors: null,
          },
        },
      });

      render(<HomePage />);

      await waitFor(
        () => {
          expect(screen.getByText('40')).toBeInTheDocument();
          expect(screen.getByText('2')).toBeInTheDocument();
          expect(screen.getByText('5')).toBeInTheDocument();
        },
        { timeout: 2500 }
      );

      expect(screen.getByText('Active Institutions')).toBeInTheDocument();
      expect(screen.getByText('Represented Departments')).toBeInTheDocument();
      expect(screen.queryByText('Cities Represented')).not.toBeInTheDocument();
      expect(screen.queryByText('Companies & PSUs')).not.toBeInTheDocument();

      // Active Institutions card ("2") must NOT have a "+" sibling
      const activeInstCard = screen
        .getByText('Active Institutions')
        .closest('div')!
        .parentElement!;
      expect(within(activeInstCard).queryByText('+')).not.toBeInTheDocument();

      // Represented Departments card ("5") must NOT have a "+" sibling
      const deptCard = screen
        .getByText('Represented Departments')
        .closest('div')!
        .parentElement!;
      expect(within(deptCard).queryByText('+')).not.toBeInTheDocument();
    });

    it('treats whitespace-only quick-search submissions as empty and encodes special characters', async () => {
      const user = userEvent.setup();
      vi.mocked(alumniApi.getStats).mockResolvedValueOnce({
        success: true,
        data: {
          totalAlumni: 100,
          summary: {
            publishedAlumni: 100,
            activeInstitutions: 2,
            departments: 5,
            cities: 10,
            employers: 20,
            mentors: null,
          },
        },
      });

      render(<HomePage />);

      const searchInput = screen.getByRole('searchbox', {
        name: /Search alumni directory/i,
      });

      await user.type(searchInput, '     ');
      await user.click(screen.getByRole('button', { name: /^Search$/i }));
      expect(mockPush).toHaveBeenLastCalledWith('/search');

      await user.clear(searchInput);
      await user.type(searchInput, 'L&T / R&D');
      await user.click(screen.getByRole('button', { name: /^Search$/i }));
      expect(mockPush).toHaveBeenLastCalledWith(
        '/search?q=L%26T%20%2F%20R%26D'
      );
    });
  });

  describe('FeaturedAlumniSection & AlumniQuickPeekDrawer edge cases', () => {
    it('strips unsafe javascript: linkedInUrl, hides trivial 1-char bio, falls back to initials, and resets Share Copied! across close/switch', async () => {
      const user = userEvent.setup();

      const clipboardWriteMock = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: clipboardWriteMock },
      });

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

      const edgeAlumni: Alumni[] = [
        makeAlumni({
          _id: 'e1',
          publicId: 'edge-one',
          name: 'Shashi Kaushal Singh',
          batch: '2022',
          department: 'Civil Engineering',
          institutionId: {
            _id: 'inst-bhilihili',
            slug: 'gp-bhilihili',
            name: 'Government Polytechnic Bhilihili, Azamgarh',
            shortName: 'GP Bhilihili',
            establishedYear: 2010,
          },
          role: 'Software Developer Engineer',
          company: 'DeHaat',
          location: 'Gurugram, India',
          bio: 's',
          linkedInUrl: 'javascript:alert(1)',
          photoUrl: '',
        }),
        makeAlumni({
          _id: 'e2',
          publicId: 'edge-two',
          name: 'Aastha Maurya',
          batch: '2022',
          department: 'Electronics Engineering',
          institutionId: null,
          role: 'Associate Java Developer',
          company: 'Rishikirti Technologies Pvt Ltd',
          location: 'Noida',
          bio: 'Building enterprise backend microservices.',
          linkedInUrl: 'https://www.linkedin.com/in/aastha-maurya',
          photoUrl: 'https://invalid.example/missing.jpg',
        }),
      ];

      vi.mocked(homeApi.getHomeData).mockResolvedValueOnce({
        success: true,
        data: {
          featuredAlumni: edgeAlumni,
          institutions: MOCK_INSTITUTIONS,
          counts: { publishedAlumni: 400, mentorsAvailable: 0 },
        },
      });

      render(<HomePage />);

      expect(
        await screen.findByText('Shashi Kaushal Singh')
      ).toBeInTheDocument();

      // Rapid campus filter switching
      await user.click(screen.getByRole('button', { name: 'GP Bhilihili' }));
      expect(screen.getByText('Shashi Kaushal Singh')).toBeInTheDocument();
      expect(screen.queryByText('Aastha Maurya')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'SBP GP' }));
      expect(
        screen.getByText(/No featured alumni profiles match this campus filter/i)
      ).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: /Browse Campus Alumni/i })
      ).toHaveAttribute('href', '/search?institution=sbp-azamgarh');

      await user.click(screen.getByRole('button', { name: 'All' }));
      expect(screen.getByText('Aastha Maurya')).toBeInTheDocument();

      // Open drawer for Shashi (1-char bio "s", javascript: LinkedIn)
      await user.click(
        screen.getByRole('button', { name: /Shashi Kaushal Singh/i })
      );
      const dialog1 = await screen.findByRole('dialog');
      expect(within(dialog1).queryByText('About')).not.toBeInTheDocument();
      expect(
        within(dialog1).queryByRole('link', { name: /LinkedIn/i })
      ).not.toBeInTheDocument();
      // Initials fallback "SS"
      expect(within(dialog1).getByText('SS')).toBeInTheDocument();

      // Click Share Profile -> Copied!
      await user.click(
        within(dialog1).getByRole('button', { name: /Share Profile/i })
      );
      expect(await within(dialog1).findByText('Copied!')).toBeInTheDocument();
      expect(clipboardWriteMock).toHaveBeenCalledWith(
        expect.stringMatching(/\/alumni\/edge-one$/)
      );

      // Close via Escape key and re-open same alumnus -> Copied! must reset
      fireEvent.keyDown(window, { key: 'Escape' });
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });

      await user.click(
        screen.getByRole('button', { name: /Shashi Kaushal Singh/i })
      );
      const dialog1Reopened = await screen.findByRole('dialog');
      expect(
        within(dialog1Reopened).getByRole('button', { name: /Share Profile/i })
      ).toBeInTheDocument();
      expect(
        within(dialog1Reopened).queryByText('Copied!')
      ).not.toBeInTheDocument();

      // Close via X button, open Aastha -> valid LinkedIn link & About section shown
      await user.click(
        within(dialog1Reopened).getByRole('button', {
          name: /Close quick peek/i,
        })
      );
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /Aastha Maurya/i }));
      const dialog2 = await screen.findByRole('dialog');
      expect(within(dialog2).getByText('About')).toBeInTheDocument();
      expect(
        within(dialog2).getByText('Building enterprise backend microservices.')
      ).toBeInTheDocument();
      const linkedinLink = within(dialog2).getByRole('link', {
        name: /LinkedIn/i,
      });
      expect(linkedinLink).toHaveAttribute(
        'href',
        'https://www.linkedin.com/in/aastha-maurya'
      );
      expect(linkedinLink).toHaveAttribute('rel', 'noopener noreferrer');

      // Broken photo in drawer falls back to initials "AM"
      const drawerImg = within(dialog2).getByRole('img', {
        name: 'Aastha Maurya',
      });
      fireEvent.error(drawerImg);
      expect(within(dialog2).getByText('AM')).toBeInTheDocument();
    });
  });

  describe('Navbar & Footer contracts', () => {
    it('Navbar condenses on scrollY > 40 and Footer preserves safe social links, creator credit, and Back to top', async () => {
      const user = userEvent.setup();
      const scrollToSpy = vi
        .spyOn(window, 'scrollTo')
        .mockImplementation(() => {});

      vi.mocked(settingsApi.getPublic).mockResolvedValueOnce({
        success: true,
        data: {
          socialLinks: {
            facebook: 'javascript:alert(1)',
            instagram: 'http://insecure.example/ig',
            youtube: '',
          },
        },
      });

      const { unmount } = render(<Navbar />);
      const header = document.querySelector('header')!;
      expect(header.className).toContain('bg-white/60');

      act(() => {
        Object.defineProperty(window, 'scrollY', {
          configurable: true,
          value: 45,
        });
        window.dispatchEvent(new Event('scroll'));
      });

      await waitFor(() => {
        expect(header.className).toContain('bg-transparent');
      });
      unmount();

      render(<Footer />);
      const creatorLink = screen.getByRole('link', {
        name: 'Shashi Kaushal Singh',
      });
      expect(creatorLink).toHaveAttribute('href', '/alumni/mvl1q71xtp');

      // Unsafe/empty API social URLs must fall back to safe default HTTPS URLs
      const fbLink = await screen.findByRole('link', { name: 'Facebook' });
      expect(fbLink).toHaveAttribute(
        'href',
        expect.stringMatching(/^https:\/\/www\.facebook\.com\//)
      );
      const igLink = screen.getByRole('link', { name: 'Instagram' });
      expect(igLink).toHaveAttribute(
        'href',
        expect.stringMatching(/^https:\/\/www\.instagram\.com\//)
      );
      const ytLink = screen.getByRole('link', { name: 'YouTube' });
      expect(ytLink).toHaveAttribute(
        'href',
        expect.stringMatching(/^https:\/\/youtube\.com\//)
      );

      await user.click(screen.getByRole('button', { name: /Back to top/i }));
      expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
      scrollToSpy.mockRestore();
    });
  });
});
