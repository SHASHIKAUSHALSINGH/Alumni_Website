import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RegisterPage from '@/components/features/alumni/RegisterPage';
import { alumniApi, institutionApi } from '@/lib/api';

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

  it('never submits on Next from Step 1 or Step 2, preserves state on Previous, and submits once on Step 3', async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    // Step 1: Personal Information
    await user.type(screen.getByLabelText(/First Name/i), 'Rahul');
    await user.type(screen.getByLabelText(/Last Name/i), 'Verma');
    await user.type(screen.getByLabelText(/Email Address/i), 'rahul@example.com');
    expect(screen.getByPlaceholderText('98765 43210')).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText('98765 43210'), '9876543210');

    await user.click(screen.getByRole('button', { name: /Next/i }));
    expect(alumniApi.submit).not.toHaveBeenCalled();

    // Step 2: Academic Details
    await waitFor(() => {
      expect(screen.getByLabelText(/Institution/i)).toBeInTheDocument();
    });

    await user.selectOptions(
      screen.getByLabelText(/Institution/i),
      '65a000000000000000000001'
    );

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

    // Critical regression check: clicking Next on Step 2 MUST NOT submit registration!
    await user.click(screen.getByRole('button', { name: /Next/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Professional Information/i })).toBeInTheDocument();
    });
    expect(alumniApi.submit).not.toHaveBeenCalled();

    // Navigate backward to Step 2 and Step 1 and verify values are preserved
    await user.click(screen.getByRole('button', { name: /Previous/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Institution/i)).toHaveValue('65a000000000000000000001');
    });
    expect(screen.getByLabelText(/Department/i)).toHaveValue('65b000000000000000000012');
    expect(screen.getByLabelText(/Batch\/Year of Graduation/i)).toHaveValue('2025');

    await user.click(screen.getByRole('button', { name: /Previous/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/First Name/i)).toHaveValue('Rahul');
    });
    expect(screen.getByLabelText(/Email Address/i)).toHaveValue('rahul@example.com');

    // Advance back to Step 3 and complete registration (without employment fields)
    await user.click(screen.getByRole('button', { name: /Next/i }));
    await waitFor(() => expect(screen.getByLabelText(/Institution/i)).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /Next/i }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Complete Registration/i })).toBeInTheDocument()
    );

    await user.click(screen.getByRole('button', { name: /Complete Registration/i }));

    await waitFor(() => {
      expect(alumniApi.submit).toHaveBeenCalledTimes(1);
    });

    const submittedFormData = vi.mocked(alumniApi.submit).mock.calls[0][0] as FormData;
    expect(submittedFormData.get('firstName')).toBe('Rahul');
    expect(submittedFormData.get('institutionId')).toBe('65a000000000000000000001');
    expect(submittedFormData.get('departmentId')).toBe('65b000000000000000000012');
    expect(submittedFormData.get('batch')).toBe('2025');
    expect(submittedFormData.get('countryCode')).toBe('+91');
    expect(submittedFormData.get('submissionKey')).toBeTruthy();
  });

  it('preselects institution from prop/URL, allows changing it, and resets incompatible department and batch', async () => {
    const user = userEvent.setup();
    render(<RegisterPage initialInstitutionSlug="sbp-azamgarh" />);

    await user.type(screen.getByLabelText(/First Name/i), 'Priya');
    await user.type(screen.getByLabelText(/Last Name/i), 'Singh');
    await user.type(screen.getByLabelText(/Email Address/i), 'priya@example.com');
    await user.click(screen.getByRole('button', { name: /Next/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Institution/i)).toHaveValue('65a000000000000000000001');
    });
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Mechanical Engineering' })).toBeInTheDocument();
    });

    // Pick Mechanical + 1995 (valid for SBP est. 1963, invalid for Bhilihili est. 2010)
    await user.selectOptions(screen.getByLabelText(/Department/i), '65b000000000000000000012');
    await user.selectOptions(screen.getByLabelText(/Batch\/Year of Graduation/i), '1995');

    // Switch to GP Bhilihili -> Mechanical and 1995 must reset!
    await user.selectOptions(screen.getByLabelText(/Institution/i), '65a000000000000000000002');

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
    await user.click(screen.getByRole('button', { name: /Next/i }));

    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Civil Engineering' })).toBeInTheDocument()
    );
    await user.selectOptions(screen.getByLabelText(/Department/i), '65b000000000000000000011');
    await user.selectOptions(screen.getByLabelText(/Batch\/Year of Graduation/i), '2022');
    await user.click(screen.getByRole('button', { name: /Next/i }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Complete Registration/i })).toBeInTheDocument()
    );
    const submitBtn = screen.getByRole('button', { name: /Complete Registration/i });

    // Double-click while request is in flight -> only 1 API call
    await user.dblClick(submitBtn);
    expect(alumniApi.submit).toHaveBeenCalledTimes(1);

    resolveSubmit({ success: true, data: { id: '1' } });
    await waitFor(() => {
      expect(screen.getByText(/Thank You for Filling the Form/i)).toBeInTheDocument();
    });
  });

  it('preserves user input and displays error banner when submission fails', async () => {
    const user = userEvent.setup();
    vi.mocked(alumniApi.submit).mockRejectedValueOnce(new Error('Network failure'));

    render(<RegisterPage initialInstitutionSlug="sbp-azamgarh" />);

    await user.type(screen.getByLabelText(/First Name/i), 'Deepak');
    await user.type(screen.getByLabelText(/Last Name/i), 'Gupta');
    await user.type(screen.getByLabelText(/Email Address/i), 'deepak@example.com');
    await user.click(screen.getByRole('button', { name: /Next/i }));

    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Civil Engineering' })).toBeInTheDocument()
    );
    await user.selectOptions(screen.getByLabelText(/Department/i), '65b000000000000000000011');
    await user.selectOptions(screen.getByLabelText(/Batch\/Year of Graduation/i), '2021');
    await user.click(screen.getByRole('button', { name: /Next/i }));

    await waitFor(() =>
      expect(screen.getByLabelText(/Current Company/i)).toBeInTheDocument()
    );
    await user.type(screen.getByLabelText(/Current Company/i), 'L&T Construction');
    await user.click(screen.getByRole('button', { name: /Complete Registration/i }));

    await waitFor(() => {
      expect(screen.getByText('Network failure')).toBeInTheDocument();
    });
    expect(screen.queryByText(/Thank You for Filling the Form/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Current Company/i)).toHaveValue('L&T Construction');
  });
});
