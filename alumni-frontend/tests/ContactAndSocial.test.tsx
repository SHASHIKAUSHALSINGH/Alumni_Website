import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ContactPage from '@/components/features/contact/ContactPage';
import Footer from '@/components/common/Footer';
import { contactApi, institutionApi, settingsApi } from '@/lib/api';

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api')>('@/lib/api');
  return {
    ...actual,
    institutionApi: {
      ...actual.institutionApi,
      list: vi.fn(),
    },
    contactApi: {
      submit: vi.fn(),
    },
    settingsApi: {
      getPublic: vi.fn(),
    },
  };
});

const MOCK_INSTITUTIONS = [
  {
    _id: '65a000000000000000000001',
    name: 'Savitri Bai Phule Government Polytechnic, Azamgarh',
    shortName: 'SBP GP Azamgarh',
    slug: 'sbp-azamgarh',
    establishedYear: 1963,
    address: 'Government Polytechnic Campus, Harra Ki Chungi, Azamgarh, Uttar Pradesh – 276001',
    contactEmail: 'sbpgpazamgarh@gmail.com',
    contactPhone: '05462-297674',
    website: 'http://www.sbpgpazamgarh.in',
    officeHours: '',
    googleMapsUrl: '',
  },
  {
    _id: '65a000000000000000000002',
    name: 'Government Polytechnic Bhilihili, Azamgarh',
    shortName: 'GP Bhilihili',
    slug: 'gp-bhilihili',
    establishedYear: 2010,
    address: 'Government Polytechnic Bhilihili, Tarwa, Lalganj, Azamgarh – 276123',
    contactEmail: 'gpazamgarh.bhilihili@gmail.com',
    contactPhone: '+91-9532950104',
    website: 'http://www.gpbhilihili.in',
    officeHours: '',
    googleMapsUrl: '',
  },
];

describe('ContactPage & Footer Social Links (1.6, 1.10)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(institutionApi.list).mockResolvedValue({
      success: true,
      data: MOCK_INSTITUTIONS,
    });
    vi.mocked(contactApi.submit).mockResolvedValue({
      success: true,
      data: { id: 'enq-1', status: 'NEW' },
    });
  });

  it('displays official institution contact details without fabricated fields and submits enquiry', async () => {
    const user = userEvent.setup();
    render(<ContactPage />);

    expect(
      await screen.findByText(/Harra Ki Chungi, Azamgarh/i)
    ).toBeInTheDocument();
    expect(screen.getByText('sbpgpazamgarh@gmail.com')).toBeInTheDocument();

    // Switch institution to GP Bhilihili
    await user.click(screen.getByRole('button', { name: /GP Bhilihili/i }));
    expect(screen.getByText(/Tarwa, Lalganj, Azamgarh/i)).toBeInTheDocument();
    expect(screen.getByText('gpazamgarh.bhilihili@gmail.com')).toBeInTheDocument();

    // Fill and submit contact form
    await user.type(screen.getByLabelText(/Full Name/i), 'Ramesh Yadav');
    await user.type(screen.getByLabelText(/Email Address/i), 'ramesh@example.com');
    await user.selectOptions(
      screen.getByLabelText(/Enquiry Category/i),
      'ALUMNI_REGISTRATION'
    );
    await user.type(screen.getByLabelText(/Subject/i), 'Registration Help');
    await user.type(
      screen.getByLabelText(/Message/i),
      'Please verify my 2018 Civil Engineering registration record.'
    );

    await user.click(screen.getByRole('button', { name: /Send Enquiry/i }));

    await waitFor(() => {
      expect(contactApi.submit).toHaveBeenCalledWith(
        expect.objectContaining({
          institutionId: '65a000000000000000000002',
          name: 'Ramesh Yadav',
          email: 'ramesh@example.com',
          category: 'ALUMNI_REGISTRATION',
          subject: 'Registration Help',
        })
      );
    });

    expect(
      await screen.findByText(/Enquiry Submitted Successfully/i)
    ).toBeInTheDocument();
  });

  it('hides unavailable/placeholder social media links in Footer and renders only valid HTTPS links safely', async () => {
    vi.mocked(settingsApi.getPublic).mockResolvedValueOnce({
      success: true,
      data: {
        socialLinks: {
          facebook: '',
          twitter: '',
          linkedin: '',
          instagram: '',
          youtube: '',
        },
      },
    });

    const { unmount } = render(<Footer />);
    await waitFor(() => expect(settingsApi.getPublic).toHaveBeenCalled());

    // Zero '#' placeholder anchors
    const allLinks = screen.getAllByRole('link');
    expect(allLinks.every((l) => l.getAttribute('href') !== '#')).toBe(true);
    unmount();

    // Now return one configured HTTPS link (LinkedIn)
    vi.mocked(settingsApi.getPublic).mockResolvedValueOnce({
      success: true,
      data: {
        socialLinks: {
          facebook: '',
          twitter: '',
          linkedin: 'https://www.linkedin.com/school/sbp-gp-azamgarh',
          instagram: '',
          youtube: '',
        },
      },
    });

    render(<Footer />);
    const linkedinAnchor = await screen.findByRole('link', { name: /LinkedIn/i });
    expect(linkedinAnchor).toHaveAttribute(
      'href',
      'https://www.linkedin.com/school/sbp-gp-azamgarh'
    );
    expect(linkedinAnchor).toHaveAttribute('target', '_blank');
    expect(linkedinAnchor).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
