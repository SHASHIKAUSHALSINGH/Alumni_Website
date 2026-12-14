const request = require('supertest');
const { connectTestDB, clearTestDB, closeTestDB } = require('../dbHelper');
const app = require('../../src/app');
const Institution = require('../../src/models/Institution');
const Department = require('../../src/models/Department');
const Alumni = require('../../src/models/Alumni');
const { seedInstitutions } = require('../../src/seeds/institutions');

describe('Unified Alumni Directory & Search API (1.4, 1.5, 1.7, 1.8, Phase 3)', () => {
  let sbp;
  let bhilihili;
  let sbpCivil;
  let sbpMech;
  let sbpDrone;
  let bhilihiliCivil;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    await seedInstitutions();
    sbp = await Institution.findOne({ slug: 'sbp-azamgarh' });
    bhilihili = await Institution.findOne({ slug: 'gp-bhilihili' });
    sbpCivil = await Department.findOne({ institutionId: sbp._id, slug: 'civil' });
    sbpMech = await Department.findOne({ institutionId: sbp._id, slug: 'mechanical' });
    sbpDrone = await Department.findOne({ institutionId: sbp._id, slug: 'drone-technology' });
    bhilihiliCivil = await Department.findOne({ institutionId: bhilihili._id, slug: 'civil' });

    await Alumni.create([
      {
        name: 'Shashi Kaushal Singh',
        email: 'shashi@example.com',
        phone: '+919111111111',
        institutionId: sbp._id,
        departmentId: sbpCivil._id,
        department: 'Civil Engineering',
        batch: '2022',
        company: 'DeHaat',
        role: 'Software Developer Engineer',
        location: 'Gurugram, India',
        status: 'approved',
        visibilityStatus: 'PUBLISHED'
      },
      {
        name: 'Shubham Chaurasiya',
        email: 'shubham@example.com',
        phone: '+919222222222',
        // Legacy record with unassigned institutionId to test backward compatibility
        institutionId: null,
        departmentId: null,
        department: 'Civil Engineering',
        batch: '2025',
        company: 'Central Coalfields Limited',
        role: 'Management Trainee',
        location: 'Ranchi',
        status: 'approved'
      },
      {
        name: 'Vikas Kumar Mishra',
        email: 'vikas@example.com',
        institutionId: sbp._id,
        departmentId: sbpMech._id,
        department: 'Mechanical Engineering',
        batch: '2006',
        company: 'Mishra Enterprises',
        location: 'Gurgaon',
        status: 'approved'
      },
      {
        name: 'Drone Specialist',
        email: 'drone@example.com',
        institutionId: sbp._id,
        departmentId: sbpDrone._id,
        department: 'PG Diploma in Drone Technology',
        batch: '2026',
        company: 'SkyTech',
        location: 'Lucknow',
        status: 'approved'
      },
      {
        name: 'Bhilihili Civil Grad',
        email: 'bhilihili@example.com',
        institutionId: bhilihili._id,
        departmentId: bhilihiliCivil._id,
        department: 'Civil Engineering',
        batch: '2027',
        status: 'approved'
      },
      {
        name: 'Pending Applicant',
        email: 'pending@example.com',
        department: 'Civil Engineering',
        batch: '2023',
        status: 'pending'
      },
      {
        name: 'Hidden Profile',
        email: 'hidden@example.com',
        department: 'Civil Engineering',
        batch: '2023',
        status: 'approved',
        visibilityStatus: 'HIDDEN'
      },
      {
        name: 'Archived Profile',
        email: 'archived@example.com',
        department: 'Civil Engineering',
        batch: '2023',
        status: 'approved',
        visibilityStatus: 'ARCHIVED'
      }
    ]);
  });

  afterAll(async () => {
    await closeTestDB();
  });

  test('returns only publicly eligible alumni, hides private contact fields, and exposes dynamic filters including 2025-2027 and Drone Tech', async () => {
    const res = await request(app).get('/api/alumni');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.pagination.total).toBe(5);
    expect(res.body.data).toHaveLength(5);

    // Private fields never leaked
    for (const item of res.body.data) {
      expect(item.email).toBeUndefined();
      expect(item.phone).toBeUndefined();
    }

    // Dynamic graduation years sorted descending including 2025, 2026, 2027
    expect(res.body.filters.graduationYears).toEqual(['2027', '2026', '2025', '2022', '2006']);

    // Centralized departments (no Physics/Chemistry/Biotechnology; includes Drone Tech)
    const deptNames = res.body.filters.departments.map((d) => d.name);
    expect(deptNames).toContain('PG Diploma in Drone Technology');
    expect(deptNames).not.toContain('Physics');
    expect(deptNames).not.toContain('Biotechnology');
  });

  test('combines free-text query q with institution, department, and batch filters (1.4)', async () => {
    const byName = await request(app).get('/api/alumni?q=Shashi%20Kaushal%20Singh');
    expect(byName.status).toBe(200);
    expect(byName.body.pagination.total).toBe(1);
    expect(byName.body.data[0].name).toBe('Shashi Kaushal Singh');

    // Combined q + department + batch
    const combinedMatch = await request(app).get(
      '/api/alumni?q=Shashi&department=civil&batch=2022'
    );
    expect(combinedMatch.body.pagination.total).toBe(1);

    const combinedNoMatch = await request(app).get(
      '/api/alumni?q=Shashi&department=civil&batch=2025'
    );
    expect(combinedNoMatch.body.pagination.total).toBe(0);

    // Legacy unassigned-institution Civil record still matches department=civil when institution is unfiltered
    const allCivil = await request(app).get('/api/alumni?department=civil');
    expect(allCivil.body.pagination.total).toBe(3);

    // Institution filter scopes results and scopes dynamic department options (Bhilihili has no Mechanical)
    const bhilihiliOnly = await request(app).get('/api/alumni?institution=gp-bhilihili');
    expect(bhilihiliOnly.body.pagination.total).toBe(1);
    expect(bhilihiliOnly.body.data[0].name).toBe('Bhilihili Civil Grad');
    const bhilihiliFilterDepts = bhilihiliOnly.body.filters.departments.map((d) => d.slug);
    expect(bhilihiliFilterDepts).not.toContain('mechanical');
  });

  test('handles regex metacharacters safely, caps page limit, rejects NoSQL operators, and prevents inferring private emails via q', async () => {
    // Regex metacharacters do not crash
    const regexRes = await request(app).get('/api/alumni?q=a.*(test)+[0]?');
    expect(regexRes.status).toBe(200);
    expect(regexRes.body.pagination.total).toBe(0);

    // Searching by private email must NOT match
    const emailLeakProbe = await request(app).get('/api/alumni?q=shashi@example.com');
    expect(emailLeakProbe.status).toBe(200);
    expect(emailLeakProbe.body.pagination.total).toBe(0);

    // Limit bounded to 50
    const bounded = await request(app).get('/api/alumni?limit=1000');
    expect(bounded.status).toBe(200);
    expect(bounded.body.pagination.limit).toBe(50);

    // NoSQL operator object rejected
    const nosqlProbe = await request(app).get('/api/alumni?batch[$ne]=2022');
    expect(nosqlProbe.status).toBe(400);
  });

  test('backward-compatible /api/alumni/search delegates to unified directory search', async () => {
    const res = await request(app).get('/api/alumni/search?q=DeHaat');
    expect(res.status).toBe(200);
    expect(res.body.pagination.total).toBe(1);
    expect(res.body.data[0].name).toBe('Shashi Kaushal Singh');
  });
});
