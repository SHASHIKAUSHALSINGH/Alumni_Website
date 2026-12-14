import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AlumniProfile from '@/components/features/alumni/AlumniProfile';

vi.mock('@/lib/api', () => ({
  alumniApi: {
    sendContactRequest: vi.fn().mockResolvedValue({ success: true }),
  },
}));

describe('Extended AlumniProfile Details & Contact Request (Phase 4)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders experience, higher education, skills, contribution badges, and opens Contact Request modal', () => {
    render(
      <AlumniProfile
        profile={{
          _id: '507f1f77bcf86cd799439011',
          publicId: 'vikram2019',
          name: 'Vikram Aditya',
          batch: '2019',
          department: 'Electrical Engineering',
          role: 'Senior Substation Engineer',
          company: 'Power Grid Corp',
          employmentSector: 'PSU',
          location: 'Noida, Uttar Pradesh',
          linkedin: 'https://linkedin.com/in/vikram',
          bio: 'Power systems engineer and alumni mentor.',
          skills: ['Substation Design', 'SCADA', 'AutoCAD'],
          availableForMentorship: true,
          availableForReferrals: true,
          allowContactRequests: true,
          professionalExperience: [
            {
              title: 'Junior Engineer',
              company: 'UPPCL',
              startYear: 2019,
              endYear: 2022,
              isCurrent: false,
            },
          ],
          higherEducation: [
            {
              degree: 'B.Tech Electrical Engineering',
              university: 'AKTU Lucknow',
              completionYear: 2022,
            },
          ],
          photo: '',
          status: 'approved',
          related: [],
        }}
      />
    );

    expect(screen.getByRole('heading', { name: 'Vikram Aditya' })).toBeInTheDocument();
    expect(screen.getByText('Substation Design')).toBeInTheDocument();
    expect(screen.getByText('UPPCL')).toBeInTheDocument();
    expect(screen.getByText('B.Tech Electrical Engineering')).toBeInTheDocument();
    expect(screen.getByText('Mentor')).toBeInTheDocument();
    expect(screen.getByText('Referrals')).toBeInTheDocument();

    const contactBtn = screen.getByRole('button', { name: /Contact Request/i });
    fireEvent.click(contactBtn);

    expect(screen.getByText(/Send Contact Request to Vikram Aditya/i)).toBeInTheDocument();
  });
});
