const request = require('supertest');
const mongoose = require('mongoose');
const { connectTestDB, clearTestDB, closeTestDB } = require('../dbHelper');
const app = require('../../src/app');
const Institution = require('../../src/models/Institution');
const Department = require('../../src/models/Department');
const Alumni = require('../../src/models/Alumni');
const { seedInstitutions } = require('../../src/seeds/institutions');
const { runPhase1Migration } = require('../../src/scripts/migrate-phase1');

describe('Institutions, Departments, and Phase 1 Migration', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  test('seeds the two Azamgarh polytechnics and their departments idempotently', async () => {
    await seedInstitutions();
    await seedInstitutions(); // second run must be a no-op upsert

    const institutions = await Institution.find({}).sort({ establishedYear: 1 });
    expect(institutions).toHaveLength(2);
    expect(institutions[0].slug).toBe('sbp-azamgarh');
    expect(institutions[0].establishedYear).toBe(1963);
    expect(institutions[1].slug).toBe('gp-bhilihili');
    expect(institutions[1].establishedYear).toBe(2010);

    const sbpDepts = await Department.find({ institutionId: institutions[0]._id });
    const bhilihiliDepts = await Department.find({ institutionId: institutions[1]._id });

    expect(sbpDepts.map((d) => d.slug).sort()).toEqual([
      'civil',
      'drone-technology',
      'electrical',
      'electronics',
      'mechanical'
    ]);
    expect(bhilihiliDepts.map((d) => d.slug).sort()).toEqual([
      'civil',
      'electrical',
      'electronics'
    ]);
  });

  test('GET /api/institutions and department endpoints resolve valid pairs and 404 invalid pairs (1.2, 1.9)', async () => {
    await seedInstitutions();

    const listRes = await request(app).get('/api/institutions');
    expect(listRes.status).toBe(200);
    expect(listRes.body.success).toBe(true);
    expect(listRes.body.data).toHaveLength(2);

    const sbpRes = await request(app).get('/api/institutions/sbp-azamgarh');
    expect(sbpRes.status).toBe(200);
    expect(sbpRes.body.data.slug).toBe('sbp-azamgarh');

    const missingInst = await request(app).get('/api/institutions/unknown-campus');
    expect(missingInst.status).toBe(404);

    const bhilihiliDeptsRes = await request(app)
      .get('/api/institutions/gp-bhilihili/departments?forRegistration=true');
    expect(bhilihiliDeptsRes.status).toBe(200);
    expect(bhilihiliDeptsRes.body.data.map((d) => d.slug).sort()).toEqual([
      'civil',
      'electrical',
      'electronics'
    ]);

    // Valid pair: SBP Mechanical
    const validPair = await request(app)
      .get('/api/institutions/sbp-azamgarh/departments/mechanical');
    expect(validPair.status).toBe(200);
    expect(validPair.body.data.department.slug).toBe('mechanical');
    expect(validPair.body.data.institution.slug).toBe('sbp-azamgarh');

    // Invalid pair: Bhilihili Mechanical -> 404
    const invalidPair = await request(app)
      .get('/api/institutions/gp-bhilihili/departments/mechanical');
    expect(invalidPair.status).toBe(404);
  });

  test('Alumni model generates publicId, syncs bio/biography, and preserves legacy fields', async () => {
    const doc = await Alumni.create({
      name: 'Shashi Kaushal Singh',
      email: 'Shashi@Example.com',
      batch: '2022',
      department: 'Civil Engineering',
      bio: 'Building software systems'
    });

    expect(doc.publicId).toMatch(/^[a-z0-9]{10}$/);
    expect(doc.normalizedEmail).toBe('shashi@example.com');
    expect(doc.biography).toBe('Building software systems');
    expect(doc.bio).toBe('Building software systems');
    expect(doc.fullName).toBe('Shashi Kaushal Singh');
    expect(doc.passoutYear).toBe(2022);
  });

  test('Phase 1 migration supports dry-run without mutations, maps unambiguous institutions, leaves ambiguous unassigned, and is idempotent (2.5)', async () => {
    await seedInstitutions();
    const sbp = await Institution.findOne({ slug: 'sbp-azamgarh' });
    const sbpMech = await Department.findOne({ institutionId: sbp._id, slug: 'mechanical' });

    // Insert raw legacy documents directly via collection to simulate pre-migration records without publicId
    const rawCol = mongoose.connection.collection('alumnis');
    await rawCol.insertMany([
      {
        name: 'Mech Grad',
        email: 'mech@example.com',
        phone: '9876543210',
        batch: '2021',
        passoutYear: 2021,
        department: 'Mechanical Engineering',
        status: 'approved'
      },
      {
        name: 'Civil Grad Ambiguous',
        email: 'civil@example.com',
        phone: '9876543210', // duplicate phone to test duplicate report
        batch: '2022',
        passoutYear: 2022,
        department: 'Civil Engg',
        status: 'approved'
      },
      {
        name: 'Future Batch & Unmapped Dept',
        email: 'future@example.com',
        phone: '',
        batch: '2027',
        passoutYear: 2027,
        department: 'Physics',
        status: 'approved'
      }
    ]);

    // 1. Dry-run must NOT mutate the database
    const dryReport = await runPhase1Migration({ apply: false });
    expect(dryReport.mode).toBe('dry-run');
    expect(dryReport.summary.totalBefore).toBe(3);
    expect(dryReport.summary.publicIdsToGenerate).toBe(3);
    expect(dryReport.summary.unambiguousInstitutionMapped).toBe(1);
    expect(dryReport.missingInstitution.length).toBe(2);
    expect(dryReport.unmappedDepartments).toEqual([
      expect.objectContaining({ department: 'Physics' })
    ]);
    expect(dryReport.invalidOrFutureYears).toEqual([
      expect.objectContaining({ batch: '2027' })
    ]);
    expect(dryReport.potentialDuplicates.phones.length).toBe(1);
    expect(dryReport.missingContact.length).toBe(1);

    const untouched = await rawCol.findOne({ email: 'mech@example.com' });
    expect(untouched.publicId).toBeUndefined();
    expect(untouched.institutionId).toBeUndefined();

    // 2. Apply mode writes additive fields safely and preserves count & legacy values
    const applyReport = await runPhase1Migration({ apply: true });
    expect(applyReport.mode).toBe('apply');
    expect(applyReport.summary.totalBefore).toBe(3);
    expect(applyReport.summary.totalAfter).toBe(3);
    expect(applyReport.summary.modifiedCount).toBe(3);

    const migratedMech = await Alumni.findOne({ email: 'mech@example.com' });
    expect(migratedMech.publicId).toMatch(/^[a-z0-9]{10}$/);
    expect(String(migratedMech.institutionId)).toBe(String(sbp._id));
    expect(String(migratedMech.departmentId)).toBe(String(sbpMech._id));
    expect(migratedMech.department).toBe('Mechanical Engineering');
    expect(migratedMech.status).toBe('approved');

    const migratedCivil = await Alumni.findOne({ email: 'civil@example.com' });
    expect(migratedCivil.publicId).toMatch(/^[a-z0-9]{10}$/);
    expect(migratedCivil.institutionId).toBeNull();
    expect(migratedCivil.departmentId).toBeNull();
    expect(migratedCivil.department).toBe('Civil Engg'); // legacy string never overwritten

    // 3. Second apply is idempotent (0 changes)
    const secondApply = await runPhase1Migration({ apply: true });
    expect(secondApply.summary.modifiedCount).toBe(0);
    expect(secondApply.summary.totalAfter).toBe(3);
  });
});
