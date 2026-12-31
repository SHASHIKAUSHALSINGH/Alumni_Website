const jwt = require('jsonwebtoken');
const request = require('supertest');
const { connectTestDB, clearTestDB, closeTestDB } = require('../dbHelper');
const app = require('../../src/app');
const Admin = require('../../src/models/Admin');
const Alumni = require('../../src/models/Alumni');
const { seedInstitutions } = require('../../src/seeds/institutions');

describe('Public & Admin Statistics Consistency (1.12, Open Question 4, Phase 20)', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    await seedInstitutions();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  test('public homepage count matches public directory count and normalizes cities, employers, and departments', async () => {
    await Alumni.create([
      {
        name: 'Alum 1',
        email: 'a1@example.com',
        batch: '2022',
        department: 'Civil Engineering',
        company: 'DeHaat',
        location: 'Gurugram, India',
        status: 'approved'
      },
      {
        name: 'Alum 2',
        email: 'a2@example.com',
        batch: '2023',
        department: 'Civil Engg', // alias of Civil Engineering -> still 1 unique department
        company: '  dehaat  ', // normalized duplicate -> still 1 unique employer
        location: '  GURUGRAM ', // normalized duplicate -> still 1 unique city
        status: 'approved'
      },
      {
        name: 'Alum 3',
        email: 'a3@example.com',
        batch: '2024',
        department: 'Mechanical Engineering',
        company: 'N/A', // ignorable placeholder -> excluded
        location: '-', // ignorable placeholder -> excluded
        status: 'approved'
      },
      {
        name: 'Alum 4 Private Fields',
        email: 'a4@example.com',
        batch: '2021',
        department: 'Electrical Engineering',
        company: 'Secret Employer',
        location: 'Secret City',
        privacySettings: {
          showCurrentCompany: false,
          showLocation: false
        },
        status: 'approved'
      },
      {
        name: 'Hidden Alum',
        email: 'hidden@example.com',
        batch: '2021',
        department: 'Electronics Engineering',
        company: 'UPPCL',
        location: 'Lucknow',
        status: 'approved',
        visibilityStatus: 'HIDDEN'
      },
      {
        name: 'Pending Alum',
        email: 'pending@example.com',
        batch: '2025',
        department: 'Civil Engineering',
        company: 'L&T',
        location: 'Noida',
        status: 'pending'
      }
    ]);

    const [statsRes, dirRes] = await Promise.all([
      request(app).get('/api/alumni/stats'),
      request(app).get('/api/alumni')
    ]);

    expect(statsRes.status).toBe(200);
    expect(dirRes.status).toBe(200);

    const { summary, totalAlumni } = statsRes.body.data;
    expect(summary.publishedAlumni).toBe(4);
    expect(totalAlumni).toBe(4);
    expect(summary.publishedAlumni).toBe(dirRes.body.pagination.total);

    expect(summary.activeInstitutions).toBe(2);
    expect(summary.departments).toBe(3); // Civil, Mechanical, Electrical
    expect(summary.cities).toBe(1); // Only 'gurugram' (placeholders & private location excluded)
    expect(summary.employers).toBe(1); // Only 'dehaat' (placeholders & private company excluded)
    expect(summary.employers).toBe(dirRes.body.filters.companies.length);
  });

  test('unifies employer count semantics between homepage stats and directory filters across trailing punctuation and currentCompany', async () => {
    await Alumni.create([
      {
        name: 'Punct 1',
        email: 'p1@example.com',
        batch: '2022',
        department: 'Civil Engineering',
        company: 'JSW Steel Ltd.',
        status: 'approved'
      },
      {
        name: 'Punct 2',
        email: 'p2@example.com',
        batch: '2021',
        department: 'Civil Engineering',
        currentCompany: 'JSW Steel Ltd',
        status: 'approved'
      },
      {
        name: 'Punct 3',
        email: 'p3@example.com',
        batch: '2020',
        department: 'Electrical Engineering',
        currentCompany: 'Welspun Enterprises Ltd.',
        status: 'approved'
      },
      {
        name: 'Rejected Leakage Check',
        email: 'rej@example.com',
        batch: '2022',
        department: 'Civil Engineering',
        company: 'Secret Rejected Org',
        status: 'approved',
        approvalStatus: 'REJECTED'
      }
    ]);

    const [statsRes, dirRes, filterRes] = await Promise.all([
      request(app).get('/api/alumni/stats'),
      request(app).get('/api/alumni'),
      request(app).get('/api/alumni?company=JSW%20Steel%20Ltd')
    ]);

    expect(statsRes.body.data.summary.employers).toBe(2);
    expect(dirRes.body.filters.companies).toHaveLength(2);
    expect(statsRes.body.data.summary.publishedAlumni).toBe(3);
    expect(dirRes.body.pagination.total).toBe(3);
    // Filtering by normalized company matches both punctuation variants
    expect(filterRes.body.pagination.total).toBe(2);
  });

  test('batchStats accounts for all >10 historical batches without truncating older records', async () => {
    // Create 14 approved alumni across 14 distinct graduation years (2014..2027)
    const docs = Array.from({ length: 14 }, (_, idx) => ({
      name: `Batch ${2014 + idx} Grad`,
      email: `grad${2014 + idx}@example.com`,
      batch: String(2014 + idx),
      department: 'Civil Engineering',
      status: 'approved'
    }));
    await Alumni.create(docs);

    const publicStats = await request(app).get('/api/alumni/stats');
    expect(publicStats.status).toBe(200);
    expect(publicStats.body.data.batchStats).toHaveLength(14);
    const publicBatchSum = publicStats.body.data.batchStats.reduce((s, b) => s + b.count, 0);
    expect(publicBatchSum).toBe(14);

    // Also verify admin stats batchStats total matches totalApproved
    const admin = await Admin.create({
      username: 'statsadmin',
      email: 'statsadmin@example.com',
      password: 'Password123!',
      role: 'super_admin'
    });
    const token = jwt.sign({ id: admin._id, role: admin.role }, process.env.JWT_SECRET);

    const adminStats = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(adminStats.status).toBe(200);
    expect(adminStats.body.data.batchStats).toHaveLength(14);
    const adminBatchSum = adminStats.body.data.batchStats.reduce((s, b) => s + b.count, 0);
    expect(adminBatchSum).toBe(adminStats.body.data.totalApproved);
  });
});
