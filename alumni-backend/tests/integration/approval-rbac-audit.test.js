const jwt = require('jsonwebtoken');
const request = require('supertest');
const { connectTestDB, clearTestDB, closeTestDB } = require('../dbHelper');
const app = require('../../src/app');
const Admin = require('../../src/models/Admin');
const Alumni = require('../../src/models/Alumni');
const Institution = require('../../src/models/Institution');
const Department = require('../../src/models/Department');
const ActivityLog = require('../../src/models/ActivityLog');
const { seedInstitutions } = require('../../src/seeds/institutions');

describe('Phase 6 Approval State Machine, Phase 16 RBAC & Phase 19 Audit Trail', () => {
  let superToken;
  let instAdminToken;
  let editorToken;
  let sbp;
  let sdgp;
  let sbpCivil;
  let sdgpCivil;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    await seedInstitutions();

    sbp = await Institution.findOne({ slug: 'sbp-azamgarh' });
    sdgp = await Institution.findOne({ slug: 'gp-bhilihili' });
    sbpCivil = await Department.findOne({ institutionId: sbp._id, slug: 'civil' });
    sdgpCivil = await Department.findOne({ institutionId: sdgp._id, slug: 'civil' });

    const [superAdmin, instAdmin, editor] = await Promise.all([
      Admin.create({
        username: 'superadmin',
        email: 'super@example.com',
        password: 'Password123!',
        role: 'SUPER_ADMIN'
      }),
      Admin.create({
        username: 'sbpadmin',
        email: 'sbpadmin@example.com',
        password: 'Password123!',
        role: 'INSTITUTION_ADMIN',
        assignedInstitutionIds: [sbp._id]
      }),
      Admin.create({
        username: 'contenteditor',
        email: 'editor@example.com',
        password: 'Password123!',
        role: 'CONTENT_EDITOR',
        assignedInstitutionIds: [sbp._id]
      })
    ]);

    superToken = jwt.sign({ id: superAdmin._id, role: 'SUPER_ADMIN' }, process.env.JWT_SECRET, { expiresIn: '1h' });
    instAdminToken = jwt.sign({ id: instAdmin._id, role: 'INSTITUTION_ADMIN' }, process.env.JWT_SECRET, { expiresIn: '1h' });
    editorToken = jwt.sign({ id: editor._id, role: 'CONTENT_EDITOR' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  });

  afterAll(async () => {
    await closeTestDB();
  });

  test('Phase 6: enforces valid transitions, reason requirements, expectedStatus 409 conflict, and correction resubmission', async () => {
    const alumni = await Alumni.create({
      name: 'Rohan Verma',
      email: 'rohan.verma@example.com',
      phone: '+919876543210',
      institutionId: sbp._id,
      departmentId: sbpCivil._id,
      department: sbpCivil.name,
      batch: '2021',
      status: 'pending',
      approvalStatus: 'PENDING'
    });

    // Missing reason for CORRECTION_REQUIRED must fail with 400
    const missingReason = await request(app)
      .put(`/api/admin/alumni/${alumni._id}/review`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ toStatus: 'CORRECTION_REQUIRED', expectedStatus: 'PENDING' });
    expect(missingReason.status).toBe(400);

    // Move PENDING -> UNDER_REVIEW
    const underReview = await request(app)
      .put(`/api/admin/alumni/${alumni._id}/review`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ toStatus: 'UNDER_REVIEW', expectedStatus: 'PENDING' });
    expect(underReview.status).toBe(200);
    expect(underReview.body.data.approvalStatus).toBe('UNDER_REVIEW');

    // Invalid transition directly from UNDER_REVIEW -> PENDING must fail (400)
    const invalidTransition = await request(app)
      .put(`/api/admin/alumni/${alumni._id}/review`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ toStatus: 'PENDING' });
    expect(invalidTransition.status).toBe(400);

    // Optimistic concurrency conflict (stale expectedStatus = PENDING -> 409)
    const conflictRes = await request(app)
      .put(`/api/admin/alumni/${alumni._id}/review`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ toStatus: 'APPROVED', expectedStatus: 'PENDING' });
    expect(conflictRes.status).toBe(409);

    // Request correction with valid reason
    const correctionRes = await request(app)
      .put(`/api/admin/alumni/${alumni._id}/review`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        toStatus: 'CORRECTION_REQUIRED',
        reason: 'Please update your current company name.',
        expectedStatus: 'UNDER_REVIEW'
      });
    expect(correctionRes.status).toBe(200);
    expect(correctionRes.body.data.approvalStatus).toBe('CORRECTION_REQUIRED');

    // Resubmit correction with token from DB
    const withToken = await Alumni.findById(alumni._id).select('+correctionToken');
    const resubmit = await request(app)
      .post('/api/alumni/resubmit-correction')
      .send({
        email: 'rohan.verma@example.com',
        correctionToken: withToken.correctionToken,
        currentCompany: 'L&T Infrastructure'
      });
    expect(resubmit.status).toBe(200);
    expect(resubmit.body.data.approvalStatus).toBe('PENDING');

    // Approve now -> should succeed & emit Audit log
    const approveRes = await request(app)
      .put(`/api/admin/alumni/${alumni._id}/review`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ toStatus: 'APPROVED', expectedStatus: 'PENDING' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.approvalStatus).toBe('APPROVED');
    expect(approveRes.body.data.status).toBe('approved');
  });

  test('Phase 16 RBAC: scopes INSTITUTION_ADMIN to assigned campus and restricts CONTENT_EDITOR', async () => {
    const sdgpAlumnus = await Alumni.create({
      name: 'Neha Yadav',
      email: 'neha.sdgp@example.com',
      phone: '+919876500001',
      institutionId: sdgp._id,
      departmentId: sdgpCivil._id,
      department: sdgpCivil.name,
      batch: '2020',
      status: 'pending',
      approvalStatus: 'PENDING'
    });

    // INSTITUTION_ADMIN assigned to SBP tries to approve SDGP alumni -> 403 Forbidden
    const crossCampusApprove = await request(app)
      .put(`/api/admin/alumni/${sdgpAlumnus._id}/review`)
      .set('Authorization', `Bearer ${instAdminToken}`)
      .send({ toStatus: 'APPROVED' });
    expect(crossCampusApprove.status).toBe(403);

    // INSTITUTION_ADMIN cannot list admin users (SUPER_ADMIN only -> 403)
    const usersRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${instAdminToken}`);
    expect(usersRes.status).toBe(403);

    // CONTENT_EDITOR cannot review alumni or inspect alumni roster -> 403
    const editorReview = await request(app)
      .put(`/api/admin/alumni/${sdgpAlumnus._id}/review`)
      .set('Authorization', `Bearer ${editorToken}`)
      .send({ toStatus: 'APPROVED' });
    expect(editorReview.status).toBe(403);
  });

  test('Phase 19: prevents mass-assignment on PUT, records ActivityLogs, and soft-archives on DELETE', async () => {
    const alumnus = await Alumni.create({
      name: 'Amit Patel',
      email: 'amit.patel@example.com',
      phone: '+919811122334',
      institutionId: sbp._id,
      departmentId: sbpCivil._id,
      department: sbpCivil.name,
      batch: '2019',
      status: 'pending',
      approvalStatus: 'PENDING',
      visibilityStatus: 'PUBLISHED'
    });

    // Attempt mass-assignment tampering via update allowlist
    const updateRes = await request(app)
      .put(`/api/admin/${alumnus._id}`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        role: 'Senior Engineer',
        status: 'approved',
        approvalStatus: 'APPROVED',
        publicId: 'hijacked999'
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.role).toBe('Senior Engineer');
    expect(updateRes.body.data.status).toBe('pending');
    expect(updateRes.body.data.approvalStatus).toBe('PENDING');

    // Soft archive via DELETE preserves DB record with ARCHIVED status
    const delRes = await request(app)
      .delete(`/api/admin/${alumnus._id}`)
      .set('Authorization', `Bearer ${superToken}`);
    expect(delRes.status).toBe(200);

    const archivedDoc = await Alumni.findById(alumnus._id);
    expect(archivedDoc).not.toBeNull();
    expect(archivedDoc.visibilityStatus).toBe('ARCHIVED');

    // Verify ActivityLog endpoint captured actions
    const logsCount = await ActivityLog.countDocuments();
    expect(logsCount).toBeGreaterThanOrEqual(2);
    const logsRes = await request(app)
      .get('/api/admin/activity-logs')
      .set('Authorization', `Bearer ${superToken}`);
    expect(logsRes.status).toBe(200);
    expect(Array.isArray(logsRes.body.data)).toBe(true);
    expect(logsRes.body.data.length).toBeGreaterThanOrEqual(2);
  });

  test('Edit-and-Approve enhancements: clearPhoto, published duplicate detection, and legacy pending transition', async () => {
    // Existing published alumnus
    const published = await Alumni.create({
      name: 'Abhishek Kumar',
      email: 'abhishek.published@example.com',
      phone: '+919876543219',
      institutionId: sbp._id,
      departmentId: sbpCivil._id,
      department: sbpCivil.name,
      batch: '2020',
      status: 'approved',
      approvalStatus: 'APPROVED',
      visibilityStatus: 'PUBLISHED'
    });

    // Legacy pending document (missing approvalStatus field, matching phone, with bad photo)
    const legacyPending = await Alumni.create({
      name: 'Abhishek Dup',
      email: 'abhishek.dup@example.com',
      phone: '9876543219',
      institutionId: sbp._id,
      departmentId: sbpCivil._id,
      department: sbpCivil.name,
      batch: '2020',
      profilePhoto: 'https://example.com/bad-photo.jpg',
      photo: 'https://example.com/bad-photo.jpg',
      photoUrl: 'https://example.com/bad-photo.jpg',
      status: 'pending'
    });
    // Explicitly unset approvalStatus to simulate pre-migration legacy MongoDB document
    await Alumni.collection.updateOne(
      { _id: legacyPending._id },
      { $unset: { approvalStatus: '' } }
    );

    // 1. Duplicate check detects the already-published alumnus by last-10-digit phone
    const dupRes = await request(app)
      .get(`/api/admin/alumni/${legacyPending._id}/duplicates`)
      .set('Authorization', `Bearer ${superToken}`);
    expect(dupRes.status).toBe(200);
    expect(dupRes.body.data.matches.length).toBe(1);
    expect(String(dupRes.body.data.matches[0]._id)).toBe(String(published._id));
    expect(dupRes.body.data.matches[0].approvalStatus).toBe('APPROVED');
    expect(dupRes.body.data.matches[0].matchedOn).toContain('phone');

    // 2. clearPhoto removes inappropriate photo fields
    const clearRes = await request(app)
      .put(`/api/admin/alumni/${legacyPending._id}`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ clearPhoto: true, name: 'Abhishek Cleaned' });
    expect(clearRes.status).toBe(200);
    expect(clearRes.body.data.name).toBe('Abhishek Cleaned');
    expect(clearRes.body.data.profilePhoto).toBe('');
    expect(clearRes.body.data.photo).toBe('');
    expect(clearRes.body.data.photoUrl).toBe('');

    // 3. Legacy document without approvalStatus transitions cleanly with expectedStatus: PENDING
    const rejectRes = await request(app)
      .put(`/api/admin/alumni/${legacyPending._id}/review`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        toStatus: 'REJECTED',
        expectedStatus: 'PENDING',
        reason: 'Duplicate registration record'
      });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.approvalStatus).toBe('REJECTED');
  });
});
