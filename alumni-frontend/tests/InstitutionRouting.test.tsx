import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import InstitutionPage from '@/components/features/institution/InstitutionPage';
import DepartmentDetailPage from '@/components/features/institution/DepartmentDetailPage';
import {
  isValidInstitutionSlug,
  isValidInstitutionDepartment,
} from '@/components/features/institution/institutionRouting';

const mockReplace = vi.fn();
const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
  }),
  usePathname: () => '/institution/sbp-azamgarh',
}));

describe('Institution-aware department routing (1.9)', () => {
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

  it('links InstitutionPage department cards and register CTA to active institution slug', () => {
    render(<InstitutionPage initialInstitutionSlug="gp-bhilihili" />);

    const viewDetailsLinks = screen.getAllByRole('link', { name: /View Details/i });
    const hrefs = viewDetailsLinks.map((l) => l.getAttribute('href'));
    expect(hrefs).toEqual([
      '/institution/gp-bhilihili/departments/civil',
      '/institution/gp-bhilihili/departments/electrical',
      '/institution/gp-bhilihili/departments/electronics',
    ]);

    const registerLink = screen.getByRole('link', { name: /Register Now/i });
    expect(registerLink).toHaveAttribute('href', '/register?institution=gp-bhilihili');
  });

  it('scopes DepartmentDetailPage to GP Bhilihili without leaking SBP faculty or Mechanical pill, and carries institution+department filters to /search', () => {
    render(
      <DepartmentDetailPage
        institutionSlug="gp-bhilihili"
        initialSlug="civil"
      />
    );

    // Mechanical pill hidden for Bhilihili
    expect(
      screen.queryByRole('button', { name: /Mechanical \(Production\)/i })
    ).not.toBeInTheDocument();

    // SBP faculty/HOD section not shown under GP Bhilihili
    expect(
      screen.queryByRole('heading', { name: /Department Faculty Directory/i })
    ).not.toBeInTheDocument();

    // Breadcrumb preserves active institution
    const instBreadcrumb = screen.getByRole('link', {
      name: /Government Polytechnic Bhilihili/i,
    });
    expect(instBreadcrumb).toHaveAttribute('href', '/institution/gp-bhilihili');

    // Directory CTA carries institution + department filters
    const browseLink = screen.getByRole('link', {
      name: /Browse Civil Engineering Alumni/i,
    });
    expect(browseLink).toHaveAttribute(
      'href',
      '/search?institution=gp-bhilihili&department=civil'
    );

    // Join CTA carries institution preselection
    const joinLink = screen.getByRole('link', { name: /Join as an Alumnus/i });
    expect(joinLink).toHaveAttribute('href', '/register?institution=gp-bhilihili');
  });
});
