import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { config } from '../src/config/index.js';
import { FacilityModel } from '../src/models/facility.model.js';
import { BuildingModel } from '../src/models/building.model.js';
import { EntranceModel } from '../src/models/entrance.model.js';
import { UserModel } from '../src/models/user.model.js';
import {
  UserRole,
  FacilityCategory,
  FacilityCapabilityStatus,
  LocationVerificationStatus,
} from '@campusnav/shared';
import { signAccessToken } from '../src/utils/jwt.utils.js';

describe('Campus Facilities & Directory API (/api/v1/directory)', () => {
  let mongoServer: MongoMemoryServer;
  const app = createApp();

  let adminToken: string;
  let managerToken: string;
  let studentToken: string;
  let surveyorToken: string;

  const MOCK_ADMIN_USER = {
    id: 'usr-admin-1',
    email: 'admin@charusat.ac.in',
    fullName: 'Admin User',
    role: UserRole.ADMIN,
    isEmailVerified: true,
  };

  const MOCK_MANAGER_USER = {
    id: 'usr-mgr-1',
    email: 'manager@charusat.ac.in',
    fullName: 'Campus Manager',
    role: UserRole.CAMPUS_MANAGER,
    isEmailVerified: true,
  };

  const MOCK_STUDENT_USER = {
    id: 'usr-student-1',
    email: 'student@charusat.edu.in',
    fullName: 'Student User',
    role: UserRole.STUDENT,
    isEmailVerified: true,
  };

  const MOCK_SURVEYOR_USER = {
    id: 'usr-surveyor-1',
    email: 'surveyor@charusat.edu.in',
    fullName: 'Campus Surveyor',
    role: UserRole.CAMPUS_SURVEYOR,
    isEmailVerified: true,
  };

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());

    adminToken = signAccessToken({
      userId: MOCK_ADMIN_USER.id,
      email: MOCK_ADMIN_USER.email,
      role: MOCK_ADMIN_USER.role,
      isEmailVerified: true,
    });

    managerToken = signAccessToken({
      userId: MOCK_MANAGER_USER.id,
      email: MOCK_MANAGER_USER.email,
      role: MOCK_MANAGER_USER.role,
      isEmailVerified: true,
    });

    studentToken = signAccessToken({
      userId: MOCK_STUDENT_USER.id,
      email: MOCK_STUDENT_USER.email,
      role: MOCK_STUDENT_USER.role,
      isEmailVerified: true,
    });

    surveyorToken = signAccessToken({
      userId: MOCK_SURVEYOR_USER.id,
      email: MOCK_SURVEYOR_USER.email,
      role: MOCK_SURVEYOR_USER.role,
      isEmailVerified: true,
    });
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await FacilityModel.deleteMany({});
    await BuildingModel.deleteMany({});
    await EntranceModel.deleteMany({});
    await UserModel.deleteMany({});

    // Seed Verified Building with Verified Entrance
    await BuildingModel.create({
      id: 'bldg-cspit-001',
      name: 'Chandubhai S Patel Institute of Technology',
      code: 'CSPIT',
      description: 'Engineering institute building.',
      coordinates: [72.8205, 22.5996],
      exteriorEntranceIds: ['ent-cspit-main'],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    await EntranceModel.create({
      id: 'ent-cspit-main',
      buildingId: 'bldg-cspit-001',
      name: 'Main Portico Entrance',
      coordinates: [72.8206, 22.5997],
      isPedestrianAccessible: true,
      isAccessibilityCompatible: true,
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    // Seed Unverified Building (no verified entrance)
    await BuildingModel.create({
      id: 'bldg-depstar-001',
      name: 'Devang Patel Institute of Advance Technology and Research',
      code: 'DEPSTAR',
      description: 'Advanced computing building.',
      coordinates: [72.822, 22.601],
      exteriorEntranceIds: [],
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    // Seed Facilities
    await FacilityModel.create([
      {
        id: 'fac-cspit-ce-lab',
        name: 'Computer Engineering Department & AI Lab',
        shortName: 'CE & AI Lab',
        code: 'CE-AI-LAB',
        category: FacilityCategory.LAB,
        description: 'Advanced AI and GPU computing laboratory for computer engineering students.',
        departments: ['Computer Science & Engineering', 'Artificial Intelligence'],
        facilities: ['High-Performance GPU Cluster', 'Workstations', 'Seminar Hall'],
        amenities: ['Wi-Fi', 'Air Conditioning', 'Projector Screen'],
        contactInfo: {
          email: 'ce.cspit@charusat.ac.in',
          phone: '+91 2697 265111',
          officeHours: '09:00 - 17:00 (Mon-Fri)',
        },
        textualGuidance: 'Located on the 2nd Floor, West Wing of CSPIT Building.',
        buildingId: 'bldg-cspit-001',
        source: 'SYNTHETIC_TEST_FIXTURE',
        verificationStatus: LocationVerificationStatus.VERIFIED,
        isActive: true,
      },
      {
        id: 'fac-central-lib',
        name: 'Knowledge Resource Centre (Central Library)',
        shortName: 'Central Library',
        code: 'KRC-LIB',
        category: FacilityCategory.LIBRARY,
        description:
          'Multi-story central library with extensive digital and physical book collections.',
        departments: ['Library Administration'],
        facilities: ['Reading Room', 'Digital Archive', 'Stack Area'],
        amenities: ['Wi-Fi', 'Silent Study Cubicles', 'Restrooms', 'Water Cooler'],
        contactInfo: {
          email: 'library@charusat.ac.in',
        },
        textualGuidance: 'Ground Floor and 1st Floor.',
        buildingId: 'bldg-depstar-001', // Linked to unverified building
        source: 'SYNTHETIC_TEST_FIXTURE',
        verificationStatus: LocationVerificationStatus.UNVERIFIED,
        isActive: true,
      },
      {
        id: 'fac-campus-canteen',
        name: 'University Food Court & Student Canteen',
        shortName: 'Campus Canteen',
        code: 'FOOD-COURT',
        category: FacilityCategory.CANTEEN,
        description: 'Main dining area serving vegetarian meals, beverages, and snacks.',
        departments: [],
        facilities: ['Dining Hall', 'Beverage Counter'],
        amenities: ['Outdoor Seating', 'Digital Payments', 'Drinking Water'],
        textualGuidance: 'Adjacent to sports ground.',
        source: 'SYNTHETIC_TEST_FIXTURE',
        verificationStatus: LocationVerificationStatus.UNVERIFIED,
        isActive: true,
      },
    ]);
  });

  describe('GET /api/v1/directory', () => {
    it('should list all active facilities for guest users with envelope', async () => {
      const res = await request(app).get('/api/v1/directory');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.total).toBe(3);
      expect(res.body.data.items.length).toBe(3);
      expect(res.body.data.page).toBe(1);
    });

    it('should correctly evaluate navigationAvailable strictly on verified building and entrance', async () => {
      const res = await request(app).get('/api/v1/directory');
      expect(res.status).toBe(200);

      const ceLab = res.body.data.items.find((i: { id: string }) => i.id === 'fac-cspit-ce-lab');
      const library = res.body.data.items.find((i: { id: string }) => i.id === 'fac-central-lib');
      const canteen = res.body.data.items.find(
        (i: { id: string }) => i.id === 'fac-campus-canteen',
      );

      // CE Lab is linked to verified CSPIT building with verified entrance -> navigationAvailable: true
      expect(ceLab.navigationAvailable).toBe(true);
      expect(ceLab.building).toBeDefined();
      expect(ceLab.building.name).toBe('Chandubhai S Patel Institute of Technology');

      // Library is linked to unverified DEPSTAR building -> navigationAvailable: false
      expect(library.navigationAvailable).toBe(false);

      // Canteen has no buildingId -> navigationAvailable: false
      expect(canteen.navigationAvailable).toBe(false);
      expect(canteen.building).toBeNull();
    });

    it('should search facilities by query text matching name, code, or facilities', async () => {
      const res = await request(app).get('/api/v1/directory?q=GPU');
      expect(res.status).toBe(200);
      expect(res.body.data.total).toBe(1);
      expect(res.body.data.items[0].id).toBe('fac-cspit-ce-lab');
    });

    it('should filter facilities by category', async () => {
      const res = await request(app).get('/api/v1/directory?category=LIBRARY');
      expect(res.status).toBe(200);
      expect(res.body.data.total).toBe(1);
      expect(res.body.data.items[0].id).toBe('fac-central-lib');
    });

    it('should filter facilities by buildingId', async () => {
      const res = await request(app).get('/api/v1/directory?buildingId=bldg-cspit-001');
      expect(res.status).toBe(200);
      expect(res.body.data.total).toBe(1);
      expect(res.body.data.items[0].id).toBe('fac-cspit-ce-lab');
    });

    it('should paginate results properly', async () => {
      const res = await request(app).get('/api/v1/directory?page=1&limit=2');
      expect(res.status).toBe(200);
      expect(res.body.data.items.length).toBe(2);
      expect(res.body.data.total).toBe(3);
      expect(res.body.data.totalPages).toBe(2);
    });
  });

  describe('GET /api/v1/directory/:id', () => {
    it('should retrieve a single facility by ID', async () => {
      const res = await request(app).get('/api/v1/directory/fac-cspit-ce-lab');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe('fac-cspit-ce-lab');
      expect(res.body.data.name).toBe('Computer Engineering Department & AI Lab');
      expect(res.body.data.navigationAvailable).toBe(true);
    });

    it('should return 404 for non-existent facility ID', async () => {
      const res = await request(app).get('/api/v1/directory/fac-non-existent');
      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/v1/directory', () => {
    const newFacilityPayload = {
      name: 'CHARUSAT Sports Complex & Gymnasium',
      shortName: 'Sports Complex',
      code: 'SPORT-01',
      category: FacilityCategory.SPORTS,
      description: 'Indoor badminton courts, table tennis, and modern gym facility.',
      amenities: ['Locker Rooms', 'Showers', 'First Aid Station'],
      facilities: ['Badminton Court', 'Gymnasium', 'Yoga Hall'],
      buildingId: 'bldg-cspit-001',
      source: 'SYNTHETIC_TEST_FIXTURE',
    };

    it('should reject unauthenticated creation requests with 401', async () => {
      const res = await request(app).post('/api/v1/directory').send(newFacilityPayload);
      expect(res.status).toBe(401);
    });

    it('should reject student creation requests with 403', async () => {
      const res = await request(app)
        .post('/api/v1/directory')
        .set('Authorization', `Bearer ${studentToken}`)
        .send(newFacilityPayload);
      expect(res.status).toBe(403);
    });

    it('should reject surveyor creation requests with 403', async () => {
      const res = await request(app)
        .post('/api/v1/directory')
        .set('Authorization', `Bearer ${surveyorToken}`)
        .send(newFacilityPayload);
      expect(res.status).toBe(403);
    });

    it('should allow CAMPUS_MANAGER to create a facility', async () => {
      const res = await request(app)
        .post('/api/v1/directory')
        .set('Authorization', `Bearer ${managerToken}`)
        .send(newFacilityPayload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('CHARUSAT Sports Complex & Gymnasium');
      expect(res.body.data.category).toBe(FacilityCategory.SPORTS);
      expect(res.body.data.navigationAvailable).toBe(true);
    });

    it('should allow ADMIN to create a facility', async () => {
      const res = await request(app)
        .post('/api/v1/directory')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newFacilityPayload);

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe('CHARUSAT Sports Complex & Gymnasium');
    });

    it('should reject creation if buildingId does not exist in database', async () => {
      const invalidPayload = {
        ...newFacilityPayload,
        buildingId: 'bldg-does-not-exist',
      };

      const res = await request(app)
        .post('/api/v1/directory')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidPayload);

      expect(res.status).toBe(400);
    });
  });

  describe('PATCH /api/v1/directory/:id', () => {
    it('should reject student update requests with 403', async () => {
      const res = await request(app)
        .patch('/api/v1/directory/fac-cspit-ce-lab')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ description: 'Hacked description' });

      expect(res.status).toBe(403);
    });

    it('should allow ADMIN to update facility metadata', async () => {
      const res = await request(app)
        .patch('/api/v1/directory/fac-cspit-ce-lab')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          description: 'Updated description for the AI & CE Lab.',
          amenities: ['Wi-Fi', 'High-speed Internet', 'Robotics Kit'],
        });

      expect(res.status).toBe(200);
      expect(res.body.data.description).toBe('Updated description for the AI & CE Lab.');
      expect(res.body.data.amenities).toContain('Robotics Kit');
    });
  });

  describe('DELETE /api/v1/directory/:id', () => {
    it('should reject student deletion requests with 403', async () => {
      const res = await request(app)
        .delete('/api/v1/directory/fac-campus-canteen')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(403);
    });

    it('should allow ADMIN to soft-delete a facility', async () => {
      const res = await request(app)
        .delete('/api/v1/directory/fac-campus-canteen')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);

      // Subsequent query should not return inactive facility
      const getRes = await request(app).get('/api/v1/directory/fac-campus-canteen');
      expect(getRes.status).toBe(404);
    });
  });

  describe('CHARUSAT GIS Capability Eligibility', () => {
    it('marks REACHABLE_APPROACH buildings navigable and BLOCKED_NO_TRACEABLE_PATH non-navigable with zero physical door entrances', async () => {
      await BuildingModel.create([
        {
          id: 'CHARUSAT-LOC-ADMIN',
          name: 'Central Administrative Building',
          code: 'ADMIN',
          coordinates: [72.8203, 22.5996],
          exteriorEntranceIds: [],
          verificationStatus: LocationVerificationStatus.VERIFIED,
          capabilityStatus: FacilityCapabilityStatus.REACHABLE_APPROACH,
          source: 'CHARUSAT_OFFICIAL_GREEN_AUDIT',
          isActive: true,
        },
        {
          id: 'CHARUSAT-LOC-CANTEEN',
          name: 'Campus Canteen',
          code: 'CANTEEN',
          coordinates: [72.8211, 22.6001],
          exteriorEntranceIds: [],
          verificationStatus: LocationVerificationStatus.UNVERIFIED,
          capabilityStatus: FacilityCapabilityStatus.BLOCKED_NO_TRACEABLE_PATH,
          source: 'CHARUSAT_OFFICIAL_GREEN_AUDIT',
          isActive: true,
        },
      ]);

      await FacilityModel.create([
        {
          id: 'fac-admin-office',
          name: 'Registrar Office',
          category: FacilityCategory.ADMINISTRATION,
          description: 'Central Admin Registrar',
          buildingId: 'CHARUSAT-LOC-ADMIN',
          source: 'CHARUSAT_OFFICIAL_GREEN_AUDIT',
          verificationStatus: LocationVerificationStatus.VERIFIED,
          isActive: true,
        },
        {
          id: 'fac-blocked-canteen',
          name: 'Food Station',
          category: FacilityCategory.CANTEEN,
          description: 'Blocked Canteen Facility',
          buildingId: 'CHARUSAT-LOC-CANTEEN',
          source: 'CHARUSAT_OFFICIAL_GREEN_AUDIT',
          verificationStatus: LocationVerificationStatus.UNVERIFIED,
          isActive: true,
        },
      ]);

      const adminRes = await request(app).get('/api/v1/directory/fac-admin-office');
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.data.navigationAvailable).toBe(true);

      const canteenRes = await request(app).get('/api/v1/directory/fac-blocked-canteen');
      expect(canteenRes.status).toBe(200);
      expect(canteenRes.body.data.navigationAvailable).toBe(false);
    });
  });
});
