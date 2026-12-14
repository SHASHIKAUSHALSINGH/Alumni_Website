const jwt = require('jsonwebtoken');
const request = require('supertest');
const { connectTestDB, clearTestDB, closeTestDB } = require('../dbHelper');
const app = require('../../src/app');
const Admin = require('../../src/models/Admin');
const Alumni = require('../../src/models/Alumni');
const Institution = require('../../src/models/Institution');
const Department = require('../../src/models/Department');
const { seedInstitutions } = require('../../src/seeds/institutions');

describe('Phase 8 Staged Bulk Import/Export & Phase 9 Analytics', () => {
  let superToken;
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

    const superAdmin = await Admin.create({
      username: 'importadmin',
      email: 'importadmin@example.com',
      password: 'Password123!',
      role: 'SUPER_ADMIN'
    });
    superToken = jwt.sign({ id: superAdmin._id, role: 'SUPER_ADMIN' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  });

  afterAll(async () => {
    await closeTestDB();
  });

  test('Phase 8: preview/commit validates rows, rejects in-file & DB duplicates without overwrite, supports retry idempotency, and neutralizes formula injection on export', async () => {
    // Existing DB alumnus whose email should NOT be overwritten
    await Alumni.create({
      name: 'Existing Preserved Alumnus',
      email: 'existing.db@example.com',
      phone: '+919900001111',
      institutionId: sbp._id,
      departmentId: sbpCivil._id,
      department: sbpCivil.name,
      batch: '2018',
      company: 'Original Company Name',
      status: 'approved',
      approvalStatus: 'APPROVED'
    });

    const csvContent = [
      'Full Name,Email,Mobile No.,Passout Year,Branch,Institution,Company,Current Designation',
      // Valid row 1 (also includes formula payload in Company to test CSV export sanitization later)
      'Priya Sharma,priya.new@example.com,9810000001,2021,Civil Engineering,sbp-azamgarh,=CMD|calc,Junior Engineer',
      // In-file duplicate of row 1
      'Priya Duplicate,priya.new@example.com,9810000002,2021,Civil Engineering,sbp-azamgarh,TCS,Engineer',
      // Existing DB duplicate (must skip & preserve Original Company Name)
      'Overwrite Attempt,existing.db@example.com,9900001111,2018,Civil Engineering,sbp-azamgarh,Hijacked Corp,Manager',
      // Invalid missing required email/year
      'Invalid Row,,9810000003,badyear,Unknown Dept,sbp-azamgarh,Infosys,Intern'
    ].join('\n');

    const csvBuffer = Buffer.from(csvContent, 'utf8');

    // 1. Staged Preview
    const previewRes = await request(app)
      .post('/api/admin/import/preview')
      .set('Authorization', `Bearer ${superToken}`)
      .attach('file', csvBuffer, 'alumni-import.csv');

    expect(previewRes.status).toBe(200);
    expect(previewRes.body.data.summary.totalRows).toBe(4);
    expect(previewRes.body.data.summary.validCount).toBe(1);
    expect(previewRes.body.data.summary.duplicateInFileCount).toBe(1);
    expect(previewRes.body.data.summary.duplicateInDbCount).toBe(1);
    expect(previewRes.body.data.summary.invalidCount).toBe(1);

    // 2. Staged Commit
    const commitRes = await request(app)
      .post('/api/admin/import/commit')
      .set('Authorization', `Bearer ${superToken}`)
      .attach('file', csvBuffer, 'alumni-import.csv');

    expect(commitRes.status).toBe(200);
    expect(commitRes.body.data.insertedCount).toBe(1);
    expect(commitRes.body.data.skippedDuplicateCount).toBe(2);

    // Confirm existing DB record was NOT overwritten
    const preserved = await Alumni.findOne({ email: 'existing.db@example.com' });
    expect(preserved.company).toBe('Original Company Name');

    // 3. Idempotent retry of same file inserts 0 rows
    const retryRes = await request(app)
      .post('/api/admin/import/commit')
      .set('Authorization', `Bearer ${superToken}`)
      .attach('file', csvBuffer, 'alumni-import.csv');
    expect(retryRes.status).toBe(200);
    expect(retryRes.body.data.insertedCount).toBe(0);

    // 4. Import History recorded
    const historyRes = await request(app)
      .get('/api/admin/import/history')
      .set('Authorization', `Bearer ${superToken}`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.length).toBe(2);

    // 5. CSV Export neutralizes formula injection (=CMD|calc -> '=CMD|calc)
    await Alumni.updateOne(
      { email: 'priya.new@example.com' },
      { $set: { company: '=CMD|calc', currentCompany: '=CMD|calc' } }
    );
    const exportRes = await request(app)
      .get('/api/admin/export?format=csv')
      .set('Authorization', `Bearer ${superToken}`);
    expect(exportRes.status).toBe(200);
    expect(exportRes.text).toContain("'=CMD|calc");
    expect(exportRes.text).toContain("'+919810000001");
    expect(exportRes.text).not.toMatch(/(^|,)"?=CMD\|calc/);
  });

  test('Phase 9: analytics returns accurate totals and full graduation year distribution across >10 batches without truncation', async () => {
    const years = Array.from({ length: 13 }, (_, idx) => String(2011 + idx));
    await Promise.all(
      years.map((yr, idx) =>
        Alumni.create({
          name: `Batch Alumnus ${yr}`,
          email: `batch${yr}@example.com`,
          phone: `+9198200000${String(idx).padStart(2, '0')}`,
          institutionId: sbp._id,
          departmentId: sbpCivil._id,
          department: sbpCivil.name,
          batch: yr,
          company: idx % 2 === 0 ? 'BHEL' : 'DeHaat',
          employmentSector: idx % 2 === 0 ? 'PSU' : 'PRIVATE',
          location: 'Lucknow',
          availableForMentorship: idx === 0,
          status: 'approved',
          approvalStatus: 'APPROVED'
        })
      )
    );

    const analyticsRes = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${superToken}`);

    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.summary.approvedCount).toBe(13);
    expect(analyticsRes.body.data.summary.mentorshipAvailable).toBe(1);
    expect(analyticsRes.body.data.graduationYearDistribution.length).toBe(13);
    expect(analyticsRes.body.data.topEmployers.length).toBeGreaterThanOrEqual(2);
    expect(analyticsRes.body.data.cityDistribution[0].city).toBe('Lucknow');
  });
});
