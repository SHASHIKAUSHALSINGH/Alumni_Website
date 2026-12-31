import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RegisterPage from '@/components/features/alumni/RegisterPage';
import { alumniApi, institutionApi } from '@/lib/api';

vi.mock('canvas-confetti', () => ({
  default: vi.fn(),
}));

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api')>('@/lib/api');
  return {
    ...actual,
    institutionApi: {
      list: vi.fn(),
      getDepartments: vi.fn(),
      getBySlug: vi.fn(),
      getDepartmentDetail: vi.fn(),
    },
    alumniApi: {
      ...actual.alumniApi,
      submit: vi.fn(),
    },
  };
});

const MOCK_INSTITUTIONS = [
  {
    _id: '65a000000000000000000001',
    name: 'Savitri Bai Phule Government Polytechnic, Azamgarh',
    shortName: 'SBP GP Azamgarh',
    slug: 'sbp-azamgarh',
    legacyKey: 'sbp',
    establishedYear: 1963,
  },
  {
    _id: '65a000000000000000000002',
    name: 'Government Polytechnic Bhilihili, Azamgarh',
    shortName: 'GP Bhilihili',
    slug: 'gp-bhilihili',
    legacyKey: 'bhilihili',
    establishedYear: 2010,
  },
];

const SBP_DEPARTMENTS = [
  {
    _id: '65b000000000000000000011',
    institutionId: '65a000000000000000000001',
    name: 'Civil Engineering',
    slug: 'civil',
  },
  {
    _id: '65b000000000000000000012',
    institutionId: '65a000000000000000000001',
    name: 'Mechanical Engineering',
    slug: 'mechanical',
  },
];

const BHILIHILI_DEPARTMENTS = [
  {
    _id: '65b000000000000000000021',
    institutionId: '65a000000000000000000002',
    name: 'Civil Engineering',
    slug: 'civil',
  },
];

describe('RegisterPage (1.1, 1.2, 1.7, 1.11)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(institutionApi.list).mockResolvedValue({
      success: true,
      data: MOCK_INSTITUTIONS,
    });
    vi.mocked(institutionApi.getDepartments).mockImplementation(async (slug) => ({
      success: true,
      data: slug === 'sbp-azamgarh' ? SBP_DEPARTMENTS : BHILIHILI_DEPARTMENTS,
    }));
    vi.mocked(alumniApi.submit).mockResolvedValue({
      success: true,
      data: { id: 'new-id', publicId: 'pub1234567', name: 'Rahul Verma', status: 'pending' },
    });
  });

  it('never submits on Next from Step 1 or Step 2, preserves state on Back, and submits once on Step 3', async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    // Step 1: Personal Information
    await user.type(screen.getByLabelText(/First Name/i), 'Rahul');
    await user.type(screen.getByLabelText(/Last Name/i), 'Verma');
    await user.type(screen.getByLabelText(/Email Address/i), 'rahul@example.com');
    expect(screen.getByPlaceholderText('98765 43210')).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText('98765 43210'), '9876543210');

    // Live preview updates in real time
    expect(screen.getByText('Rahul Verma')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Continue to Academics/i }));
    expect(alumniApi.submit).not.toHaveBeenCalled();

    // Step 2: Academic Details (selectable institution cards)
    const sbpCard = await screen.findByRole('radio', {
      name: /Savitri Bai Phule Government Polytechnic, Azamgarh/i,
    });
    await user.click(sbpCard);

    await waitFor(() => {
      expect(
        screen.getByRole('option', { name: 'Mechanical Engineering' })
      ).toBeInTheDocument();
    });

    await user.selectOptions(
      screen.getByLabelText(/Department/i),
      '65b000000000000000000012'
    );
    await user.selectOptions(
      screen.getByLabelText(/Batch\/Year of Graduation/i),
      '2025'
    );

    // Critical regression check: clicking Continue to Career on Step 2 MUST NOT submit!
    await user.click(screen.getByRole('button', { name: /Continue to Career/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Where are you now\?/i })).toBeInTheDocument();
    });
    expect(alumniApi.submit).not.toHaveBeenCalled();

    // Navigate backward to Step 2 and Step 1 and verify values are preserved
    await user.click(screen.getByRole('button', { name: /Back/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('radio', {
          name: /Savitri Bai Phule Government Polytechnic, Azamgarh/i,
        })
      ).toHaveAttribute('aria-checked', 'true');
    });
    expect(screen.getByLabelText(/Department/i)).toHaveValue('65b000000000000000000012');
    expect(screen.getByLabelText(/Batch\/Year of Graduation/i)).toHaveValue('2025');

    await user.click(screen.getByRole('button', { name: /Back/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/First Name/i)).toHaveValue('Rahul');
    });
    expect(screen.getByLabelText(/Email Address/i)).toHaveValue('rahul@example.com');

    // Advance back to Step 3, toggle a suggested skill & give-back pill, and submit
    await user.click(screen.getByRole('button', { name: /Continue to Academics/i }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Continue to Career/i })).toBeInTheDocument()
    );
    await user.click(screen.getByRole('button', { name: /Continue to Career/i }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Join the Network/i })).toBeInTheDocument()
    );

    const solidWorksChip = await screen.findByRole('button', { name: /SolidWorks/i });
    await user.click(solidWorksChip);
    await user.click(screen.getByRole('switch', { name: /Mentor juniors/i }));

    await user.click(screen.getByRole('button', { name: /Join the Network/i }));

    await waitFor(() => {
      expect(alumniApi.submit).toHaveBeenCalledTimes(1);
    });

    const submittedFormData = vi.mocked(alumniApi.submit).mock.calls[0][0] as FormData;
    expect(submittedFormData.get('firstName')).toBe('Rahul');
    expect(submittedFormData.get('institutionId')).toBe('65a000000000000000000001');
    expect(submittedFormData.get('departmentId')).toBe('65b000000000000000000012');
    expect(submittedFormData.get('batch')).toBe('2025');
    expect(submittedFormData.get('skills')).toBe('SolidWorks');
    expect(submittedFormData.get('availableForMentorship')).toBe('true');
    expect(submittedFormData.get('countryCode')).toBe('+91');
    expect(submittedFormData.get('submissionKey')).toBeTruthy();

    // Peak-End Celebration State
    expect(await screen.findByText(/Welcome to the Network!/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Share Profile Link/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Explore Directory/i })).toHaveAttribute('href', '/search');
  });

  it('preselects institution from prop/URL, allows changing it, and resets incompatible department and batch', async () => {
    const user = userEvent.setup();
    render(<RegisterPage initialInstitutionSlug="sbp-azamgarh" />);

    await user.type(screen.getByLabelText(/First Name/i), 'Priya');
    await user.type(screen.getByLabelText(/Last Name/i), 'Singh');
    await user.type(screen.getByLabelText(/Email Address/i), 'priya@example.com');
    await user.click(screen.getByRole('button', { name: /Continue to Academics/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('radio', {
          name: /Savitri Bai Phule Government Polytechnic, Azamgarh/i,
        })
      ).toHaveAttribute('aria-checked', 'true');
    });
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Mechanical Engineering' })).toBeInTheDocument();
    });

    // Pick Mechanical + 1995 (valid for SBP est. 1963, invalid for Bhilihili est. 2010)
    await user.selectOptions(screen.getByLabelText(/Department/i), '65b000000000000000000012');
    await user.selectOptions(screen.getByLabelText(/Batch\/Year of Graduation/i), '1995');

    // Switch to GP Bhilihili -> Mechanical and 1995 must reset!
    await user.click(
      screen.getByRole('radio', {
        name: /Government Polytechnic Bhilihili, Azamgarh/i,
      })
    );

    await waitFor(() => {
      expect(screen.queryByRole('option', { name: 'Mechanical Engineering' })).not.toBeInTheDocument();
    });
    expect(screen.getByLabelText(/Department/i)).toHaveValue('');
    expect(screen.getByLabelText(/Batch\/Year of Graduation/i)).toHaveValue('');
  });

  it('prevents duplicate submissions on double-click and preserves form input on failed submission', async () => {
    const user = userEvent.setup();
    let resolveSubmit!: (val: unknown) => void;
    vi.mocked(alumniApi.submit).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSubmit = resolve;
        })
    );

    render(<RegisterPage initialInstitutionSlug="sbp-azamgarh" />);

    await user.type(screen.getByLabelText(/First Name/i), 'Ankit');
    await user.type(screen.getByLabelText(/Last Name/i), 'Sharma');
    await user.type(screen.getByLabelText(/Email Address/i), 'ankit@example.com');
    await user.click(screen.getByRole('button', { name: /Continue to Academics/i }));

    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Civil Engineering' })).toBeInTheDocument()
    );
    await user.selectOptions(screen.getByLabelText(/Department/i), '65b000000000000000000011');
    await user.selectOptions(screen.getByLabelText(/Batch\/Year of Graduation/i), '2022');
    await user.click(screen.getByRole('button', { name: /Continue to Career/i }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Join the Network/i })).toBeInTheDocument()
    );
    const submitBtn = screen.getByRole('button', { name: /Join the Network/i });

    // Double-click while request is in flight -> only 1 API call
    await user.dblClick(submitBtn);
    expect(alumniApi.submit).toHaveBeenCalledTimes(1);

    resolveSubmit({ success: true, data: { id: '1', publicId: 'ankit123' } });
    await waitFor(() => {
      expect(screen.getByText(/Welcome to the Network!/i)).toBeInTheDocument();
    });
  });

  it('preserves user input and displays error banner when submission fails', async () => {
    const user = userEvent.setup();
    vi.mocked(alumniApi.submit).mockRejectedValueOnce(new Error('Network failure'));

    render(<RegisterPage initialInstitutionSlug="sbp-azamgarh" />);

    await user.type(screen.getByLabelText(/First Name/i), 'Deepak');
    await user.type(screen.getByLabelText(/Last Name/i), 'Gupta');
    await user.type(screen.getByLabelText(/Email Address/i), 'deepak@example.com');
    await user.click(screen.getByRole('button', { name: /Continue to Academics/i }));

    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Civil Engineering' })).toBeInTheDocument()
    );
    await user.selectOptions(screen.getByLabelText(/Department/i), '65b000000000000000000011');
    await user.selectOptions(screen.getByLabelText(/Batch\/Year of Graduation/i), '2021');
    await user.click(screen.getByRole('button', { name: /Continue to Career/i }));

    await waitFor(() =>
      expect(screen.getByLabelText(/Current Company/i)).toBeInTheDocument()
    );
    await user.type(screen.getByLabelText(/Current Company/i), 'L&T Construction');
    await user.click(screen.getByRole('button', { name: /Join the Network/i }));

    await waitFor(() => {
      expect(screen.getByText('Network failure')).toBeInTheDocument();
    });
    expect(screen.queryByText(/Welcome to the Network!/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Current Company/i)).toHaveValue('L&T Construction');
  });
});
