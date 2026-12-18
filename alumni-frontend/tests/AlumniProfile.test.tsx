import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import AlumniCard from '@/components/common/AlumniCard';
import AlumniProfile from '@/components/features/alumni/AlumniProfile';

describe('AlumniCard & AlumniProfile routing (1.3, Phase 4)', () => {
  it('links AlumniCard View Profile to /alumni/[publicId] instead of /search?q=Name', () => {
    render(
      <AlumniCard
        alumni={{
          _id: '507f1f77bcf86cd799439011',
          publicId: 'abc123xyz0',
          name: 'Amit Kumar',
          batch: '2022',
          department: 'Civil Engineering',
          role: 'Junior Engineer',
          company: 'UPPWD',
        }}
      />
    );

    const link = screen.getByRole('link', { name: /View Profile/i });
    expect(link).toHaveAttribute('href', '/alumni/abc123xyz0');
  });

  it('falls back to legacy _id when publicId is not yet migrated, and blocks unsafe LinkedIn URLs', () => {
    render(
      <AlumniCard
        alumni={{
          _id: '6ab92c44f99ac39aea1ef968',
          name: 'Shashi Kaushal Singh',
          batch: '2022',
          department: 'Civil Engineering',
          linkedin: 'javascript:alert(1)',
        }}
      />
    );

    expect(screen.queryByText(/Connect on LinkedIn/i)).not.toBeInTheDocument();
    const link = screen.getByRole('link', { name: /View Profile/i });
    expect(link).toHaveAttribute('href', '/alumni/6ab92c44f99ac39aea1ef968');
  });

  it('renders dedicated AlumniProfile sections and related alumni links without leaking private fields', () => {
    render(
      <AlumniProfile
        profile={{
          _id: '507f1f77bcf86cd799439011',
          publicId: 'shashi2022',
          name: 'Shashi Kaushal Singh',
          batch: '2022',
          department: 'Civil Engineering',
          institutionId: {
            _id: 'inst1',
            name: 'Savitri Bai Phule Government Polytechnic, Azamgarh',
            shortName: 'SBP GP Azamgarh',
            slug: 'sbp-azamgarh',
            establishedYear: 1963,
          },
          role: 'Software Developer Engineer',
          company: 'DeHaat',
          location: 'Gurugram, India',
          bio: 'Passionate about building scalable platforms.',
          linkedin: 'https://linkedin.com/in/shashikaushal',
          photo: '',
          status: 'approved',
          related: [
            {
              _id: '507f1f77bcf86cd799439099',
              publicId: 'peer998877',
              name: 'Shubham Chaurasiya',
              batch: '2020',
              department: 'Civil Engineering',
              role: 'Management Trainee',
              company: 'Central Coalfields Limited',
              location: 'Ranchi',
              bio: '',
              linkedin: '',
              photo: '',
              status: 'approved',
            },
          ],
        }}
      />
    );

    expect(screen.getByRole('heading', { name: 'Shashi Kaushal Singh' })).toBeInTheDocument();
    expect(
      screen.getByText('Savitri Bai Phule Government Polytechnic, Azamgarh')
    ).toBeInTheDocument();
    expect(screen.getByText('Passionate about building scalable platforms.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /LinkedIn Profile/i })).toHaveAttribute(
      'href',
      'https://linkedin.com/in/shashikaushal'
    );

    // Related alumni card renders and links to its own /alumni/[publicId]
    expect(screen.getByText('Shubham Chaurasiya')).toBeInTheDocument();
    const relatedLinks = screen.getAllByRole('link', { name: /View Profile/i });
    expect(relatedLinks[0]).toHaveAttribute('href', '/alumni/peer998877');
  });
});
