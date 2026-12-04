import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import {
  FacilityCapabilityStatus,
  LocationVerificationStatus,
  OriginSource,
} from '@campusnav/shared';
import { envSchema } from '@campusnav/config';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { seedInitialDatabaseIfEmpty } from '../src/config/seed.js';
import { BuildingModel } from '../src/models/building.model.js';
import { EntranceModel } from '../src/models/entrance.model.js';
import { PedestrianNodeModel } from '../src/models/pedestrian-node.model.js';
import { PedestrianEdgeModel } from '../src/models/pedestrian-edge.model.js';
import { FacilityModel } from '../src/models/facility.model.js';
import { EventModel } from '../src/models/event.model.js';
import { CampusMetadataModel } from '../src/models/campus-metadata.model.js';
import { seedCharusatGis } from '../src/scripts/seed-charusat-gis.js';
import {
  migrateCanonicalIds,
  rollbackCanonicalIdMigration,
} from '../src/scripts/migrate-canonical-ids.js';
import { UserModel } from '../src/models/user.model.js';
import { RefreshTokenModel } from '../src/models/refresh-token.model.js';
import { SpatialService } from '../src/services/spatial.service.js';
import { provisionAdmin } from '../src/scripts/provision-admin.js';

describe('Phase 1 — GIS Seeder, ID Migration & Enriched /navigation/features', () => {
  let mongoServer: MongoMemoryServer;
  const app = createApp();
  let tmpSnapshotDir: string;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());
    tmpSnapshotDir = fs.mkdtempSync(path.join(os.tmpdir(), 'campusnav-mig-'));
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
    if (tmpSnapshotDir && fs.existsSync(tmpSnapshotDir)) {
      fs.rmSync(tmpSnapshotDir, { recursive: true, force: true });
    }
  });

  beforeEach(async () => {
    await Promise.all([
      UserModel.deleteMany({}),
      BuildingModel.deleteMany({}),
      EntranceModel.deleteMany({}),
      PedestrianNodeModel.deleteMany({}),
      PedestrianEdgeModel.deleteMany({}),
      FacilityModel.deleteMany({}),
      EventModel.deleteMany({}),
      CampusMetadataModel.deleteMany({}),
    ]);
  });

  it('1. seedCharusatGis --dry-run validates 22 buildings, 88 nodes, 108 edges, 3 gates without writing to DB', async () => {
    const res = await seedCharusatGis({ dryRun: true });
    expect(res.dryRun).toBe(true);
    expect(res.buildingsProcessed).toBe(22);
    expect(res.nodesProcessed).toBe(88);
    expect(res.edgesProcessed).toBe(108);
    expect(res.gatesProcessed).toBe(3);
    expect(res.boundaryLoaded).toBe(true);
    expect(res.datasetVersion).toMatch(/^charusat-gis-[a-f0-9]{16}$/);

    expect(await BuildingModel.countDocuments()).toBe(0);
    expect(await PedestrianNodeModel.countDocuments()).toBe(0);
    expect(await PedestrianEdgeModel.countDocuments()).toBe(0);
    expect(await CampusMetadataModel.countDocuments()).toBe(0);
  });

  it('2. seedCharusatGis is idempotent and never upgrades unverified nodes or CAD edges to VERIFIED', async () => {
    const first = await seedCharusatGis({ dryRun: false });
    const second = await seedCharusatGis({ dryRun: false });

    expect(first.datasetVersion).toBe(second.datasetVersion);
    expect(await BuildingModel.countDocuments()).toBe(22);
    expect(await PedestrianNodeModel.countDocuments()).toBe(88);
    expect(await PedestrianEdgeModel.countDocuments()).toBe(108);

    // Every planarized node must remain UNVERIFIED with DERIVED_FROM_PLANARIZED_EDGES
    const verifiedNodes = await PedestrianNodeModel.countDocuments({
      verificationStatus: LocationVerificationStatus.VERIFIED,
    });
    expect(verifiedNodes).toBe(0);

    const sampleNode = await PedestrianNodeModel.findOne({ id: 'PLANAR-NODE-GATE-01' }).lean();
    expect(sampleNode?.source).toBe('DERIVED_FROM_PLANARIZED_EDGES');
    expect(sampleNode?.sourceReference).toContain('planarize_graph.py');

    // CAD corridor edges must remain UNVERIFIED
    const cadEdges = await PedestrianEdgeModel.find({ id: /^PED-CAD-/ }).lean();
    expect(cadEdges.length).toBeGreaterThan(0);
    for (const edge of cadEdges) {
      expect(edge.verificationStatus).toBe(LocationVerificationStatus.UNVERIFIED);
    }
  });

  it('3. migrateCanonicalIds applies approved mappings, protects NEEDS_REVIEW/KRC, and supports rollback', async () => {
    await seedInitialDatabaseIfEmpty();
    await seedCharusatGis({ dryRun: false });

    const dryReport = await migrateCanonicalIds({ dryRun: true });
    expect(dryReport.dryRun).toBe(true);
    expect(dryReport.migratedCount).toBeGreaterThanOrEqual(2);
    expect(dryReport.unlinkedDataGapCount).toBe(1);
    expect(dryReport.needsReviewCount).toBe(3);

    // Dry run must not mutate fac-cspit-ce-lab
    const beforeFac = await FacilityModel.findOne({ id: 'fac-cspit-ce-lab' }).lean();
    expect(beforeFac?.buildingId).toBe('bldg-cspit-001');

    const report = await migrateCanonicalIds({ dryRun: false, snapshotDir: tmpSnapshotDir });
    expect(report.snapshotPath).toBeTruthy();

    const ceLab = await FacilityModel.findOne({ id: 'fac-cspit-ce-lab' }).lean();
    expect(ceLab?.buildingId).toBe('CHARUSAT-LOC-CSPIT-BLDG1');

    const depLab = await FacilityModel.findOne({ id: 'fac-depstar-research-lab' }).lean();
    expect(depLab?.buildingId).toBe('CHARUSAT-LOC-DEPSTAR');

    const library = await FacilityModel.findOne({ id: 'fac-central-library' }).lean();
    expect(library?.buildingId).toBeUndefined();
    expect(library?.needsReview).toBe(false);

    const foodCourt = await FacilityModel.findOne({ id: 'fac-campus-food-court' }).lean();
    const sports = await FacilityModel.findOne({ id: 'fac-sports-pavilion' }).lean();
    const techfest = await EventModel.findOne({ id: 'evt-techfest-2026' }).lean();
    expect(foodCourt?.needsReview).toBe(true);
    expect(sports?.needsReview).toBe(true);
    expect(techfest?.needsReview).toBe(true);

    // Rollback restores exact pre-migration state
    await rollbackCanonicalIdMigration(report.snapshotPath!);
    const restoredCeLab = await FacilityModel.findOne({ id: 'fac-cspit-ce-lab' }).lean();
    const restoredLib = await FacilityModel.findOne({ id: 'fac-central-library' }).lean();
    const restoredTechfest = await EventModel.findOne({ id: 'evt-techfest-2026' }).lean();
    expect(restoredCeLab?.buildingId).toBe('bldg-cspit-001');
    expect(restoredLib?.buildingId).toBe('bldg-cspit-001');
    expect(restoredTechfest?.needsReview).toBe(false);
  });

  it('4. GET /api/v1/navigation/features returns 22 GIS buildings, excludes synthetic/NEEDS_REVIEW, and supports ETag/304', async () => {
    await seedInitialDatabaseIfEmpty();
    await seedCharusatGis({ dryRun: false });

    // Add a NEEDS_REVIEW building to confirm exclusion
    await BuildingModel.create({
      id: 'bldg_cspit',
      name: 'Generic CSPIT',
      code: 'CSPIT_GEN',
      coordinates: [72.82, 22.599],
      exteriorEntranceIds: [],
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
      source: 'CHARUSAT_LEGACY',
      isActive: true,
      needsReview: true,
    });

    const res = await request(app).get('/api/v1/navigation/features');
    expect(res.status).toBe(200);
    expect(res.headers['etag']).toMatch(/^"charusat-gis-[a-f0-9]{16}"$/);

    const data = res.body.data;
    expect(data.buildings).toHaveLength(22);
    expect(data.paths).toHaveLength(108);
    expect(data.gates).toHaveLength(3);
    expect(data.campusBoundary?.id).toBe('CHARUSAT-CAMPUS-BOUNDARY');
    expect(data.datasetVersion).toMatch(/^charusat-gis-[a-f0-9]{16}$/);

    // Synthetic & NEEDS_REVIEW must be excluded
    const ids = data.buildings.map((b: { id: string }) => b.id);
    expect(ids).not.toContain('bldg-cspit-001');
    expect(ids).not.toContain('bldg-depstar-001');
    expect(ids).not.toContain('bldg_cspit');

    // Capability status counts: 9 reachable (8 approach + 1 outer waypoint), 13 blocked
    const reachable = data.buildings.filter(
      (b: { capabilityStatus?: string }) =>
        b.capabilityStatus === FacilityCapabilityStatus.REACHABLE_APPROACH ||
        b.capabilityStatus === FacilityCapabilityStatus.REACHABLE_OUTER_WAYPOINT,
    );
    const blocked = data.buildings.filter(
      (b: { capabilityStatus?: string }) =>
        b.capabilityStatus === FacilityCapabilityStatus.BLOCKED_NO_TRACEABLE_PATH,
    );
    expect(reachable).toHaveLength(9);
    expect(blocked).toHaveLength(13);

    // ETag 304 Not Modified
    const cachedRes = await request(app)
      .get('/api/v1/navigation/features')
      .set('If-None-Match', res.headers['etag']);
    expect(cachedRes.status).toBe(304);
  });

  it('5. GET /api/v1/directory and /api/v1/events expose needsReview and force navigationAvailable=false', async () => {
    await seedInitialDatabaseIfEmpty();
    await seedCharusatGis({ dryRun: false });
    await migrateCanonicalIds({ dryRun: false, snapshotDir: tmpSnapshotDir });

    const dirRes = await request(app).get('/api/v1/directory?limit=50');
    expect(dirRes.status).toBe(200);
    const facilities = dirRes.body.data.items as Array<{
      id: string;
      needsReview?: boolean;
      navigationAvailable: boolean;
      buildingId?: string;
    }>;

    const foodCourt = facilities.find((f) => f.id === 'fac-campus-food-court');
    const sports = facilities.find((f) => f.id === 'fac-sports-pavilion');
    const library = facilities.find((f) => f.id === 'fac-central-library');
    expect(foodCourt?.needsReview).toBe(true);
    expect(foodCourt?.navigationAvailable).toBe(false);
    expect(sports?.needsReview).toBe(true);
    expect(sports?.navigationAvailable).toBe(false);
    expect(library?.buildingId).toBeUndefined();
    expect(library?.navigationAvailable).toBe(false);

    const evtRes = await request(app).get('/api/v1/events');
    expect(evtRes.status).toBe(200);
    const events = evtRes.body.data as Array<{
      id: string;
      needsReview?: boolean;
      navigationAvailable: boolean;
    }>;
    const techfest = events.find((e) => e.id === 'evt-techfest-2026');
    expect(techfest?.needsReview).toBe(true);
    expect(techfest?.navigationAvailable).toBe(false);
  });

  it('6. Legacy routing cannot return a route when canonical GIS metadata is active', async () => {
    await seedInitialDatabaseIfEmpty();
    await seedCharusatGis({ dryRun: false });

    await request(app).post('/api/v1/auth/register').send({
      email: 'legacycheck@charusat.edu.in',
      password: 'Password123!',
      fullName: 'Legacy Check Student',
    });
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'legacycheck@charusat.edu.in',
      password: 'Password123!',
    });
    const token = loginRes.body.data.accessToken;

    const legacyRes = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${token}`)
      .send({
        origin: {
          coordinates: [72.82, 22.59],
          source: OriginSource.MANUAL_VENUE,
          entityId: 'node-origin-001',
        },
        destination: {
          locationId: 'bldg-cspit-001',
        },
      });

    expect(legacyRes.status).toBe(400);
    expect(legacyRes.body.success).toBe(false);
    expect(legacyRes.body.error.message).toContain('Legacy MongoDB route calculation is disabled');
  });

  it('7. SYNTHETIC_TEST_FIXTURE records are excluded from listLocations, getLocationById, and loadGraphNetwork when canonical GIS metadata exists', async () => {
    await seedInitialDatabaseIfEmpty();
    await seedCharusatGis({ dryRun: false });

    const locRes = await request(app).get('/api/v1/navigation/locations?limit=50');
    expect(locRes.status).toBe(200);
    const locIds = (locRes.body.data as Array<{ id: string }>).map((b) => b.id);
    expect(locIds).not.toContain('bldg-cspit-001');
    expect(locIds).not.toContain('bldg-depstar-001');
    expect(locIds).toContain('CHARUSAT-LOC-ADMIN');

    const byIdRes = await request(app).get('/api/v1/navigation/locations/bldg-cspit-001');
    expect(byIdRes.status).toBe(404);

    // Verify loadGraphNetwork excludes SYNTHETIC_TEST_FIXTURE (use a canonical 2-node/1-edge subset)
    await PedestrianEdgeModel.deleteMany({ source: { $ne: 'SYNTHETIC_TEST_FIXTURE' } });
    await PedestrianNodeModel.deleteMany({ source: { $ne: 'SYNTHETIC_TEST_FIXTURE' } });
    const graph = await SpatialService.loadGraphNetwork();
    expect(graph.nodes.has('node-origin-001')).toBe(false);
    expect(graph.nodes.has('node-cspit-portico')).toBe(false);
    expect(graph.edges.has('edge-path-001')).toBe(false);
    expect(graph.nodes.size).toBe(0);
    expect(graph.edges.size).toBe(0);
  });

  it('8. provisionAdmin rejects missing env credentials, short passwords (<12), and the deprecated default password', async () => {
    const prevEmail = process.env.ADMIN_EMAIL;
    const prevPass = process.env.ADMIN_PASSWORD;
    delete process.env.ADMIN_EMAIL;
    delete process.env.ADMIN_PASSWORD;

    try {
      await expect(provisionAdmin({ email: '', password: 'StrongPassword123!' })).rejects.toThrow(
        'ADMIN_EMAIL is required',
      );
      await expect(
        provisionAdmin({ email: 'admin@charusat.edu.in', password: 'short123' }),
      ).rejects.toThrow('at least 12 characters');
      const deprecatedDefault = ['Admin', 'Password', '123!'].join('');
      await expect(
        provisionAdmin({ email: 'admin@charusat.edu.in', password: deprecatedDefault }),
      ).rejects.toThrow('deprecated default password');
    } finally {
      if (prevEmail !== undefined) process.env.ADMIN_EMAIL = prevEmail;
      if (prevPass !== undefined) process.env.ADMIN_PASSWORD = prevPass;
    }
  });

  it('9. SEED_DEV_FIXTURES only enables fixture seeding on exact "true" (false, "", "0", unset all -> false)', () => {
    expect(envSchema.parse({ SEED_DEV_FIXTURES: 'false' }).SEED_DEV_FIXTURES).toBe(false);
    expect(envSchema.parse({ SEED_DEV_FIXTURES: '' }).SEED_DEV_FIXTURES).toBe(false);
    expect(envSchema.parse({ SEED_DEV_FIXTURES: '0' }).SEED_DEV_FIXTURES).toBe(false);
    expect(envSchema.parse({}).SEED_DEV_FIXTURES).toBe(false);
    expect(envSchema.parse({ SEED_DEV_FIXTURES: 'true' }).SEED_DEV_FIXTURES).toBe(true);
  });

  it('10. provisionAdmin compares password against bcrypt hash (already_exists vs updated)', async () => {
    const first = await provisionAdmin({
      email: 'rotate-admin@charusat.edu.in',
      password: 'FirstStrongPassword123!',
    });
    expect(first.status).toBe('created');

    const same = await provisionAdmin({
      email: 'rotate-admin@charusat.edu.in',
      password: 'FirstStrongPassword123!',
    });
    expect(same.status).toBe('already_exists');

    const rotated = await provisionAdmin({
      email: 'rotate-admin@charusat.edu.in',
      password: 'SecondStrongPassword456!',
    });
    expect(rotated.status).toBe('updated');
  });

  it('11. provisionAdmin revokes all non-revoked refresh tokens when rotating an admin password', async () => {
    await provisionAdmin({
      email: 'revoke-admin@charusat.edu.in',
      password: 'InitialStrongPassword123!',
    });
    const adminUser = await UserModel.findOne({ email: 'revoke-admin@charusat.edu.in' }).lean();
    expect(adminUser).toBeTruthy();

    await RefreshTokenModel.create({
      userId: adminUser!._id,
      familyId: 'fam-admin-1',
      tokenHash: 'hash-admin-token-1',
      isRevoked: false,
      expiresAt: new Date(Date.now() + 86400000),
    });

    const updated = await provisionAdmin({
      email: 'revoke-admin@charusat.edu.in',
      password: 'RotatedStrongPassword456!',
    });
    expect(updated.status).toBe('updated');

    const tokenDoc = await RefreshTokenModel.findOne({ tokenHash: 'hash-admin-token-1' }).lean();
    expect(tokenDoc?.isRevoked).toBe(true);
    expect(tokenDoc?.revokedAt).toBeTruthy();
  });
});
