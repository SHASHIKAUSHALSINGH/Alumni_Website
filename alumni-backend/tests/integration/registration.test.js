const request = require('supertest');
const { connectTestDB, clearTestDB, closeTestDB } = require('../dbHelper');
const app = require('../../src/app');
const Institution = require('../../src/models/Institution');
const Department = require('../../src/models/Department');
const Alumni = require('../../src/models/Alumni');
const { seedInstitutions } = require('../../src/seeds/institutions');

describe('POST /api/alumni/submit - Registration workflow (1.1, 1.2, 1.7, 1.11)', () => {
  let sbp;
  let bhilihili;
  let sbpCivil;
  let sbpMech;
  let bhilihiliCivil;

  beforeAll(async () => {
    await connectTestDB();
    await Alumni.init();
    await Institution.init();
    await Department.init();
  });

  beforeEach(async () => {
    await clearTestDB();
    await seedInstitutions();
    sbp = await Institution.findOne({ slug: 'sbp-azamgarh' });
    bhilihili = await Institution.findOne({ slug: 'gp-bhilihili' });
    sbpCivil = await Department.findOne({ institutionId: sbp._id, slug: 'civil' });
    sbpMech = await Department.findOne({ institutionId: sbp._id, slug: 'mechanical' });
    bhilihiliCivil = await Department.findOne({ institutionId: bhilihili._id, slug: 'civil' });
  });

  afterAll(async () => {
    await closeTestDB();
  });

  test('creates pending registration with valid institution, department, optional employment, and normalized +91 phone', async () => {
    const res = await request(app)
      .post('/api/alumni/submit')
      .send({
        firstName: 'Rahul',
        lastName: 'Verma',
        email: 'rahul.verma@example.com',
        countryCode: '+91',
        phone: '98765 43210',
        institutionId: String(sbp._id),
        departmentId: String(sbpCivil._id),
        batch: '2023',
        bio: 'Civil diploma graduate pursuing higher studies'
        // No currentRole / currentCompany — unemployed or student alumni allowed!
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.publicId).toMatch(/^[a-z0-9]{10}$/);

    const saved = await Alumni.findById(res.body.data.id);
    expect(saved.name).toBe('Rahul Verma');
    expect(saved.phone).toBe('+919876543210');
    expect(String(saved.institutionId)).toBe(String(sbp._id));
    expect(String(saved.departmentId)).toBe(String(sbpCivil._id));
    expect(saved.department).toBe('Civil Engineering');
    expect(saved.biography).toBe('Civil diploma graduate pursuing higher studies');
    expect(saved.status).toBe('pending');
  });

  test('supports historical departments that are inactive for new admissions but available for alumni registration (1.2)', async () => {
    const historicalDept = await Department.create({
      institutionId: sbp._id,
      name: 'Textile Technology',
      shortName: 'TT',
      slug: 'textile-technology',
      isActive: false,
      isAvailableForRegistration: true
    });

    const res = await request(app)
      .post('/api/alumni/submit')
      .send({
        firstName: 'Anil',
        lastName: 'Kumar',
        email: 'anil.kumar@example.com',
        institutionId: String(sbp._id),
        departmentId: String(historicalDept._id),
        batch: '1998'
      });

    expect(res.status).toBe(201);
    const saved = await Alumni.findById(res.body.data.id);
    expect(saved.department).toBe('Textile Technology');
  });

  test('rejects mismatched institutionId and departmentId combination (1.2 / Phase 20)', async () => {
    // sbpMech belongs to SBP, NOT Bhilihili!
    const res = await request(app)
      .post('/api/alumni/submit')
      .send({
        firstName: 'Priya',
        lastName: 'Singh',
        email: 'priya@example.com',
        institutionId: String(bhilihili._id),
        departmentId: String(sbpMech._id),
        batch: '2022'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await Alumni.countDocuments()).toBe(0);
  });

  test('rejects academic years before institution establishment or in the future (1.7 / Phase 20)', async () => {
    // Bhilihili was established in 2010 -> 2005 must fail
    const tooEarly = await request(app)
      .post('/api/alumni/submit')
      .send({
        firstName: 'Amit',
        lastName: 'Yadav',
        email: 'amit@example.com',
        institutionId: String(bhilihili._id),
        departmentId: String(bhilihiliCivil._id),
        batch: '2005'
      });
    expect(tooEarly.status).toBe(400);

    // Future graduation year -> must fail for graduated alumni registration
    const futureYear = String(new Date().getFullYear() + 2);
    const tooLate = await request(app)
      .post('/api/alumni/submit')
      .send({
        firstName: 'Amit',
        lastName: 'Yadav',
        email: 'amit2@example.com',
        institutionId: String(sbp._id),
        departmentId: String(sbpCivil._id),
        batch: futureYear
      });
    expect(tooLate.status).toBe(400);
    expect(await Alumni.countDocuments()).toBe(0);
  });

  test('validates Indian mobile numbers while preserving international phone numbers and optional empty phone (1.11)', async () => {
    const badIndian = await request(app)
      .post('/api/alumni/submit')
      .send({
        firstName: 'Bad',
        lastName: 'Phone',
        email: 'badphone@example.com',
        countryCode: '+91',
        phone: '12345',
        institutionId: String(sbp._id),
        departmentId: String(sbpCivil._id),
        batch: '2020'
      });
    expect(badIndian.status).toBe(400);

    const intlOk = await request(app)
      .post('/api/alumni/submit')
      .send({
        firstName: 'NRI',
        lastName: 'Alumni',
        email: 'nri@example.com',
        countryCode: '+1',
        phone: '415 555 2671',
        institutionId: String(sbp._id),
        departmentId: String(sbpCivil._id),
        batch: '2015'
      });
    expect(intlOk.status).toBe(201);
    const saved = await Alumni.findById(intlOk.body.data.id);
    expect(saved.phone).toBe('+14155552671');
  });

  test('enforces idempotency on repeated or concurrent submissionKey and returns 409 on duplicate email (1.1 / Phase 20)', async () => {
    const payload = {
      firstName: 'Suresh',
      lastName: 'Maurya',
      email: 'suresh@example.com',
      institutionId: String(sbp._id),
      departmentId: String(sbpCivil._id),
      batch: '2021',
      submissionKey: 'client-uuid-12345'
    };

    // Fire 5 concurrent identical submissions (simulating rapid clicks / retries)
    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app).post('/api/alumni/submit').send(payload)
      )
    );

    const statuses = responses.map((r) => r.status);
    expect(statuses.every((s) => s === 201 || s === 200)).toBe(true);
    expect(await Alumni.countDocuments()).toBe(1);

    // Different submissionKey with the same email -> 409 Conflict
    const dupEmail = await request(app)
      .post('/api/alumni/submit')
      .send({
        ...payload,
        submissionKey: 'different-uuid-99999'
      });
    expect(dupEmail.status).toBe(409);
    expect(await Alumni.countDocuments()).toBe(1);
  });
});
