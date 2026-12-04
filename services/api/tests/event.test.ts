import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { config } from '../src/config/index.js';
import { UserModel } from '../src/models/user.model.js';
import { BuildingModel } from '../src/models/building.model.js';
import { EntranceModel } from '../src/models/entrance.model.js';
import { EventModel } from '../src/models/event.model.js';
import {
  UserRole,
  LocationVerificationStatus,
  EventStatus,
  EventVisibility,
} from '@campusnav/shared';
import { signAccessToken } from '../src/utils/jwt.utils.js';

describe('Phase 5 Campus Events API & Domain Model Tests', () => {
  let mongoServer: MongoMemoryServer;
  const app = createApp();

  let adminToken: string;
  let studentToken: string;
  let verifiedBuildingId: string;
  let unverifiedBuildingId: string;
  let deprecatedBuildingId: string;

  beforeAll(async () => {
    const testMongoUri = 'mongodb://127.0.0.1:27017/campusnav_test';
    try {
      await connectDatabase(testMongoUri);
    } catch {
      mongoServer = await MongoMemoryServer.create();
      await connectDatabase(mongoServer.getUri());
    }
  }, 30000);

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await UserModel.deleteMany({});
    await BuildingModel.deleteMany({});
    await EntranceModel.deleteMany({});
    await EventModel.deleteMany({});

    // Seed Admin User
    const adminUser = await UserModel.create({
      email: 'admin@charusat.edu.in',
      passwordHash: 'hash',
      fullName: 'System Administrator',
      role: UserRole.ADMIN,
      isEmailVerified: true,
      accessibilityPreference: false,
    });
    adminToken = signAccessToken({
      userId: adminUser._id.toString(),
      email: adminUser.email,
      role: UserRole.ADMIN,
      isEmailVerified: true,
    });

    // Seed Student User
    const studentUser = await UserModel.create({
      email: 'student@charusat.edu.in',
      passwordHash: 'hash',
      fullName: 'Verified Student',
      role: UserRole.STUDENT,
      isEmailVerified: true,
      accessibilityPreference: false,
    });
    studentToken = signAccessToken({
      userId: studentUser._id.toString(),
      email: studentUser.email,
      role: UserRole.STUDENT,
      isEmailVerified: true,
    });

    // Seed Verified Campus Building with verified entrance
    verifiedBuildingId = 'bldg_cspit_verified';
    await BuildingModel.create({
      id: verifiedBuildingId,
      name: 'Chandubhai S Patel Institute of Technology',
      code: 'CSPIT',
      coordinates: [72.8202, 22.5902],
      exteriorEntranceIds: ['ent_cspit_main'],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    await EntranceModel.create({
      id: 'ent_cspit_main',
      buildingId: verifiedBuildingId,
      name: 'CSPIT Main Entrance',
      coordinates: [72.8201, 22.5901],
      isPedestrianAccessible: true,
      isAccessibilityCompatible: true,
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    // Seed Unverified Campus Building (no verified entrance)
    unverifiedBuildingId = 'bldg_depstar_unverified';
    await BuildingModel.create({
      id: unverifiedBuildingId,
      name: 'Devang Patel Institute of Advance Technology and Research',
      code: 'DEPSTAR',
      coordinates: [72.821, 22.591],
      exteriorEntranceIds: [],
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    // Seed Deprecated Campus Building
    deprecatedBuildingId = 'bldg_old_canteen_deprecated';
    await BuildingModel.create({
      id: deprecatedBuildingId,
      name: 'Old Campus Canteen',
      code: 'OLD_CANTEEN',
      coordinates: [72.822, 22.592],
      exteriorEntranceIds: [],
      verificationStatus: LocationVerificationStatus.DEPRECATED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });
  });

  it('1. Admin creates event with valid location and payload', async () => {
    const res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'CHARUSAT Annual TechFest 2026',
        description: 'National Level Technical Symposium and Hackathon.',
        organizer: 'CSPIT IEEE Student Branch',
        startAt: '2026-10-15T09:00:00.000Z',
        endAt: '2026-10-15T18:00:00.000Z',
        locationId: verifiedBuildingId,
        visibility: EventVisibility.PUBLIC,
        status: EventStatus.DRAFT,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toMatch(/^evt_/);
    expect(res.body.data.title).toBe('CHARUSAT Annual TechFest 2026');
    expect(res.body.data.locationId).toBe(verifiedBuildingId);
    expect(res.body.data.status).toBe(EventStatus.DRAFT);
    expect(res.body.data.navigationAvailable).toBe(true);
    expect(res.body.data.location.name).toBe('Chandubhai S Patel Institute of Technology');
  });

  it('2. Non-admin (Student) cannot create events (403 Forbidden)', async () => {
    const res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Student Unauthorized Event',
        description: 'Trying to create event without admin rights.',
        organizer: 'Student Club',
        startAt: '2026-10-15T09:00:00.000Z',
        endAt: '2026-10-15T18:00:00.000Z',
        locationId: verifiedBuildingId,
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('3. Guest without token cannot create events (401 Unauthorized)', async () => {
    const res = await request(app).post('/api/v1/events').send({
      title: 'Guest Event',
      description: 'Unauthorized creation attempt.',
      organizer: 'Guest',
      startAt: '2026-10-15T09:00:00.000Z',
      endAt: '2026-10-15T18:00:00.000Z',
      locationId: verifiedBuildingId,
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('4. Rejects event creation with non-existent locationId (400 Bad Request)', async () => {
    const res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Non-existent Location Event',
        description: 'Event with fake location ID.',
        organizer: 'Organizer',
        startAt: '2026-10-15T09:00:00.000Z',
        endAt: '2026-10-15T18:00:00.000Z',
        locationId: 'non_existent_bldg_999',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('does not exist');
  });

  it('5. Rejects event creation with deprecated locationId (400 Bad Request)', async () => {
    const res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Deprecated Venue Event',
        description: 'Event assigned to demolished or deprecated venue.',
        organizer: 'Organizer',
        startAt: '2026-10-15T09:00:00.000Z',
        endAt: '2026-10-15T18:00:00.000Z',
        locationId: deprecatedBuildingId,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('deprecated');
  });

  it('6. Rejects invalid date ranges where endAt <= startAt (400 Bad Request)', async () => {
    const res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Invalid Time Event',
        description: 'End time before start time.',
        organizer: 'Organizer',
        startAt: '2026-10-15T18:00:00.000Z',
        endAt: '2026-10-15T09:00:00.000Z',
        locationId: verifiedBuildingId,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('Invalid event creation payload');
  });

  it('7. Correctly derives navigationAvailable: false when event is assigned to unverified venue', async () => {
    const res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Unverified Venue Workshop',
        description: 'Workshop held at DEPSTAR unverified location.',
        organizer: 'DEPSTAR Department',
        startAt: '2026-11-01T10:00:00.000Z',
        endAt: '2026-11-01T16:00:00.000Z',
        locationId: unverifiedBuildingId,
        visibility: EventVisibility.PUBLIC,
        status: EventStatus.PUBLISHED,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.navigationAvailable).toBe(false);
  });

  it('8. Public/Guest GET /api/v1/events returns published public events only', async () => {
    // Seed 1 draft event, 1 published student-only event, and 1 published public event
    await EventModel.create({
      id: 'evt_draft_1',
      title: 'Draft Private Meeting',
      description: 'Draft not yet approved.',
      organizer: 'Dean Office',
      startAt: new Date('2026-10-20T10:00:00.000Z'),
      endAt: new Date('2026-10-20T12:00:00.000Z'),
      locationId: verifiedBuildingId,
      status: EventStatus.DRAFT,
      visibility: EventVisibility.PUBLIC,
      createdBy: 'admin-id',
      isActive: true,
    });

    await EventModel.create({
      id: 'evt_student_only_1',
      title: 'Student Senate Election Debate',
      description: 'Debate for enrolled students only.',
      organizer: 'Student Council',
      startAt: new Date('2026-10-21T10:00:00.000Z'),
      endAt: new Date('2026-10-21T12:00:00.000Z'),
      locationId: verifiedBuildingId,
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.STUDENTS_ONLY,
      createdBy: 'admin-id',
      isActive: true,
    });

    await EventModel.create({
      id: 'evt_public_pub_1',
      title: 'CHARUSAT Open Campus Day',
      description: 'Open to public visitors, prospective students and parents.',
      organizer: 'Admissions Office',
      startAt: new Date('2026-10-22T10:00:00.000Z'),
      endAt: new Date('2026-10-22T16:00:00.000Z'),
      locationId: verifiedBuildingId,
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.PUBLIC,
      createdBy: 'admin-id',
      isActive: true,
    });

    const res = await request(app).get('/api/v1/events');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].id).toBe('evt_public_pub_1');
  });

  it('9. Student GET /api/v1/events returns published public AND student-only events, but hides drafts', async () => {
    await EventModel.create({
      id: 'evt_draft_2',
      title: 'Draft Faculty Meeting',
      description: 'Internal draft.',
      organizer: 'Faculty',
      startAt: new Date('2026-10-20T10:00:00.000Z'),
      endAt: new Date('2026-10-20T12:00:00.000Z'),
      locationId: verifiedBuildingId,
      status: EventStatus.DRAFT,
      visibility: EventVisibility.PUBLIC,
      createdBy: 'admin-id',
      isActive: true,
    });

    await EventModel.create({
      id: 'evt_student_only_2',
      title: 'Internal Hackathon',
      description: 'Exclusive to CHARUSAT students.',
      organizer: 'Coding Club',
      startAt: new Date('2026-10-21T10:00:00.000Z'),
      endAt: new Date('2026-10-21T18:00:00.000Z'),
      locationId: verifiedBuildingId,
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.STUDENTS_ONLY,
      createdBy: 'admin-id',
      isActive: true,
    });

    await EventModel.create({
      id: 'evt_public_pub_2',
      title: 'Public Robotics Expo',
      description: 'Robotics showcase for all.',
      organizer: 'Robotics Club',
      startAt: new Date('2026-10-22T10:00:00.000Z'),
      endAt: new Date('2026-10-22T18:00:00.000Z'),
      locationId: verifiedBuildingId,
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.PUBLIC,
      createdBy: 'admin-id',
      isActive: true,
    });

    const res = await request(app)
      .get('/api/v1/events')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(2);
    const ids = res.body.data.map((e: any) => e.id);
    expect(ids).toContain('evt_student_only_2');
    expect(ids).toContain('evt_public_pub_2');
    expect(ids).not.toContain('evt_draft_2');
  });

  it('10. Admin GET /api/v1/events returns all events including drafts', async () => {
    await EventModel.create({
      id: 'evt_draft_3',
      title: 'Draft Admin Review',
      description: 'Admin review only.',
      organizer: 'Admin',
      startAt: new Date('2026-10-20T10:00:00.000Z'),
      endAt: new Date('2026-10-20T12:00:00.000Z'),
      locationId: verifiedBuildingId,
      status: EventStatus.DRAFT,
      visibility: EventVisibility.PUBLIC,
      createdBy: 'admin-id',
      isActive: true,
    });

    const res = await request(app)
      .get('/api/v1/events')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].id).toBe('evt_draft_3');
  });

  it('11. Admin publishes and unpublishes event via dedicated endpoints', async () => {
    const event = await EventModel.create({
      id: 'evt_publish_cycle',
      title: 'Convocation Ceremony',
      description: 'Annual convocation ceremony for graduating batch.',
      organizer: 'Registrar Office',
      startAt: new Date('2026-11-20T09:00:00.000Z'),
      endAt: new Date('2026-11-20T14:00:00.000Z'),
      locationId: verifiedBuildingId,
      status: EventStatus.DRAFT,
      visibility: EventVisibility.PUBLIC,
      createdBy: 'admin-id',
      isActive: true,
    });

    // Publish event
    const pubRes = await request(app)
      .post(`/api/v1/events/${event.id}/publish`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.status).toBe(EventStatus.PUBLISHED);

    // Unpublish event
    const unpubRes = await request(app)
      .post(`/api/v1/events/${event.id}/unpublish`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(unpubRes.status).toBe(200);
    expect(unpubRes.body.data.status).toBe(EventStatus.DRAFT);
  });

  it('12. Admin cancels event via dedicated endpoint', async () => {
    const event = await EventModel.create({
      id: 'evt_cancel_test',
      title: 'Cancelled Guest Lecture',
      description: 'Guest lecturer unavailable.',
      organizer: 'Department',
      startAt: new Date('2026-11-20T09:00:00.000Z'),
      endAt: new Date('2026-11-20T14:00:00.000Z'),
      locationId: verifiedBuildingId,
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.PUBLIC,
      createdBy: 'admin-id',
      isActive: true,
    });

    const cancelRes = await request(app)
      .post(`/api/v1/events/${event.id}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe(EventStatus.CANCELLED);
  });

  it('13. Admin deletes event without deleting underlying building or entrance data', async () => {
    const event = await EventModel.create({
      id: 'evt_to_delete',
      title: 'Event to Delete',
      description: 'Will be deleted.',
      organizer: 'Organizer',
      startAt: new Date('2026-11-20T09:00:00.000Z'),
      endAt: new Date('2026-11-20T14:00:00.000Z'),
      locationId: verifiedBuildingId,
      status: EventStatus.DRAFT,
      visibility: EventVisibility.PUBLIC,
      createdBy: 'admin-id',
      isActive: true,
    });

    const delRes = await request(app)
      .delete(`/api/v1/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(delRes.status).toBe(200);

    // Confirm event is gone
    const lookup = await EventModel.findOne({ id: event.id });
    expect(lookup).toBeNull();

    // Confirm building and entrance STILL EXIST
    const bldgCheck = await BuildingModel.findOne({ id: verifiedBuildingId });
    expect(bldgCheck).not.toBeNull();
    const entCheck = await EntranceModel.findOne({ id: 'ent_cspit_main' });
    expect(entCheck).not.toBeNull();
  });

  it('14. Search events by title or organizer', async () => {
    await EventModel.create({
      id: 'evt_search_1',
      title: 'AI and Robotics Workshop',
      description: 'Hands-on AI neural network lab.',
      organizer: 'Computer Engineering Department',
      startAt: new Date('2026-11-10T10:00:00.000Z'),
      endAt: new Date('2026-11-10T15:00:00.000Z'),
      locationId: verifiedBuildingId,
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.PUBLIC,
      createdBy: 'admin-id',
      isActive: true,
    });

    const searchRes = await request(app).get('/api/v1/events?search=Robotics');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.length).toBe(1);
    expect(searchRes.body.data[0].title).toBe('AI and Robotics Workshop');
  });

  it('15. Guest blocked with 403 Forbidden from viewing student-only event details by ID', async () => {
    const event = await EventModel.create({
      id: 'evt_student_secret',
      title: 'Student Secret Ballot',
      description: 'Confidential student meeting.',
      organizer: 'Student Council',
      startAt: new Date('2026-11-10T10:00:00.000Z'),
      endAt: new Date('2026-11-10T15:00:00.000Z'),
      locationId: verifiedBuildingId,
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.STUDENTS_ONLY,
      createdBy: 'admin-id',
      isActive: true,
    });

    const res = await request(app).get(`/api/v1/events/${event.id}`);
    expect(res.status).toBe(403);
    expect(res.body.error.message).toContain('restricted to authenticated CHARUSAT students');
  });

  it('16. Public event details retrieved successfully by ID', async () => {
    const event = await EventModel.create({
      id: 'evt_public_details',
      title: 'Public Science Fair',
      description: 'Exhibition of student science projects.',
      organizer: 'Science Faculty',
      startAt: new Date('2026-11-10T10:00:00.000Z'),
      endAt: new Date('2026-11-10T15:00:00.000Z'),
      locationId: verifiedBuildingId,
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.PUBLIC,
      createdBy: 'admin-id',
      isActive: true,
    });

    const res = await request(app).get(`/api/v1/events/${event.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe('evt_public_details');
    expect(res.body.data.location.code).toBe('CSPIT');
    expect(res.body.data.navigationAvailable).toBe(true);
  });
});
