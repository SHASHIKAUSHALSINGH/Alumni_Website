import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InstitutionPage from '@/components/features/institution/InstitutionPage';
import DepartmentDetailPage from '@/components/features/institution/DepartmentDetailPage';
import {
  isValidInstitutionSlug,
  isValidInstitutionDepartment,
} from '@/components/features/institution/institutionRouting';
import { institutionApi } from '@/lib/api';

const mockReplace = vi.fn();
const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
  }),
  usePathname: () => '/institution/sbp-azamgarh',
}));

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api')>('@/lib/api');
  return {
    ...actual,
    institutionApi: {
      ...actual.institutionApi,
      getBySlug: vi.fn(),
      getDepartmentDetail: vi.fn(),
    },
  };
});

const MOCK_SBP = {
  _id: 'inst-sbp',
  name: 'Savitri Bai Phule Government Polytechnic, Azamgarh',
  shortName: 'SBP GP Azamgarh',
  slug: 'sbp-azamgarh',
  institutionCode: '4411',
  institutionType: 'Government institute',
  establishedYear: 1963,
  affiliation: 'BTEUP, Lucknow',
  approvalDetails: 'AICTE, New Delhi',
  address: 'Government Polytechnic Campus, Harra Ki Chungi, Azamgarh, Uttar Pradesh, 276001',
  locationLabel: 'Harra Ki Chungi, Azamgarh',
  contactPhone: '05462-297674',
  contactEmail: 'sbpgpazamgarh@gmail.com',
  website: 'https://www.sbpgpazamgarh.in/',
  reportedFacultyStaffCount: 40,
  coreDepartmentCount: 4,
  publishedSeatIntake: { total: 328, regular: 300, lateral: 28 },
  principalDetails: {
    name: 'Mr. Sunil Kumar Sonkar (S. K. Sonkar)',
    title: 'Principal',
    qualification: 'M.Tech.',
    email: 'sbpgpazamgarh@gmail.com',
    phone: '05462-297674',
  },
  facilities: [
    { name: 'Library', category: 'Academic', description: 'General institutional library.' },
  ],
  campusGallery: [],
  campusImages: [],
  milestones: [{ year: '1963', title: 'Establishment', description: 'Established in 1963.' }],
  verification: {
    verifiedAt: '2026-12-30',
    verificationStatus: 'VERIFIED' as const,
    sourceUrls: ['https://www.sbpgpazamgarh.in/about'],
    notes: ['Regular and lateral codes are from the college seat matrix.'],
  },
  metrics: { publishedAlumniCount: 0, unassignedLegacyAlumniCount: 399 },
  departments: [
    {
      _id: 'sbp-civil',
      institutionId: 'inst-sbp',
      name: 'Civil Engineering',
      slug: 'civil',
      regularProgramCode: '322',
      lateralProgramCode: '375',
      programCodeSourceLabel: 'College Seat Matrix',
      regularIntake: 75,
      lateralIntake: 7,
      totalIntake: 82,
      admissionStatus: 'ACTIVE' as const,
      hodConfirmationStatus: 'NOT_CONFIRMED' as const,
      faculty: [
        { name: 'Nirbhay Pratap Vishwakarma', designation: 'Lecturer', isHod: false },
        { name: 'Randheer Chauhan', designation: 'Lecturer', isHod: false },
      ],
      publishedAlumniCount: 0,
    },
    {
      _id: 'sbp-drone',
      institutionId: 'inst-sbp',
      name: 'PG Diploma in Drone Technology',
      slug: 'drone-technology',
      admissionStatus: 'UNCONFIRMED' as const,
      admissionStatusNote:
        'Listed on URISE as a one-year PG Diploma, but its current intake is not confirmed by the college seat matrix.',
      intake: null,
      totalIntake: null,
      faculty: [],
      publishedAlumniCount: 0,
    },
  ],
};

const MOCK_BHILIHILI = {
  _id: 'inst-bhilihili',
  name: 'Government Polytechnic Bhilihili, Azamgarh',
  shortName: 'GP Bhilihili',
  slug: 'gp-bhilihili',
  institutionCode: '4448',
  institutionType: 'Government institute',
  establishedYear: 2010,
  affiliation: 'BTEUP, Lucknow',
  approvalDetails: 'AICTE, New Delhi',
  address: 'Bhilihili, Tarwa, Lalganj Tehsil, Azamgarh, Uttar Pradesh',
  locationLabel: 'Permanent Campus: Bhilihili, Tarwa, Lalganj Tehsil',
  addressNote:
    'Contact page still lists Harra Ki Chungi while About page and URISE identify Tarwa. PIN 276123 is unverified.',
  contactPhone: '9532950104',
  contactEmail: 'gpazamgarh.bhilihili@gmail.com',
  website: 'https://www.gpbhilihili.in/',
  reportedFacultyStaffCount: 18,
  coreDepartmentCount: 3,
  publishedSeatIntake: { total: 246, regular: 225, lateral: 21 },
  principalDetails: {
    name: 'Dr. Shinjini Yadav',
    title: 'Principal',
    qualification: 'B.Tech., M.Tech., Ph.D.',
    specialization: 'Electronics and Communications',
    email: 'gpazamgarh.bhilihili@gmail.com',
    phone: '9532950104',
  },
  facilities: [
    { name: 'Library', category: 'Academic', description: 'General institutional library.' },
  ],
  campusGallery: [],
  campusImages: [],
  milestones: [
    { year: '2010', title: 'Establishment', description: 'Started with Civil Engineering.' },
    { year: '2023', title: 'Expansion', description: 'Introduced Electrical & Electronics.' },
  ],
  verification: {
    verifiedAt: '2026-12-30',
    verificationStatus: 'VERIFIED' as const,
    sourceUrls: ['https://www.gpbhilihili.in/about'],
    notes: ['Mechanical Engineering is not listed for this campus.'],
  },
  metrics: { publishedAlumniCount: 0, unassignedLegacyAlumniCount: 399 },
  departments: [
    {
      _id: 'bh-civil',
      institutionId: 'inst-bhilihili',
      name: 'Civil Engineering',
      slug: 'civil',
      regularProgramCode: '322',
      lateralProgramCode: '375',
      regularIntake: 75,
      lateralIntake: 7,
      totalIntake: 82,
      introducedYear: 2010,
      admissionStatus: 'ACTIVE' as const,
      hodConfirmationStatus: 'NOT_CONFIRMED' as const,
      faculty: [
        { name: 'Yashwant Kumar', designation: 'Lecturer', isHod: false },
        { name: 'Ajeet Kumar Sonkar', designation: 'Lecturer', isHod: false },
        { name: 'Rajnish Kumar Mishra', designation: 'Lecturer', isHod: false },
      ],
      publishedAlumniCount: 0,
    },
    {
      _id: 'bh-electrical',
      institutionId: 'inst-bhilihili',
      name: 'Electrical Engineering',
      slug: 'electrical',
      regularProgramCode: '328',
      lateralProgramCode: '378',
      regularIntake: 75,
      lateralIntake: 7,
      totalIntake: 82,
      introducedYear: 2023,
      admissionStatus: 'ACTIVE' as const,
      hodConfirmationStatus: 'NOT_CONFIRMED' as const,
      faculty: [
        { name: 'Arun Kumar Gautam', designation: 'Lecturer', isHod: false },
        { name: 'Shivam Singh', designation: 'Lecturer', isHod: false },
      ],
      publishedAlumniCount: 0,
    },
    {
      _id: 'bh-electronics',
      institutionId: 'inst-bhilihili',
      name: 'Electronics Engineering',
      slug: 'electronics',
      regularProgramCode: '330',
      lateralProgramCode: '380',
      regularIntake: 75,
      lateralIntake: 7,
      totalIntake: 82,
      introducedYear: 2023,
      admissionStatus: 'ACTIVE' as const,
      hodConfirmationStatus: 'CONFIRMED' as const,
      headOfDepartment: {
        name: 'Dr. Shinjini Yadav',
        designation: 'HOD and Principal',
        qualification: 'B.Tech., M.Tech., Ph.D.',
        specialization: 'Electronics and Communications',
      },
      faculty: [
        {
          name: 'Dr. Shinjini Yadav',
          designation: 'HOD and Principal',
          isHod: true,
          qualification: 'B.Tech., M.Tech., Ph.D.',
          specialization: 'Electronics and Communications',
        },
      ],
      publishedAlumniCount: 0,
    },
  ],
};

describe('Institution-aware routing and verified campus data', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates institution slugs and institution-department pairs (rejecting Bhilihili Mechanical)', () => {
    expect(isValidInstitutionSlug('sbp-azamgarh')).toBe(true);
    expect(isValidInstitutionSlug('gp-bhilihili')).toBe(true);
    expect(isValidInstitutionSlug('unknown-college')).toBe(false);

    expect(isValidInstitutionDepartment('sbp-azamgarh', 'mechanical')).toBe(true);
    expect(isValidInstitutionDepartment('sbp-azamgarh', 'drone-technology')).toBe(true);
    expect(isValidInstitutionDepartment('gp-bhilihili', 'civil')).toBe(true);
    expect(isValidInstitutionDepartment('gp-bhilihili', 'mechanical')).toBe(false);
    expect(isValidInstitutionDepartment('gp-bhilihili', 'physics')).toBe(false);
  });

  it('renders SBP verified code 4411, Principal Mr. Sunil Kumar Sonkar, Drone Tech unconfirmed intake, and no unsupported claims', async () => {
    vi.mocked(institutionApi.getBySlug).mockResolvedValueOnce({
      success: true,
      data: MOCK_SBP,
    });

    render(<InstitutionPage initialInstitutionSlug="sbp-azamgarh" />);

    expect(
      await screen.findByText('Mr. Sunil Kumar Sonkar (S. K. Sonkar)')
    ).toBeInTheDocument();
    expect(screen.getAllByText('4411').length).toBeGreaterThan(0);
    expect(screen.getByText('Current Intake Unconfirmed')).toBeInTheDocument();

    // Unsupported claims must never appear
    expect(screen.queryByText(/4402/)).not.toBeInTheDocument();
    expect(screen.queryByText(/15,000\+/)).not.toBeInTheDocument();
    expect(screen.queryByText(/CCTV/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/30 Seats/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/JEECUP/i)).not.toBeInTheDocument();
  });

  it('renders GP Bhilihili verified code 4448, scoped departments, discrepancy note, and links to gp-bhilihili routes', async () => {
    vi.mocked(institutionApi.getBySlug).mockResolvedValueOnce({
      success: true,
      data: MOCK_BHILIHILI,
    });

    render(<InstitutionPage initialInstitutionSlug="gp-bhilihili" />);

    expect(await screen.findByText('Dr. Shinjini Yadav')).toBeInTheDocument();
    expect(screen.getAllByText('4448').length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Contact page still lists Harra Ki Chungi/i)
    ).toBeInTheDocument();

    const viewDetailsLinks = screen.getAllByRole('link', { name: /View Details/i });
    const hrefs = viewDetailsLinks.map((l) => l.getAttribute('href'));
    expect(hrefs).toEqual([
      '/institution/gp-bhilihili/departments/civil',
      '/institution/gp-bhilihili/departments/electrical',
      '/institution/gp-bhilihili/departments/electronics',
    ]);

    const directoryLink = screen.getByRole('link', { name: /Campus Alumni Directory/i });
    expect(directoryLink).toHaveAttribute('href', '/search?institution=gp-bhilihili');

    expect(screen.queryByText(/4911/)).not.toBeInTheDocument();
    expect(screen.queryByText(/16\+ Years/i)).not.toBeInTheDocument();
  });

  it('scopes DepartmentDetailPage faculty strictly to GP Bhilihili Civil without leaking SBP faculty or fake counts', async () => {
    vi.mocked(institutionApi.getDepartmentDetail).mockResolvedValueOnce({
      success: true,
      data: {
        institution: MOCK_BHILIHILI,
        department: MOCK_BHILIHILI.departments[0],
        siblingDepartments: MOCK_BHILIHILI.departments,
        metrics: {
          publishedAlumniCount: 0,
          unassignedDepartmentAlumniCount: 202,
        },
      },
    });

    render(
      <DepartmentDetailPage
        institutionSlug="gp-bhilihili"
        initialSlug="civil"
      />
    );

    expect(await screen.findByText('Yashwant Kumar')).toBeInTheDocument();
    expect(screen.getByText('Ajeet Kumar Sonkar')).toBeInTheDocument();
    expect(screen.getByText('Rajnish Kumar Mishra')).toBeInTheDocument();

    // SBP faculty & fabricated HODs must never appear
    expect(screen.queryByText('Nirbhay Pratap Vishwakarma')).not.toBeInTheDocument();
    expect(screen.queryByText('Er. Arvind Kumar Singh')).not.toBeInTheDocument();
    expect(screen.queryByText('1,450+')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Mechanical/i })
    ).not.toBeInTheDocument();

    // Unconfirmed HOD stated honestly
    expect(screen.getByText(/HOD: Not confirmed/i)).toBeInTheDocument();

    // Directory CTA preserves institution + department filters
    const browseLink = screen.getByRole('link', {
      name: /Browse Civil Engineering Alumni/i,
    });
    expect(browseLink).toHaveAttribute(
      'href',
      '/search?institution=gp-bhilihili&department=civil'
    );
  });

  it('shows error state with Retry on API failure instead of fake empty data', async () => {
    const user = userEvent.setup();
    vi.mocked(institutionApi.getBySlug)
      .mockRejectedValueOnce(new Error('Failed to load campus'))
      .mockResolvedValueOnce({ success: true, data: MOCK_SBP });

    render(<InstitutionPage initialInstitutionSlug="sbp-azamgarh" />);

    expect(await screen.findByText('Failed to load campus')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(
        screen.getByText('Mr. Sunil Kumar Sonkar (S. K. Sonkar)')
      ).toBeInTheDocument();
    });
  });
});
