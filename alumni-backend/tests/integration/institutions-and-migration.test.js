const request = require('supertest');
const mongoose = require('mongoose');
const { connectTestDB, clearTestDB, closeTestDB } = require('../dbHelper');
const app = require('../../src/app');
const Institution = require('../../src/models/Institution');
const Department = require('../../src/models/Department');
const Alumni = require('../../src/models/Alumni');
const { seedInstitutions } = require('../../src/seeds/institutions');
const { runPhase1Migration } = require('../../src/scripts/migrate-phase1');
const { runInstitutionalDataMigration } = require('../../src/scripts/migrate-institutional-data');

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
    expect(institutions[0].institutionCode).toBe('4411');
    expect(institutions[0].establishedYear).toBe(1963);
    expect(institutions[0].principalDetails.name).toBe('Mr. Sunil Kumar Sonkar (S. K. Sonkar)');
    expect(institutions[0].publishedSeatIntake).toEqual({ total: 328, regular: 300, lateral: 28 });

    expect(institutions[1].slug).toBe('gp-bhilihili');
    expect(institutions[1].institutionCode).toBe('4448');
    expect(institutions[1].establishedYear).toBe(2010);
    expect(institutions[1].postalCode).toBe(''); // PIN 276123 is unverified
    expect(institutions[1].principalDetails.name).toBe('Dr. Shinjini Yadav');
    expect(institutions[1].publishedSeatIntake).toEqual({ total: 246, regular: 225, lateral: 21 });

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

    // Drone tech has unconfirmed intake (never hardcoded 30), preserves slug & registration
    const drone = sbpDepts.find((d) => d.slug === 'drone-technology');
    expect(drone.admissionStatus).toBe('UNCONFIRMED');
    expect(drone.intake).toBeNull();
    expect(drone.totalIntake).toBeNull();
    expect(drone.isAvailableForRegistration).toBe(true);

    // SBP Civil HOD is not confirmed; Bhilihili Electronics HOD is Dr. Shinjini Yadav
    const sbpCivil = sbpDepts.find((d) => d.slug === 'civil');
    expect(sbpCivil.hodConfirmationStatus).toBe('NOT_CONFIRMED');
    expect(sbpCivil.faculty.map((f) => f.name)).toEqual([
      'Nirbhay Pratap Vishwakarma',
      'Randheer Chauhan'
    ]);
    const bhElectronics = bhilihiliDepts.find((d) => d.slug === 'electronics');
    expect(bhElectronics.hodConfirmationStatus).toBe('CONFIRMED');
    expect(bhElectronics.headOfDepartment.name).toBe('Dr. Shinjini Yadav');
    expect(bhElectronics.introducedYear).toBe(2023);
  });

  test('campus and department APIs isolate faculty, facilities, and alumni counts strictly per campus', async () => {
    await seedInstitutions();
    const sbp = await Institution.findOne({ slug: 'sbp-azamgarh' });
    const bhilihili = await Institution.findOne({ slug: 'gp-bhilihili' });
    const sbpCivil = await Department.findOne({ institutionId: sbp._id, slug: 'civil' });
    const bhCivil = await Department.findOne({ institutionId: bhilihili._id, slug: 'civil' });

    await Alumni.create([
      {
        name: 'SBP Civil Approved',
        email: 'sbpcivil@example.com',
        batch: '2022',
        institutionId: sbp._id,
        departmentId: sbpCivil._id,
        department: 'Civil Engineering',
        status: 'approved'
      },
      {
        name: 'SBP Civil Pending',
        email: 'sbppending@example.com',
        batch: '2023',
        institutionId: sbp._id,
        departmentId: sbpCivil._id,
        department: 'Civil Engineering',
        status: 'pending'
      },
      {
        name: 'Bhilihili Civil Hidden',
        email: 'bhhidden@example.com',
        batch: '2023',
        institutionId: bhilihili._id,
        departmentId: bhCivil._id,
        department: 'Civil Engineering',
        status: 'approved',
        visibilityStatus: 'HIDDEN'
      },
      {
        name: 'Legacy Unassigned Civil',
        email: 'legacy@example.com',
        batch: '2021',
        institutionId: null,
        departmentId: null,
        department: 'Civil Engineering',
        status: 'approved'
      }
    ]);

    const bhDetail = await request(app).get('/api/institutions/gp-bhilihili/departments/civil');
    expect(bhDetail.status).toBe(200);
    expect(bhDetail.body.data.institution.institutionCode).toBe('4448');
    expect(bhDetail.body.data.department.faculty.map((f) => f.name)).toEqual([
      'Yashwant Kumar',
      'Ajeet Kumar Sonkar',
      'Rajnish Kumar Mishra'
    ]);
    expect(bhDetail.body.data.siblingDepartments.map((d) => d.slug).sort()).toEqual([
      'civil',
      'electrical',
      'electronics'
    ]);
    // Hidden + unassigned legacy records must NOT inflate GP Bhilihili's count
    expect(bhDetail.body.data.metrics.publishedAlumniCount).toBe(0);
    expect(bhDetail.body.data.metrics.unassignedDepartmentAlumniCount).toBe(1);

    const sbpDetail = await request(app).get('/api/institutions/sbp-azamgarh/departments/civil');
    expect(sbpDetail.status).toBe(200);
    expect(sbpDetail.body.data.metrics.publishedAlumniCount).toBe(1);
    expect(sbpDetail.body.data.department.faculty.map((f) => f.name)).toEqual([
      'Nirbhay Pratap Vishwakarma',
      'Randheer Chauhan'
    ]);

    const bhInst = await request(app).get('/api/institutions/gp-bhilihili');
    expect(bhInst.status).toBe(200);
    expect(bhInst.body.data.metrics.publishedAlumniCount).toBe(0);
    expect(bhInst.body.data.metrics.unassignedLegacyAlumniCount).toBe(1);
  });

  test('institutional data migration dry-run reports diffs without writes, fixes stale codes on apply while preserving IDs, and is idempotent', async () => {
    await seedInstitutions();
    const sbpBefore = await Institution.findOne({ slug: 'sbp-azamgarh' });
    const bhBefore = await Institution.findOne({ slug: 'gp-bhilihili' });
    const droneBefore = await Department.findOne({ institutionId: sbpBefore._id, slug: 'drone-technology' });

    // Simulate stale legacy DB values
    await Institution.updateOne(
      { _id: sbpBefore._id },
      { $set: { institutionCode: 'BTEUP-4402', principalDetails: { name: '' } } }
    );
    await Institution.updateOne(
      { _id: bhBefore._id },
      { $set: { institutionCode: 'BTEUP-4911', postalCode: '276123' } }
    );
    await Department.updateOne(
      { _id: droneBefore._id },
      { $set: { intake: 30, admissionStatus: 'ACTIVE' } }
    );

    const dryRun = await runInstitutionalDataMigration({ apply: false });
    expect(dryRun.mode).toBe('dry-run');
    expect(dryRun.summary.zeroWritesPerformed).toBe(true);
    expect(dryRun.summary.institutionsPlanned).toBe(2);
    expect(dryRun.summary.departmentsPlanned).toBe(1);

    // DB remains untouched after dry-run
    const stillStale = await Institution.findById(sbpBefore._id);
    expect(stillStale.institutionCode).toBe('BTEUP-4402');

    // Apply fixes records while preserving _id and slug
    const applied = await runInstitutionalDataMigration({ apply: true });
    expect(applied.mode).toBe('apply');
    expect(applied.summary.institutionsModified).toBe(2);
    expect(applied.summary.departmentsModified).toBe(1);

    const sbpAfter = await Institution.findById(sbpBefore._id);
    expect(sbpAfter.slug).toBe('sbp-azamgarh');
    expect(sbpAfter.institutionCode).toBe('4411');
    expect(sbpAfter.principalDetails.name).toBe('Mr. Sunil Kumar Sonkar (S. K. Sonkar)');

    const bhAfter = await Institution.findById(bhBefore._id);
    expect(bhAfter.institutionCode).toBe('4448');
    expect(bhAfter.postalCode).toBe('');

    const droneAfter = await Department.findById(droneBefore._id);
    expect(droneAfter.intake).toBeNull();
    expect(droneAfter.admissionStatus).toBe('UNCONFIRMED');

    // Second apply is idempotent (0 changes)
    const secondApply = await runInstitutionalDataMigration({ apply: true });
    expect(secondApply.summary.institutionsModified).toBe(0);
    expect(secondApply.summary.departmentsModified).toBe(0);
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
