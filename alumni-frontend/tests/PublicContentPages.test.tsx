import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import SuccessStoriesPage from '@/app/(public)/success-stories/page';
import OpportunitiesPage from '@/app/(public)/opportunities/page';
import EventsPage from '@/app/(public)/events/page';
import MentorshipPage from '@/app/(public)/mentorship/page';
import {
  eventsApi,
  institutionApi,
  mentorshipApi,
  opportunitiesApi,
  storiesApi,
} from '@/lib/api';

vi.mock('@/lib/api', () => ({
  institutionApi: {
    list: vi.fn(),
  },
  storiesApi: {
    list: vi.fn(),
    submit: vi.fn(),
  },
  opportunitiesApi: {
    list: vi.fn(),
    submit: vi.fn(),
  },
  eventsApi: {
    list: vi.fn(),
  },
  mentorshipApi: {
    listMentors: vi.fn(),
    submitRequest: vi.fn(),
  },
}));

describe('Public Content & Engagement Pages (Phases 10-13)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(institutionApi.list).mockResolvedValue({
      success: true,
      data: [
        {
          _id: 'inst1',
          name: 'SBP GP Azamgarh',
          shortName: 'SBP',
          slug: 'sbp-azamgarh',
          establishedYear: 1963,
        },
      ],
    });
  });

  it('renders /success-stories with stories loaded from API', async () => {
    vi.mocked(storiesApi.list).mockResolvedValue({
      success: true,
      data: [
        {
          _id: 's1',
          title: 'UPSC Engineering Services Topper',
          slug: 'upsc-ese-topper',
          description: 'Achieved All India Rank in Civil Engineering.',
          category: 'UPSC',
          alumniName: 'Ramesh Verma',
          alumniBatch: '2018',
          achievementDate: '2025-01-15T00:00:00.000Z',
          approvalStatus: 'APPROVED',
          publicationStatus: 'PUBLISHED',
        },
      ],
    });

    render(<SuccessStoriesPage />);
    await waitFor(() => {
      expect(screen.getByText('UPSC Engineering Services Topper')).toBeInTheDocument();
    });
  });

  it('renders /opportunities with job postings loaded from API', async () => {
    vi.mocked(opportunitiesApi.list).mockResolvedValue({
      success: true,
      data: [
        {
          _id: 'j1',
          title: 'Junior Engineer (Mechanical)',
          slug: 'je-mechanical-bhel',
          company: 'BHEL',
          opportunityType: 'PSU',
          description: 'Plant operations and maintenance role.',
          workMode: 'ONSITE',
          applicationDeadline: '2027-01-01T00:00:00.000Z',
          applicationUrl: 'https://careers.bhel.example.com',
          postedByName: 'Alumnus Mentor',
          approvalStatus: 'APPROVED',
        },
      ],
    });

    render(<OpportunitiesPage />);
    await waitFor(() => {
      expect(screen.getByText('Junior Engineer (Mechanical)')).toBeInTheDocument();
      expect(screen.getByText(/BHEL/)).toBeInTheDocument();
    });
  });

  it('renders /events with upcoming alumni events loaded from API', async () => {
    vi.mocked(eventsApi.list).mockResolvedValue({
      success: true,
      data: [
        {
          _id: 'e1',
          title: 'Annual Polytechnic Alumni Meet 2026',
          slug: 'annual-meet-2026',
          description: 'Reunion and technical summit.',
          eventType: 'ALUMNI_MEET',
          startDate: '2026-12-20T10:00:00.000Z',
          venue: 'Azamgarh Campus Auditorium',
          registeredCount: 15,
          registrationStatus: 'OPEN',
          publicationStatus: 'PUBLISHED',
        },
      ],
    });

    render(<EventsPage />);
    await waitFor(() => {
      expect(screen.getByText('Annual Polytechnic Alumni Meet 2026')).toBeInTheDocument();
    });
  });

  it('renders /mentorship with mentors loaded from API', async () => {
    vi.mocked(mentorshipApi.listMentors).mockResolvedValue({
      success: true,
      data: [
        {
          _id: 'm1',
          publicId: 'mentor1',
          name: 'Mentor Pooja Sharma',
          batch: '2016',
          department: 'Electrical Engineering',
          role: 'Assistant Engineer',
          company: 'UPPCL',
          location: 'Lucknow',
          linkedin: '',
          bio: 'Mentoring diploma students for JE exams.',
          photo: '',
          status: 'approved',
          availableForMentorship: true,
          mentorshipTopics: ['CAREER_GUIDANCE', 'GOVERNMENT_EXAMS'],
          hasAvailableCapacity: true,
        },
      ],
    });

    render(<MentorshipPage />);
    await waitFor(() => {
      expect(screen.getByText('Mentor Pooja Sharma')).toBeInTheDocument();
    });
  });
});
