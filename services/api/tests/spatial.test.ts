import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { config } from '../src/config/index.js';
import { UserModel } from '../src/models/user.model.js';
import { BuildingModel } from '../src/models/building.model.js';
import { EntranceModel } from '../src/models/entrance.model.js';
import { PedestrianNodeModel } from '../src/models/pedestrian-node.model.js';
import { PedestrianEdgeModel } from '../src/models/pedestrian-edge.model.js';
import { UserRole, LocationVerificationStatus, OriginSource } from '@campusnav/shared';

describe('Phase 3 Spatial Pathfinder API Integration Tests', () => {
  let mongoServer: MongoMemoryServer;
  const app = createApp();
  let verifiedStudentToken: string;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());
  });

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
    await PedestrianNodeModel.deleteMany({});
    await PedestrianEdgeModel.deleteMany({});

    // Seed test student
    await request(app).post('/api/v1/auth/register').send({
      email: 'spatialstudent@charusat.edu.in',
      password: 'Password123!',
      fullName: 'Spatial Student',
    });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'spatialstudent@charusat.edu.in',
      password: 'Password123!',
    });
    verifiedStudentToken = loginRes.body.data.accessToken;

    // Seed synthetic spatial network
    await BuildingModel.create({
      id: 'bldg_cspit',
      name: 'Chandubhai S Patel Institute of Technology',
      code: 'CSPIT',
      coordinates: [72.8202, 22.5902],
      exteriorEntranceIds: ['ent_cspit_main', 'ent_cspit_side'],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
      textualGuidance: 'Ground Floor, Room 101 CS Lab',
    });

    await EntranceModel.create({
      id: 'ent_cspit_main',
      buildingId: 'bldg_cspit',
      name: 'Main Entrance',
      coordinates: [72.8201, 22.5901],
      isPedestrianAccessible: true,
      isAccessibilityCompatible: true,
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    await EntranceModel.create({
      id: 'ent_cspit_side',
      buildingId: 'bldg_cspit',
      name: 'Side Entrance',
      coordinates: [72.8203, 22.5903],
      isPedestrianAccessible: true,
      isAccessibilityCompatible: false,
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    await PedestrianNodeModel.create({
      id: 'node_origin',
      coordinates: [72.82, 22.59],
      connectedEdgeIds: ['edge_1'],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    await PedestrianNodeModel.create({
      id: 'node_target',
      coordinates: [72.8201, 22.5901],
      connectedEdgeIds: ['edge_1'],
      associatedEntranceId: 'ent_cspit_main',
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    await PedestrianEdgeModel.create({
      id: 'edge_1',
      startNodeId: 'node_origin',
      endNodeId: 'node_target',
      geometry: [
        [72.82, 22.59],
        [72.8201, 22.5901],
      ],
      distanceMeters: 20,
      isAccessible: true,
      surfaceType: 'Paved',
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });
  });

  it('1. GET /api/v1/navigation/locations lists verified campus locations', async () => {
    const res = await request(app).get('/api/v1/navigation/locations');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].code).toBe('CSPIT');
  });

  it('2. GET /api/v1/navigation/locations/:id returns location details and entrances', async () => {
    const res = await request(app).get('/api/v1/navigation/locations/bldg_cspit');
    expect(res.status).toBe(200);
    expect(res.body.data.building.name).toContain('Chandubhai S Patel');
    expect(res.body.data.entrances).toHaveLength(2);
  });

  it('3. POST /api/v1/navigation/route requires authentication', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/route')
      .send({
        origin: {
          coordinates: [72.82, 22.59],
          source: OriginSource.MANUAL_VENUE,
        },
        destination: {
          locationId: 'bldg_cspit',
        },
      });

    expect(res.status).toBe(401);
  });

  it('4. POST /api/v1/navigation/route calculates valid pedestrian route for verified student', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/route')
      .set('Authorization', `Bearer ${verifiedStudentToken}`)
      .send({
        origin: {
          coordinates: [72.82, 22.59],
          source: OriginSource.MANUAL_VENUE,
          entityId: 'node_origin',
        },
        destination: {
          locationId: 'bldg_cspit',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.destinationEntrance.id).toBe('ent_cspit_main');
    expect(res.body.data.route.status).toBe('SUCCESS');
    expect(res.body.data.route.totalDistanceMeters).toBe(20);
  });

  it('5. Unverified spatial location is rejected for production navigation', async () => {
    await BuildingModel.create({
      id: 'bldg_unverified',
      name: 'Unverified Block',
      code: 'UNV',
      coordinates: [72.83, 22.6],
      exteriorEntranceIds: [],
      verificationStatus: LocationVerificationStatus.UNVERIFIED, // UNVERIFIED
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    const res = await request(app)
      .post('/api/v1/navigation/route')
      .set('Authorization', `Bearer ${verifiedStudentToken}`)
      .send({
        origin: {
          coordinates: [72.82, 22.59],
          source: OriginSource.MANUAL_VENUE,
        },
        destination: {
          locationId: 'bldg_unverified',
        },
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('UNVERIFIED_DATA_REJECTED');
  });

  it('6. GET /api/v1/navigation/features returns all active buildings, entrances, and paths', async () => {
    const res = await request(app).get('/api/v1/navigation/features');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.buildings).toBeInstanceOf(Array);
    expect(res.body.data.entrances).toBeInstanceOf(Array);
    expect(res.body.data.paths).toBeInstanceOf(Array);
    expect(res.body.data.buildings.length).toBeGreaterThan(0);
    expect(res.body.data.entrances.length).toBeGreaterThan(0);
    expect(res.body.data.paths.length).toBeGreaterThan(0);
  });
});
