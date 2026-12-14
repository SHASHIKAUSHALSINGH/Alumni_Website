const request = require('supertest');
const { connectTestDB, clearTestDB, closeTestDB } = require('../dbHelper');
const app = require('../../src/app');
const Institution = require('../../src/models/Institution');
const Department = require('../../src/models/Department');
const Alumni = require('../../src/models/Alumni');
const { seedInstitutions } = require('../../src/seeds/institutions');

describe('GET /api/alumni/:id - Individual Public Alumni Profile (1.3, Phase 4, Phase 20)', () => {
  let sbp;
  let sbpCivil;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    await seedInstitutions();
    sbp = await Institution.findOne({ slug: 'sbp-azamgarh' });
    sbpCivil = await Department.findOne({ institutionId: sbp._id, slug: 'civil' });
  });

  afterAll(async () => {
    await closeTestDB();
  });

  test('resolves duplicate names distinctly via publicId and also supports legacy ObjectId lookup', async () => {
    const [amit1, amit2] = await Alumni.create([
      {
        name: 'Amit Kumar',
        email: 'amit2020@example.com',
        phone: '+919876543210',
        institutionId: sbp._id,
        departmentId: sbpCivil._id,
        department: 'Civil Engineering',
        batch: '2020',
        company: 'UPPWD',
        role: 'Junior Engineer',
        status: 'approved'
      },
      {
        name: 'Amit Kumar',
        email: 'amit2023@example.com',
        phone: '+919876500000',
        institutionId: sbp._id,
        departmentId: sbpCivil._id,
        department: 'Civil Engineering',
        batch: '2023',
        company: 'L&T',
        role: 'Site Engineer',
        status: 'approved'
      }
    ]);

    expect(amit1.publicId).not.toBe(amit2.publicId);

    const res1 = await request(app).get(`/api/alumni/${amit1.publicId}`);
    expect(res1.status).toBe(200);
    expect(res1.body.data.company).toBe('UPPWD');
    expect(res1.body.data.batch).toBe('2020');

    const res2 = await request(app).get(`/api/alumni/${amit2.publicId}`);
    expect(res2.status).toBe(200);
    expect(res2.body.data.company).toBe('L&T');
    expect(res2.body.data.batch).toBe('2023');

    // Legacy ObjectId fallback (used by pre-migration links / featured cards)
    const legacyRes = await request(app).get(`/api/alumni/${amit1._id}`);
    expect(legacyRes.status).toBe(200);
    expect(legacyRes.body.data.publicId).toBe(amit1.publicId);
  });

  test('enforces privacy settings at backend response level and excludes current profile from related alumni', async () => {
    const [target, peerApproved, peerPending] = await Alumni.create([
      {
        name: 'Shashi Kaushal Singh',
        email: 'private@example.com',
        phone: '+919111111111',
        institutionId: sbp._id,
        departmentId: sbpCivil._id,
        department: 'Civil Engineering',
        batch: '2022',
        company: 'DeHaat',
        status: 'approved'
      },
      {
        name: 'Batchmate Civil',
        email: 'peer@example.com',
        phone: '+919222222222',
        institutionId: sbp._id,
        departmentId: sbpCivil._id,
        department: 'Civil Engineering',
        batch: '2022',
        company: 'CPWD',
        status: 'approved'
      },
      {
        name: 'Pending Peer',
        email: 'pendingpeer@example.com',
        institutionId: sbp._id,
        departmentId: sbpCivil._id,
        department: 'Civil Engineering',
        batch: '2022',
        status: 'pending'
      }
    ]);

    const res = await request(app).get(`/api/alumni/${target.publicId}`);
    expect(res.status).toBe(200);

    // Private contact info stripped
    expect(res.body.data.email).toBeUndefined();
    expect(res.body.data.phone).toBeUndefined();
    expect(res.body.data.mobile).toBeUndefined();
    expect(res.body.data.normalizedEmail).toBeUndefined();

    // Related alumni includes only approved peer, never self or pending, and strips peer private info
    const related = res.body.data.related;
    expect(Array.isArray(related)).toBe(true);
    expect(related).toHaveLength(1);
    expect(related[0].publicId).toBe(peerApproved.publicId);
    expect(related[0].email).toBeUndefined();
    expect(related[0].phone).toBeUndefined();
    expect(related.some((r) => r.publicId === peerPending.publicId)).toBe(false);
    expect(related.some((r) => r.publicId === target.publicId)).toBe(false);
  });

  test('returns 404 (not 500 or leaked data) for pending, rejected, hidden, archived, and non-existent profiles', async () => {
    const [pending, rejected, hidden, archived] = await Alumni.create([
      { name: 'Pending', email: 'p@e.com', batch: '2022', department: 'Civil Engineering', status: 'pending' },
      { name: 'Rejected', email: 'r@e.com', batch: '2022', department: 'Civil Engineering', status: 'rejected' },
      { name: 'Hidden', email: 'h@e.com', batch: '2022', department: 'Civil Engineering', status: 'approved', visibilityStatus: 'HIDDEN' },
      { name: 'Archived', email: 'a@e.com', batch: '2022', department: 'Civil Engineering', status: 'approved', visibilityStatus: 'ARCHIVED' }
    ]);

    for (const restricted of [pending, rejected, hidden, archived]) {
      const byPublicId = await request(app).get(`/api/alumni/${restricted.publicId}`);
      expect(byPublicId.status).toBe(404);

      const byObjectId = await request(app).get(`/api/alumni/${restricted._id}`);
      expect(byObjectId.status).toBe(404);
    }

    const nonExistent = await request(app).get('/api/alumni/notfound99');
    expect(nonExistent.status).toBe(404);
  });
});
