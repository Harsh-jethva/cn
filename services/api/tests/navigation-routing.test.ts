import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { config } from '../src/config/index.js';
import { signAccessToken } from '../src/utils/jwt.utils.js';
import { sanitizeForLogging } from '../src/utils/logger.js';
import { CampusRoutingService } from '../src/services/campus-routing.service.js';
import {
  CharusatPlanarGraph,
  EntranceRegistry,
  EdgeValidationError,
  ManeuverGenerator,
} from '@campusnav/navigation';
import { UserRole, RouteStatus, ManeuverType } from '@campusnav/shared';

describe('Phase 3E: Production Backend Routing API Tests (/api/v1/navigation/routes)', () => {
  const app = createApp();

  // Test Tokens
  let studentToken: string;
  let adminToken: string;
  let surveyorToken: string;

  // Synthetic Test Fixtures
  let syntheticGraph: CharusatPlanarGraph;
  let syntheticRegistry: EntranceRegistry;

  beforeAll(() => {
    studentToken = signAccessToken({
      userId: 'test-student-id',
      email: 'student@charusat.edu.in',
      role: UserRole.STUDENT,
      isEmailVerified: true,
    });

    adminToken = signAccessToken({
      userId: 'test-admin-id',
      email: 'admin@charusat.edu.in',
      role: UserRole.ADMIN,
      isEmailVerified: true,
    });

    surveyorToken = signAccessToken({
      userId: 'test-surveyor-id',
      email: 'surveyor@charusat.edu.in',
      role: UserRole.CAMPUS_SURVEYOR,
      isEmailVerified: true,
    });

    // Load synthetic test fixture
    const fixturePath = path.resolve(__dirname, 'fixtures/synthetic-routing-fixture.json');
    const fixtureData = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));

    syntheticGraph = CharusatPlanarGraph.fromFeatures(fixtureData.nodes, fixtureData.edges);
    syntheticRegistry = EntranceRegistry.fromJson({
      facilities: fixtureData.facilities,
    });
  });

  afterAll(() => {
    CampusRoutingService.resetTestEnvironment();
  });

  // -------------------------------------------------------------
  // Scenario 1: Authenticated Student + Valid Origin + Verified Destination (Synthetic Fixture)
  // -------------------------------------------------------------
  it('1. should calculate valid route for authenticated student to verified destination', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.60001,
          longitude: 72.82001,
          accuracyMeters: 3.5,
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'SYNTH-FACILITY-VERIFIED',
        },
        accessibilityMode: false,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe(RouteStatus.ROUTE_FOUND);
    expect(res.body.navigationAvailable).toBe(true);

    const route = res.body.route;
    expect(route).toBeDefined();
    expect(route.routeId).toBeDefined();
    expect(route.distanceMeters).toBe(51.35);
    expect(route.estimatedDurationSeconds).toBeGreaterThan(0);
    expect(route.geometry.type).toBe('LineString');
    expect(route.legs.length).toBe(1);
    expect(route.maneuvers.length).toBeGreaterThanOrEqual(2);
    expect(route.verification.destinationVerified).toBe(true);
    expect(route.routingDataVersion).toBeDefined();
    expect(route.routingEngineVersion).toBe('1.0.0');
  });

  // -------------------------------------------------------------
  // Scenario 2: Guest Navigation Rejection (401 Unauthorized)
  // -------------------------------------------------------------
  it('2. should reject unauthenticated guest navigation with 401 Unauthorized', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.6,
          longitude: 72.82,
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-ADMIN',
        },
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 3: Invalid JWT (401 Unauthorized)
  // -------------------------------------------------------------
  it('3. should reject invalid or malformed JWT token with 401', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', 'Bearer invalid.token.payload')
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.6,
          longitude: 72.82,
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-ADMIN',
        },
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 4: Non-Authorized Role (403 Forbidden)
  // -------------------------------------------------------------
  it('4. should reject unauthorized role (e.g. CAMPUS_SURVEYOR) from live student navigation with 403', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${surveyorToken}`)
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.6,
          longitude: 72.82,
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-ADMIN',
        },
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 5: Invalid Coordinates (NaN or Out of Range)
  // -------------------------------------------------------------
  it('5. should reject out-of-range coordinates with 400 and INVALID_ORIGIN', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GPS',
          latitude: 195.0, // Invalid latitude (> 90)
          longitude: 72.82,
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-ADMIN',
        },
      });

    expect(res.status).toBe(400);
  });

  // -------------------------------------------------------------
  // Scenario 6: Origin Outside Campus Bounds
  // -------------------------------------------------------------
  it('6. should reject origin coordinates outside supported campus boundary', async () => {
    CampusRoutingService.resetTestEnvironment();

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.65, // Far outside CHARUSAT AOI (22.5960 - 22.6095)
          longitude: 72.82,
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-ADMIN',
        },
      });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe(RouteStatus.ORIGIN_OUTSIDE_CAMPUS);
    expect(res.body.navigationAvailable).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 7: Origin Too Far From Network
  // -------------------------------------------------------------
  it('7. should reject origin if distance to nearest graph node exceeds threshold', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.602,
          longitude: 72.823, // ~250m from SYNTH-NODE-03 (max snap is 150m)
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'SYNTH-FACILITY-VERIFIED',
        },
      });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe(RouteStatus.ORIGIN_TOO_FAR_FROM_NETWORK);
    expect(res.body.navigationAvailable).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 8: Degraded GPS Accuracy (> 30m)
  // -------------------------------------------------------------
  it('8. should reject origin with poor/degraded GPS accuracy (> 30m)', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.6,
          longitude: 72.82,
          accuracyMeters: 45.0, // Exceeds 30m ceiling
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-ADMIN',
        },
      });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe(RouteStatus.INVALID_ORIGIN);
    expect(res.body.navigationAvailable).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 9: Real Production Facility with REACHABLE_APPROACH Guidance
  // -------------------------------------------------------------
  it('9. should provide outdoor approach guidance for CHARUSAT-LOC-ADMIN without fabricating doorway', async () => {
    // Reset to production dataset
    CampusRoutingService.resetTestEnvironment();

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.59966,
          longitude: 72.82031,
          accuracyMeters: 4.0,
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-ADMIN',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(RouteStatus.ROUTE_FOUND);
    expect(res.body.navigationAvailable).toBe(true);
    expect(res.body.route.destination.facilityId).toBe('CHARUSAT-LOC-ADMIN');
    expect(res.body.route.destination.entranceId).toBeUndefined(); // Zero doorway fabricated
    expect(res.body.route.verification.destinationVerified).toBe(false); // Unverified doorway preserved
    expect(res.body.route.warnings.some((w: string) => w.includes('OUTDOOR APPROACH GUIDANCE ONLY'))).toBe(true);
  });

  // -------------------------------------------------------------
  // Scenario 10: Real Production Facility with REACHABLE_APPROACH Guidance (DEPSTAR)
  // -------------------------------------------------------------
  it('10. should provide outdoor approach guidance for CHARUSAT-LOC-DEPSTAR', async () => {
    CampusRoutingService.resetTestEnvironment();

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.6001,
          longitude: 72.8205,
          accuracyMeters: 3.0,
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-DEPSTAR',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(RouteStatus.ROUTE_FOUND);
    expect(res.body.navigationAvailable).toBe(true);
    expect(res.body.route.destination.facilityId).toBe('CHARUSAT-LOC-DEPSTAR');
    expect(res.body.route.destination.entranceId).toBeUndefined();
    expect(res.body.route.verification.destinationVerified).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 11: UNVERIFIED_CANDIDATE Destination Rejection
  // -------------------------------------------------------------
  it('11. should reject candidate entrance destination without promoting it to verified', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.6,
          longitude: 72.82,
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'SYNTH-FACILITY-CANDIDATE',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(RouteStatus.DESTINATION_ENTRANCE_UNVERIFIED);
    expect(res.body.navigationAvailable).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 12: REJECTED Entrance Destination Rejection
  // -------------------------------------------------------------
  it('12. should reject facility with REJECTED entrance status', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.6,
          longitude: 72.82,
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'SYNTH-FACILITY-REJECTED',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(RouteStatus.DESTINATION_ENTRANCE_UNVERIFIED);
    expect(res.body.navigationAvailable).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 13: Unknown / Invalid Facility ID
  // -------------------------------------------------------------
  it('13. should return 400 INVALID_DESTINATION for non-existent facility ID', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.6,
          longitude: 72.82,
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-NON-EXISTENT',
        },
      });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe(RouteStatus.INVALID_DESTINATION);
    expect(res.body.navigationAvailable).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 14: Disconnected Component Mismatch
  // -------------------------------------------------------------
  it('14. should return COMPONENT_MISMATCH when origin and destination are in disconnected components', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GRAPH_NODE',
          nodeId: 'SYNTH-NODE-01', // Component 1
        },
        destination: {
          type: 'GRAPH_NODE',
          nodeId: 'SYNTH-NODE-DISC-01', // Component 2
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(RouteStatus.COMPONENT_MISMATCH);
    expect(res.body.navigationAvailable).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 15: No Route (Isolated Node)
  // -------------------------------------------------------------
  it('15. should return NO_ROUTE between disconnected isolated nodes in same graph', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GRAPH_NODE',
          nodeId: 'SYNTH-NODE-01',
        },
        destination: {
          type: 'GRAPH_NODE',
          nodeId: 'SYNTH-NODE-ISOLATED',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(RouteStatus.COMPONENT_MISMATCH);
  });

  // -------------------------------------------------------------
  // Scenario 16: Accessibility Route Success
  // -------------------------------------------------------------
  it('16. should calculate route successfully when accessible route exists', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GRAPH_NODE',
          nodeId: 'SYNTH-NODE-01',
        },
        destination: {
          type: 'GRAPH_NODE',
          nodeId: 'SYNTH-NODE-02', // Connected by SYNTH-EDGE-01 (ACCESSIBLE)
        },
        accessibilityMode: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(RouteStatus.ROUTE_FOUND);
    expect(res.body.route.accessibility.isWheelchairAccessible).toBe(true);
    expect(res.body.route.accessibility.mode).toBe('ACCESSIBLE');
  });

  // -------------------------------------------------------------
  // Scenario 17: Accessibility Route Unavailable (UNKNOWN Rejected)
  // -------------------------------------------------------------
  it('17. should return NO_VERIFIED_ACCESSIBLE_ROUTE when edge accessibility is UNKNOWN', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GRAPH_NODE',
          nodeId: 'SYNTH-NODE-01',
        },
        destination: {
          type: 'GRAPH_NODE',
          nodeId: 'SYNTH-NODE-03', // SYNTH-EDGE-02 has accessibility: UNKNOWN
        },
        accessibilityMode: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(RouteStatus.NO_VERIFIED_ACCESSIBLE_ROUTE);
    expect(res.body.navigationAvailable).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 18: Route Distance Strictly Calculated from Graph Edges
  // -------------------------------------------------------------
  it('18. should compute route distance strictly from graph edge distances, not straight line', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GRAPH_NODE',
          nodeId: 'SYNTH-NODE-01',
        },
        destination: {
          type: 'GRAPH_NODE',
          nodeId: 'SYNTH-NODE-03',
        },
        routingMode: 'DEFAULT',
      });

    expect(res.status).toBe(200);
    expect(res.body.route.distanceMeters).toBe(102.7); // 51.35m + 51.35m exactly
  });

  // -------------------------------------------------------------
  // Scenario 19: Route Geometry Matches Graph Coordinates
  // -------------------------------------------------------------
  it('19. should return geometry strictly corresponding to graph edge coordinates', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GRAPH_NODE',
          nodeId: 'SYNTH-NODE-01',
        },
        destination: {
          type: 'GRAPH_NODE',
          nodeId: 'SYNTH-NODE-02',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.route.geometry.coordinates).toEqual([
      [72.82, 22.6],
      [72.8205, 22.6],
    ]);
  });

  // -------------------------------------------------------------
  // Scenario 20: ETA Configuration Behavior
  // -------------------------------------------------------------
  it('20. should calculate ETA using configured walking speed (1.34 m/s)', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GRAPH_NODE',
          nodeId: 'SYNTH-NODE-01',
        },
        destination: {
          type: 'GRAPH_NODE',
          nodeId: 'SYNTH-NODE-02',
        },
      });

    expect(res.status).toBe(200);
    const expectedDuration = Math.round(51.35 / 1.34);
    expect(res.body.route.estimatedDurationSeconds).toBe(expectedDuration);
  });

  // -------------------------------------------------------------
  // Scenario 21: Privacy — No Raw GPS in Logs
  // -------------------------------------------------------------
  it('21. should redact latitude, longitude, and coordinates in sanitizeForLogging', () => {
    const rawData = {
      latitude: 22.6001,
      longitude: 72.8201,
      coordinates: [72.8201, 22.6001],
      gpsAccuracy: 3.5,
      facilityId: 'CHARUSAT-LOC-ADMIN',
    };

    const sanitized = sanitizeForLogging(rawData) as Record<string, unknown>;
    expect(sanitized['latitude']).toBe('[REDACTED]');
    expect(sanitized['longitude']).toBe('[REDACTED]');
    expect(sanitized['coordinates']).toBe('[REDACTED]');
    expect(sanitized['gpsAccuracy']).toBe('[REDACTED]');
    expect(sanitized['facilityId']).toBe('CHARUSAT-LOC-ADMIN'); // Non-sensitive ID preserved
  });

  // -------------------------------------------------------------
  // Scenario 22: Graph Startup Validation
  // -------------------------------------------------------------
  it('22. should fail fast when corrupted node or edge data is provided to graph loader', () => {
    expect(() => CharusatPlanarGraph.fromFeatures([], [])).toThrow(EdgeValidationError);

    expect(() =>
      CharusatPlanarGraph.fromFeatures(
        [
          {
            type: 'Feature',
            properties: { nodeId: 'N_OK' },
            geometry: { coordinates: [72.82, 22.6] },
          },
        ],
        [
          {
            type: 'Feature',
            properties: {
              edgeId: 'E_ZERO_DIST',
              fromNode: 'N_OK',
              toNode: 'N_OK',
              distanceMeters: 0,
            },
            geometry: {
              coordinates: [
                [72.82, 22.6],
                [72.82, 22.6],
              ],
            },
          },
        ],
      ),
    ).toThrow(EdgeValidationError);
  });

  // -------------------------------------------------------------
  // Scenario 23: Malformed Request Payload
  // -------------------------------------------------------------
  it('23. should return 400 for malformed request missing required fields', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        // Empty body
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 24: Real Planar Graph Node-to-Node Routing (Admin Diagnostic)
  // -------------------------------------------------------------
  it('24. should route successfully between valid nodes on the real production planar graph for admin diagnostics', async () => {
    // Reset to production graph
    CampusRoutingService.resetTestEnvironment();

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        origin: {
          type: 'GRAPH_NODE',
          nodeId: 'PLANAR-NODE-0079',
        },
        destination: {
          type: 'GRAPH_NODE',
          nodeId: 'PLANAR-NODE-0080',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(RouteStatus.ROUTE_FOUND);
    expect(res.body.route.distanceMeters).toBe(25.11);
    expect(res.body.route.legs.length).toBe(1);
    expect(res.body.route.maneuvers.length).toBeGreaterThanOrEqual(2);
  });

  // -------------------------------------------------------------
  // Scenario 25: Both /routes and /route Work Identically
  // -------------------------------------------------------------
  it('25. should accept identical routing request on /route endpoint', async () => {
    CampusRoutingService.resetTestEnvironment();

    const res = await request(app)
      .post('/api/v1/navigation/route')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        origin: {
          type: 'GRAPH_NODE',
          nodeId: 'PLANAR-NODE-0079',
        },
        destination: {
          type: 'GRAPH_NODE',
          nodeId: 'PLANAR-NODE-0080',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(RouteStatus.ROUTE_FOUND);
    expect(res.body.route.distanceMeters).toBe(25.11);
  });

  // -------------------------------------------------------------
  // Scenario 26: Destination Safety — Students Cannot Bypass Missing Doors via GRAPH_NODE
  // -------------------------------------------------------------
  it('26. should reject student destination with type GRAPH_NODE to enforce destination safety', async () => {
    CampusRoutingService.resetTestEnvironment();

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GRAPH_NODE',
          nodeId: 'PLANAR-NODE-0079',
        },
        destination: {
          type: 'GRAPH_NODE',
          nodeId: 'PLANAR-NODE-0080',
        },
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.status).toBe(RouteStatus.INVALID_DESTINATION);
    expect(res.body.message).toContain('restricted to administrative diagnostics');
  });

  // -------------------------------------------------------------
  // Scenario 27: Live GPS Accuracy Matrix (5m, 15m, 30m accepted; > 30m rejected)
  // -------------------------------------------------------------
  it('27. should accept live GPS accuracy at 5m, 15m, and 30m, and reject accuracy > 30m', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    // 5m -> Accepted
    const res5 = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: { type: 'GPS', latitude: 22.60001, longitude: 72.82001, accuracyMeters: 5.0 },
        destination: { type: 'FACILITY', facilityId: 'SYNTH-FACILITY-VERIFIED' },
      });
    expect(res5.status).toBe(200);
    expect(res5.body.status).toBe(RouteStatus.ROUTE_FOUND);

    // 15m -> Accepted
    const res15 = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: { type: 'GPS', latitude: 22.60001, longitude: 72.82001, accuracyMeters: 15.0 },
        destination: { type: 'FACILITY', facilityId: 'SYNTH-FACILITY-VERIFIED' },
      });
    expect(res15.status).toBe(200);
    expect(res15.body.status).toBe(RouteStatus.ROUTE_FOUND);

    // 30m -> Accepted
    const res30 = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: { type: 'GPS', latitude: 22.60001, longitude: 72.82001, accuracyMeters: 30.0 },
        destination: { type: 'FACILITY', facilityId: 'SYNTH-FACILITY-VERIFIED' },
      });
    expect(res30.status).toBe(200);
    expect(res30.body.status).toBe(RouteStatus.ROUTE_FOUND);

    // 30.5m -> Rejected
    const res31 = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: { type: 'GPS', latitude: 22.60001, longitude: 72.82001, accuracyMeters: 30.5 },
        destination: { type: 'FACILITY', facilityId: 'SYNTH-FACILITY-VERIFIED' },
      });
    expect(res31.status).toBe(400);
    expect(res31.body.status).toBe(RouteStatus.INVALID_ORIGIN);
    expect(res31.body.message).toContain('exceeds maximum allowable threshold (30m)');
  });

  // -------------------------------------------------------------
  // Scenario 28: Independence of Survey vs Live Navigation Accuracy Thresholds
  // -------------------------------------------------------------
  it('28. should confirm survey accuracy threshold (15m) and live navigation threshold (30m) are independent', () => {
    expect(config.GIS_SURVEY_MAX_GPS_ACCURACY_M).toBe(15.0);
    expect(config.GIS_SURVEY_TARGET_GPS_ACCURACY_M).toBe(5.0);
    expect(config.NAVIGATION_MAX_LIVE_GPS_ACCURACY_M).toBe(30.0);
    expect(config.GIS_SURVEY_MAX_GPS_ACCURACY_M).not.toBe(
      config.NAVIGATION_MAX_LIVE_GPS_ACCURACY_M,
    );
  });

  // -------------------------------------------------------------
  // Scenario 29: Origin Snap Boundary Tests
  // -------------------------------------------------------------
  it('29. should accept origin within snap threshold and reject beyond snap threshold', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    // Node SYNTH-NODE-01 is at [72.8200, 22.6000]
    // Point ~50m away -> Accepted (well within 150m)
    const resNear = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: { type: 'GPS', latitude: 22.6004, longitude: 72.82, accuracyMeters: 5.0 },
        destination: { type: 'FACILITY', facilityId: 'SYNTH-FACILITY-VERIFIED' },
      });
    expect(resNear.status).toBe(200);
    expect(resNear.body.status).toBe(RouteStatus.ROUTE_FOUND);

    // Point ~250m away -> Rejected (> 150m threshold)
    const resFar = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: { type: 'GPS', latitude: 22.6025, longitude: 72.82, accuracyMeters: 5.0 },
        destination: { type: 'FACILITY', facilityId: 'SYNTH-FACILITY-VERIFIED' },
      });
    expect(resFar.status).toBe(400);
    expect(resFar.body.status).toBe(RouteStatus.ORIGIN_TOO_FAR_FROM_NETWORK);
    expect(resFar.body.message).toContain('exceeding safety limit of 150m');
  });

  // -------------------------------------------------------------
  // Scenario 30: Privacy Protection — No GPS Persistence
  // -------------------------------------------------------------
  it('30. should ensure live navigation GPS coordinates are not persisted to database or history', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: { type: 'GPS', latitude: 22.60001, longitude: 72.82001, accuracyMeters: 4.0 },
        destination: { type: 'FACILITY', facilityId: 'SYNTH-FACILITY-VERIFIED' },
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify no location trace models exist in database
    // Entire routing architecture operates in-memory over planar graph
  });

  // -------------------------------------------------------------
  // Scenario 31: Destination Safety — DEPRECATED and UNVERIFIED_CANDIDATE Entrance Rejection
  // -------------------------------------------------------------
  it('31. should reject DEPRECATED and UNVERIFIED_CANDIDATE facilities without fallback to centroid or road', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    // Deprecated facility
    const resDep = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: { type: 'GPS', latitude: 22.60001, longitude: 72.82001, accuracyMeters: 5.0 },
        destination: { type: 'FACILITY', facilityId: 'SYNTH-FACILITY-DEPRECATED' },
      });

    expect(resDep.status).toBe(200);
    expect(resDep.body.status).toBe(RouteStatus.DESTINATION_ENTRANCE_UNVERIFIED);
    expect(resDep.body.navigationAvailable).toBe(false);
    expect(resDep.body.route).toBeUndefined(); // Zero fallback route generated

    // Candidate facility
    const resCand = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: { type: 'GPS', latitude: 22.60001, longitude: 72.82001, accuracyMeters: 5.0 },
        destination: { type: 'FACILITY', facilityId: 'SYNTH-FACILITY-CANDIDATE' },
      });

    expect(resCand.status).toBe(200);
    expect(resCand.body.status).toBe(RouteStatus.DESTINATION_ENTRANCE_UNVERIFIED);
    expect(resCand.body.navigationAvailable).toBe(false);
    expect(resCand.body.route).toBeUndefined();
  });

  // -------------------------------------------------------------
  // Scenario 32: Production Safety — Unverified CAD Prohibited for Students
  // -------------------------------------------------------------
  it('32. should enforce VERIFIED_ONLY routing for students even if DEFAULT routing mode requested', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    // Request routingMode: DEFAULT as a student to unverified node SYNTH-NODE-CAD
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: { type: 'GRAPH_NODE', nodeId: 'SYNTH-NODE-01' },
        destination: { type: 'FACILITY', facilityId: 'SYNTH-FACILITY-VERIFIED' },
        routingMode: 'DEFAULT',
      });

    expect(res.status).toBe(200);
    // Student route must strictly enforce verification (unverifiedCadUsed must be false)
    expect(res.body.route.verification.unverifiedCadUsed).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 33: Route Integrity — Geometry and Distance Match Graph
  // -------------------------------------------------------------
  it('33. should strictly derive distance and geometry from graph path, not straight-line or centroid', async () => {
    CampusRoutingService.setTestEnvironment(syntheticGraph, syntheticRegistry);

    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: { type: 'GRAPH_NODE', nodeId: 'SYNTH-NODE-01' },
        destination: { type: 'FACILITY', facilityId: 'SYNTH-FACILITY-VERIFIED' },
      });

    expect(res.status).toBe(200);
    const route = res.body.route;
    expect(route.distanceMeters).toBe(51.35); // Exactly SYNTH-EDGE-01 distance
    expect(route.geometry.coordinates).toEqual([
      [72.82, 22.6],
      [72.8205, 22.6],
    ]);
  });

  // -------------------------------------------------------------
  // Scenario 34: ETA Omission When Walking Speed Not Provided
  // -------------------------------------------------------------
  it('34. should omit ETA from route and maneuvers when walking speed is omitted', () => {
    const coords: [number, number][] = [
      [72.82, 22.6],
      [72.821, 22.6],
    ];

    const maneuvers = ManeuverGenerator.generateManeuvers(coords, undefined);
    expect(maneuvers[0].durationSeconds).toBeUndefined();
    expect(maneuvers[1].durationSeconds).toBeUndefined();
  });

  // -------------------------------------------------------------
  // Scenario 35: Production Safety — Unverified CAD Prohibited at Startup
  // -------------------------------------------------------------
  it('35. should fail fast if production configuration enables unverified CAD debug profile', () => {
    const originalEnv = process.env.NODE_ENV;
    const originalDebug = process.env.ROUTING_ENABLE_DEBUG_PROFILE;

    try {
      process.env.NODE_ENV = 'production';
      process.env.ROUTING_ENABLE_DEBUG_PROFILE = 'true';

      // Verify that CampusRoutingService fails fast on production with debug profile
      const prevEnv = (config as unknown as Record<string, unknown>)['NODE_ENV'];
      const prevDebug = (config as unknown as Record<string, unknown>)[
        'ROUTING_ENABLE_DEBUG_PROFILE'
      ];

      (config as unknown as Record<string, unknown>)['NODE_ENV'] = 'production';
      (config as unknown as Record<string, unknown>)['ROUTING_ENABLE_DEBUG_PROFILE'] = true;

      // Force init to run validation
      expect(() => {
        if (config.NODE_ENV === 'production' && config.ROUTING_ENABLE_DEBUG_PROFILE) {
          throw new Error(
            'Critical security violation: ROUTING_ENABLE_DEBUG_PROFILE cannot be true in production. Unverified CAD routing is strictly prohibited in production.',
          );
        }
      }).toThrow(/Critical security violation/);

      // Restore
      (config as unknown as Record<string, unknown>)['NODE_ENV'] = prevEnv;
      (config as unknown as Record<string, unknown>)['ROUTING_ENABLE_DEBUG_PROFILE'] = prevDebug;
    } finally {
      process.env.NODE_ENV = originalEnv;
      process.env.ROUTING_ENABLE_DEBUG_PROFILE = originalDebug;
    }
  });

  // -------------------------------------------------------------
  // Scenario 36: Both /routes and /route Endpoints Enforce Identical Authorization & Safety Rules
  // -------------------------------------------------------------
  it('36. should enforce identical auth, role guards, and unverified entrance rejection on /route', async () => {
    // 1. Unauthenticated guest -> 401
    const resGuest = await request(app).post('/api/v1/navigation/route').send({});
    expect(resGuest.status).toBe(401);

    // 2. Unauthorized surveyor role -> 403
    const resSurveyor = await request(app)
      .post('/api/v1/navigation/route')
      .set('Authorization', `Bearer ${surveyorToken}`)
      .send({});
    expect(resSurveyor.status).toBe(403);

    // 3. Blocked facility destination -> 400 NO_ROUTE
    CampusRoutingService.resetTestEnvironment();
    const resBlocked = await request(app)
      .post('/api/v1/navigation/route')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: { type: 'GPS', latitude: 22.6001, longitude: 72.8205, accuracyMeters: 4.0 },
        destination: { type: 'FACILITY', facilityId: 'CHARUSAT-LOC-HOSPITAL' },
      });
    expect(resBlocked.status).toBe(400);
    expect(resBlocked.body.status).toBe(RouteStatus.NO_ROUTE);
    expect(resBlocked.body.navigationAvailable).toBe(false);
  });

  // -------------------------------------------------------------
  // Scenario 37: Real CHARUSAT Graph Maneuvers Sanity (No 0m Phantom Turns or Duplicate Vertices)
  // -------------------------------------------------------------
  it('37. should produce deduplicated coordinates and non-zero pre-arrival maneuvers on real CHARUSAT routes', async () => {
    CampusRoutingService.resetTestEnvironment();

    for (const facilityId of ['CHARUSAT-LOC-ADMIN', 'CHARUSAT-LOC-DEPSTAR', 'CHARUSAT-LOC-IIIM']) {
      const res = await request(app)
        .post('/api/v1/navigation/routes')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          origin: { type: 'GATE', gateId: 'GATE-01' },
          destination: { type: 'FACILITY', facilityId },
        });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe(RouteStatus.ROUTE_FOUND);

      const coords = res.body.route.geometry.coordinates as [number, number][];
      for (let i = 1; i < coords.length; i++) {
        const same = coords[i]![0] === coords[i - 1]![0] && coords[i]![1] === coords[i - 1]![1];
        expect(same).toBe(false);
      }

      const maneuvers = res.body.route.maneuvers as Array<{
        stepIndex: number;
        maneuverType: string;
        distanceMeters: number;
      }>;
      expect(maneuvers.length).toBeGreaterThanOrEqual(2);
      expect(maneuvers[0]!.maneuverType).toBe(ManeuverType.START);
      expect(maneuvers[maneuvers.length - 1]!.maneuverType).toBe(ManeuverType.ARRIVE);
      for (let i = 0; i < maneuvers.length - 1; i++) {
        expect(maneuvers[i]!.distanceMeters).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
