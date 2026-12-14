const request = require('supertest');
const { connectTestDB, clearTestDB, closeTestDB } = require('../dbHelper');
const app = require('../../src/app');
const Alumni = require('../../src/models/Alumni');
const Institution = require('../../src/models/Institution');
const Department = require('../../src/models/Department');
const SuccessStory = require('../../src/models/SuccessStory');
const JobOpportunity = require('../../src/models/JobOpportunity');
const Event = require('../../src/models/Event');
const EventRegistration = require('../../src/models/EventRegistration');
const Announcement = require('../../src/models/Announcement');
const GalleryItem = require('../../src/models/GalleryItem');
const MentorshipRequest = require('../../src/models/MentorshipRequest');
const { seedInstitutions } = require('../../src/seeds/institutions');

describe('Phases 10-14 Content, Events, Mentorship & Home Payload Integration', () => {
  let sbp;
  let sbpCivil;

  beforeAll(async () => {
    await connectTestDB();
    await EventRegistration.init();
    await MentorshipRequest.init();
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

  test('Phase 10 & 11: excludes unpublished stories, private supportingDocumentUrl/submitterEmail, and expired opportunities', async () => {
    await Promise.all([
      SuccessStory.create({
        title: 'Selected as UPPSC Assistant Engineer',
        slug: 'uppsc-ae-selection',
        description: 'Secured top rank in UPPSC AE examination through consistent preparation.',
        category: 'UPPSC',
        alumniName: 'Vikram Singh',
        institutionId: sbp._id,
        submitterEmail: 'private.submitter@example.com',
        supportingDocumentUrl: 'https://private-docs.example.com/admit.pdf',
        approvalStatus: 'APPROVED',
        publicationStatus: 'PUBLISHED'
      }),
      SuccessStory.create({
        title: 'Pending Moderation Story',
        slug: 'pending-story',
        description: 'This story is still pending admin review and must not be publicly listed.',
        category: 'AWARDS',
        alumniName: 'Draft User',
        approvalStatus: 'PENDING',
        publicationStatus: 'DRAFT'
      }),
      JobOpportunity.create({
        title: 'Junior Civil Engineer Opening',
        slug: 'active-civil-opening',
        company: 'L&T',
        opportunityType: 'FULL_TIME',
        description: 'Site supervision and CAD drawings for metro rail project.',
        applicationDeadline: new Date(Date.now() + 7 * 86400000),
        applicationUrl: 'https://careers.lnt.example.com/123',
        postedByName: 'Alumnus',
        approvalStatus: 'APPROVED'
      }),
      JobOpportunity.create({
        title: 'Expired Opportunity',
        slug: 'expired-opening',
        company: 'Old Corp',
        opportunityType: 'INTERNSHIP',
        description: 'Should be excluded because applicationDeadline is in the past.',
        applicationDeadline: new Date(Date.now() - 2 * 86400000),
        applicationUrl: 'https://old.example.com/apply',
        postedByName: 'Alumnus',
        approvalStatus: 'APPROVED'
      })
    ]);

    const storiesRes = await request(app).get('/api/success-stories');
    expect(storiesRes.status).toBe(200);
    expect(storiesRes.body.data.length).toBe(1);
    expect(storiesRes.body.data[0].slug).toBe('uppsc-ae-selection');
    expect(storiesRes.body.data[0].supportingDocumentUrl).toBeUndefined();
    expect(storiesRes.body.data[0].submitterEmail).toBeUndefined();

    const oppsRes = await request(app).get('/api/opportunities');
    expect(oppsRes.status).toBe(200);
    expect(oppsRes.body.data.length).toBe(1);
    expect(oppsRes.body.data[0].slug).toBe('active-civil-opening');
  });

  test('Phase 12: enforces atomic event capacity on concurrent registrations and duplicate check', async () => {
    const event = await Event.create({
      title: 'Annual Tech Reunion',
      slug: 'annual-tech-reunion',
      description: 'Campus reunion and technical keynote sessions.',
      eventType: 'ALUMNI_MEET',
      startDate: new Date(Date.now() + 10 * 86400000),
      capacity: 2,
      registrationStatus: 'OPEN',
      publicationStatus: 'PUBLISHED'
    });

    // Fire 3 concurrent registrations for capacity = 2
    const results = await Promise.all([
      request(app).post(`/api/events/${event.slug}/register`).send({
        name: 'User One',
        email: 'user1@example.com',
        phone: '9811111111'
      }),
      request(app).post(`/api/events/${event.slug}/register`).send({
        name: 'User Two',
        email: 'user2@example.com',
        phone: '9822222222'
      }),
      request(app).post(`/api/events/${event.slug}/register`).send({
        name: 'User Three',
        email: 'user3@example.com',
        phone: '9833333333'
      })
    ]);

    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 201, 409]);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.registeredCount).toBe(2);

    // Cancel one registration -> seat opens -> rejected user can now register
    const firstSuccessIdx = results.findIndex((r) => r.status === 201);
    const rejectedIdx = results.findIndex((r) => r.status === 409);
    const cancelRes = await request(app)
      .post(`/api/events/${event.slug}/cancel`)
      .send({
        email: `user${firstSuccessIdx + 1}@example.com`,
        cancellationToken: results[firstSuccessIdx].body.data.cancellationToken
      });
    expect(cancelRes.status).toBe(200);

    const retryThird = await request(app).post(`/api/events/${event.slug}/register`).send({
      name: `User ${rejectedIdx + 1}`,
      email: `user${rejectedIdx + 1}@example.com`,
      phone: `98${rejectedIdx + 1}${rejectedIdx + 1}111111`
    });
    expect(retryThird.status).toBe(201);
  });

  test('Phase 13 & 14: enforces mentorship safeguards and returns /api/home payload', async () => {
    const mentor = await Alumni.create({
      name: 'Mentor Anjali',
      email: 'mentor.anjali@example.com',
      normalizedEmail: 'mentor.anjali@example.com',
      phone: '+919844444444',
      institutionId: sbp._id,
      departmentId: sbpCivil._id,
      department: sbpCivil.name,
      batch: '2017',
      availableForMentorship: true,
      mentorshipTopics: ['CAREER_GUIDANCE'],
      mentorshipPreferences: { maxActiveRequests: 1, isPaused: false },
      status: 'approved',
      approvalStatus: 'APPROVED',
      visibilityStatus: 'PUBLISHED'
    });

    const pausedMentor = await Alumni.create({
      name: 'Paused Mentor',
      email: 'paused.mentor@example.com',
      phone: '+919855555555',
      institutionId: sbp._id,
      departmentId: sbpCivil._id,
      department: sbpCivil.name,
      batch: '2016',
      availableForMentorship: true,
      mentorshipPreferences: { maxActiveRequests: 3, isPaused: true },
      status: 'approved',
      approvalStatus: 'APPROVED',
      visibilityStatus: 'PUBLISHED'
    });

    // Self-request blocked
    const selfReq = await request(app).post('/api/mentorship/requests').send({
      mentorAlumniId: mentor._id,
      requesterName: 'Anjali',
      requesterEmail: 'mentor.anjali@example.com',
      requesterType: 'ALUMNI',
      topic: 'CAREER_GUIDANCE',
      message: 'Testing self request rejection.'
    });
    expect(selfReq.status).toBe(400);

    // Paused mentor blocked
    const pausedReq = await request(app).post('/api/mentorship/requests').send({
      mentorAlumniId: pausedMentor._id,
      requesterName: 'Student A',
      requesterEmail: 'studenta@example.com',
      requesterType: 'STUDENT',
      topic: 'CAREER_GUIDANCE',
      message: 'Seeking advice from paused mentor.'
    });
    expect(pausedReq.status).toBe(400);

    // First valid request succeeds
    const validReq = await request(app).post('/api/mentorship/requests').send({
      mentorAlumniId: mentor._id,
      requesterName: 'Student A',
      requesterEmail: 'studenta@example.com',
      requesterType: 'STUDENT',
      topic: 'CAREER_GUIDANCE',
      message: 'Please advise on PSU exam preparation strategy.'
    });
    expect(validReq.status).toBe(201);

    // Duplicate active request by same student blocked
    const dupReq = await request(app).post('/api/mentorship/requests').send({
      mentorAlumniId: mentor._id,
      requesterName: 'Student A',
      requesterEmail: 'studenta@example.com',
      requesterType: 'STUDENT',
      topic: 'CAREER_GUIDANCE',
      message: 'Sending duplicate request.'
    });
    expect(dupReq.status).toBe(409);

    // Different student blocked by maxActiveRequests = 1
    const capReq = await request(app).post('/api/mentorship/requests').send({
      mentorAlumniId: mentor._id,
      requesterName: 'Student B',
      requesterEmail: 'studentb@example.com',
      requesterType: 'STUDENT',
      topic: 'CAREER_GUIDANCE',
      message: 'Second student request exceeding capacity.'
    });
    expect(capReq.status).toBe(409);

    // Phase 14 /api/home payload check
    await Announcement.create({
      title: 'Convocation Registration Open',
      description: 'Annual diploma convocation notice.',
      publicationStatus: 'PUBLISHED'
    });
    await GalleryItem.create({
      title: 'Main Block',
      category: 'campus',
      imageUrl: 'https://example.com/campus.jpg',
      publicationStatus: 'PUBLISHED'
    });

    const homeRes = await request(app).get('/api/home');
    expect(homeRes.status).toBe(200);
    expect(homeRes.body.data.institutions.length).toBeGreaterThanOrEqual(2);
    expect(homeRes.body.data.counts.mentorsAvailable).toBe(2);
    expect(homeRes.body.data.announcements.length).toBe(1);
    expect(homeRes.body.data.gallery.length).toBe(1);
  });
});
