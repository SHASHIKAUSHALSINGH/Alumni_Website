const jwt = require('jsonwebtoken');
const request = require('supertest');
const { connectTestDB, clearTestDB, closeTestDB } = require('../dbHelper');
const app = require('../../src/app');
const Admin = require('../../src/models/Admin');
const Institution = require('../../src/models/Institution');
const ContactEnquiry = require('../../src/models/ContactEnquiry');
const { seedInstitutions } = require('../../src/seeds/institutions');

describe('Contact Enquiries & Website Social Settings API (1.6, 1.10)', () => {
  let adminToken;
  let sbp;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    await seedInstitutions();
    sbp = await Institution.findOne({ slug: 'sbp-azamgarh' });

    const admin = await Admin.create({
      username: 'testadmin',
      email: 'admin@example.com',
      password: 'Password123!',
      role: 'super_admin'
    });

    adminToken = jwt.sign(
      { id: admin._id, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    delete process.env.ENABLE_RATE_LIMIT_IN_TEST;
    await closeTestDB();
  });

  test('POST /api/contact validates, stores enquiry, and makes it accessible to authorized admins', async () => {
    const invalidRes = await request(app)
      .post('/api/contact')
      .send({ name: 'A', email: 'bad', category: 'INVALID', subject: 'Hi', message: 'short' });
    expect(invalidRes.status).toBe(400);

    const createRes = await request(app)
      .post('/api/contact')
      .send({
        institutionId: String(sbp._id),
        name: 'Ramesh Yadav',
        email: 'ramesh@example.com',
        countryCode: '+91',
        phone: '98765 43210',
        category: 'ALUMNI_REGISTRATION',
        subject: 'Help with alumni verification',
        message: 'I graduated from Civil Engineering in 2018 and need verification assistance.'
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);

    // Admin endpoint requires authentication
    const unauthList = await request(app).get('/api/admin/enquiries');
    expect(unauthList.status).toBe(401);

    const adminList = await request(app)
      .get('/api/admin/enquiries')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminList.status).toBe(200);
    expect(adminList.body.data).toHaveLength(1);
    expect(adminList.body.data[0].phone).toBe('+919876543210');
    expect(adminList.body.data[0].status).toBe('NEW');
    expect(adminList.body.data[0].institutionId.slug).toBe('sbp-azamgarh');

    // Update enquiry status
    const enquiryId = adminList.body.data[0]._id;
    const statusRes = await request(app)
      .put(`/api/admin/enquiries/${enquiryId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'RESOLVED' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe('RESOLVED');
  });

  test('POST /api/contact drops honeypot spam and enforces rate limiting (1.6)', async () => {
    const honeypotRes = await request(app)
      .post('/api/contact')
      .send({
        name: 'Bot',
        email: 'bot@example.com',
        category: 'GENERAL',
        subject: 'Spam subject',
        message: 'Spam message body with link',
        website: 'https://spambot.invalid'
      });
    expect(honeypotRes.status).toBe(200);
    expect(await ContactEnquiry.countDocuments()).toBe(0);

    // Verify rate limiter blocks >5 contact submissions per hour from one IP
    process.env.ENABLE_RATE_LIMIT_IN_TEST = 'true';
    try {
      let lastStatus = 201;
      for (let i = 0; i < 6; i += 1) {
        const res = await request(app)
          .post('/api/contact')
          .send({
            name: `User ${i}`,
            email: `user${i}@example.com`,
            category: 'GENERAL',
            subject: 'General enquiry subject',
            message: 'Checking alumni office timings for certificate verification.'
          });
        lastStatus = res.status;
      }
      expect(lastStatus).toBe(429);
    } finally {
      delete process.env.ENABLE_RATE_LIMIT_IN_TEST;
    }
  });

  test('WebsiteSettings manages validated HTTPS social media links and hides unconfigured placeholders (1.10)', async () => {
    const initialPublic = await request(app).get('/api/settings/public');
    expect(initialPublic.status).toBe(200);
    expect(initialPublic.body.data.socialLinks).toEqual({
      facebook: '',
      twitter: '',
      linkedin: '',
      instagram: '',
      youtube: ''
    });

    // Reject '#' or non-HTTPS URLs
    const badSettings = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        socialLinks: {
          facebook: '#',
          linkedin: 'javascript:alert(1)'
        }
      });
    expect(badSettings.status).toBe(400);

    // Save valid HTTPS URLs
    const goodSettings = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        socialLinks: {
          linkedin: 'https://www.linkedin.com/school/sbp-gp-azamgarh',
          twitter: 'https://x.com/sbpgpazamgarh',
          facebook: '',
          instagram: '',
          youtube: ''
        }
      });
    expect(goodSettings.status).toBe(200);

    const updatedPublic = await request(app).get('/api/settings/public');
    expect(updatedPublic.status).toBe(200);
    expect(updatedPublic.body.data.socialLinks.linkedin).toBe(
      'https://www.linkedin.com/school/sbp-gp-azamgarh'
    );
    expect(updatedPublic.body.data.socialLinks.facebook).toBe('');
  });
});
