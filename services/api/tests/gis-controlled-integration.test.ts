import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { signAccessToken } from '../src/utils/jwt.utils.js';
import { CampusRoutingService } from '../src/services/campus-routing.service.js';
import { UserRole, RouteStatus } from '@campusnav/shared';

describe('Phase 6: Controlled CHARUSAT GIS Integration Tests', () => {
  const app = createApp();

  let studentToken: string;
  let adminToken: string;

  beforeAll(() => {
    // Reset to real production GIS dataset
    CampusRoutingService.resetTestEnvironment();

    studentToken = signAccessToken({
      userId: 'phase6-test-student',
      email: 'student@charusat.edu.in',
      role: UserRole.STUDENT,
      isEmailVerified: true,
    });

    adminToken = signAccessToken({
      userId: 'phase6-test-admin',
      email: 'admin@charusat.edu.in',
      role: UserRole.ADMIN,
      isEmailVerified: true,
    });
  });

  // -------------------------------------------------------------
  // Test Group 1: Public Gate-01 Ingress to REACHABLE_APPROACH Facilities
  // -------------------------------------------------------------
  const reachableApproachFacilities = [
    { id: 'CHARUSAT-LOC-ADMIN', expectedNode: 'PLANAR-NODE-0015' },
    { id: 'CHARUSAT-LOC-RPCP', expectedNode: 'PLANAR-NODE-0005' },
    { id: 'CHARUSAT-LOC-CSPIT-BLDG1', expectedNode: 'PLANAR-NODE-0023' },
    { id: 'CHARUSAT-LOC-DEPSTAR', expectedNode: 'PLANAR-NODE-0029' },
    { id: 'CHARUSAT-LOC-GIRLS-HOSTEL', expectedNode: 'PLANAR-NODE-0046' },
    { id: 'CHARUSAT-LOC-ARIP', expectedNode: 'PLANAR-NODE-0068' },
    { id: 'CHARUSAT-LOC-CMPICA', expectedNode: 'PLANAR-NODE-0080' },
    { id: 'CHARUSAT-LOC-MTIN', expectedNode: 'PLANAR-NODE-0085' },
  ];

  for (const { id, expectedNode } of reachableApproachFacilities) {
    it(`1. should calculate valid outdoor approach route from GATE-01 to ${id}`, async () => {
      const res = await request(app)
        .post('/api/v1/navigation/routes')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          origin: {
            type: 'GATE',
            gateId: 'GATE-01',
          },
          destination: {
            type: 'FACILITY',
            facilityId: id,
          },
          accessibilityMode: false,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.status).toBe(RouteStatus.ROUTE_FOUND);
      expect(res.body.navigationAvailable).toBe(true);

      const route = res.body.route;
      expect(route).toBeDefined();
      expect(route.origin.graphNodeId).toBe('PLANAR-NODE-GATE-01');
      expect(route.destination.facilityId).toBe(id);
      expect(route.destination.graphNodeId).toBe(expectedNode);
      expect(route.distanceMeters).toBeGreaterThan(0);
      expect(route.legs.length).toBeGreaterThan(0);
      expect(route.geometry.coordinates.length).toBeGreaterThan(1);

      // Strict anti-fabrication assertions
      expect(route.destination.entranceId).toBeUndefined();
      expect(route.verification.destinationVerified).toBe(false);
      expect(
        route.warnings.some((w: string) => w.includes('OUTDOOR APPROACH GUIDANCE ONLY')),
      ).toBe(true);
    });
  }

  // -------------------------------------------------------------
  // Test Group 2: IIIM Outer Promenade Waypoint Guidance
  // -------------------------------------------------------------
  it('2. should route to IIIM outer promenade waypoint with required non-entrance warning and zero door fabrication', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GATE',
          gateId: 'GATE-01',
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-IIIM',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe(RouteStatus.ROUTE_FOUND);
    expect(res.body.navigationAvailable).toBe(true);

    const route = res.body.route;
    expect(route.destination.facilityId).toBe('CHARUSAT-LOC-IIIM');
    expect(route.destination.graphNodeId).toBe('PLANAR-NODE-0032');
    expect(route.distanceMeters).toBeCloseTo(697.6, 0);

    // Critical IIIM non-entrance assertion
    expect(route.destination.entranceId).toBeUndefined();
    expect(route.verification.destinationVerified).toBe(false);
    expect(
      route.warnings.some((w: string) =>
        w.includes('ZONAL PROMENADE WAYPOINT ONLY: Route terminates at Central Vista outer promenade'),
      ),
    ).toBe(true);
    expect(
      route.warnings.some((w: string) =>
        w.includes('NOT a building entrance or facade arrival'),
      ),
    ).toBe(true);
  });

  // -------------------------------------------------------------
  // Test Group 3: Rejection of Blocked Facilities
  // -------------------------------------------------------------
  const blockedFacilities = [
    'CHARUSAT-LOC-HOSPITAL',
    'CHARUSAT-LOC-STAFF-QTR',
    'CHARUSAT-LOC-CSPIT-BLDG3',
    'CHARUSAT-LOC-ANIMAL-HOUSE',
    'CHARUSAT-LOC-ANNAPURNA',
    'CHARUSAT-LOC-CANTEEN',
    'CHARUSAT-LOC-SPORTS-GROUND',
  ];

  for (const fid of blockedFacilities) {
    it(`3. should reject navigation request for blocked facility ${fid} with structured error`, async () => {
      const res = await request(app)
        .post('/api/v1/navigation/routes')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          origin: {
            type: 'GATE',
            gateId: 'GATE-01',
          },
          destination: {
            type: 'FACILITY',
            facilityId: fid,
          },
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.status).toBe(RouteStatus.NO_ROUTE);
      expect(res.body.navigationAvailable).toBe(false);
      expect(res.body.facilityId).toBe(fid);
      expect(res.body.message).toContain('Pedestrian navigation unavailable');
      expect(res.body.route).toBeUndefined();
    });
  }

  // -------------------------------------------------------------
  // Test Group 4: Gate Policy Enforcement (GATE-01 vs GATE-02)
  // -------------------------------------------------------------
  it('4. should reject GATE-02 as origin for students and enforce GATE-01 as the only public ingress', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GATE',
          gateId: 'GATE-02',
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-ADMIN',
        },
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.status).toBe(RouteStatus.INVALID_ORIGIN);
    expect(res.body.message).toContain('GATE-02 is an internal service gate');
    expect(res.body.message).toContain('Public campus ingress must use GATE-01');
  });

  it('4b. should permit GATE-02 as origin for admin diagnostic routing', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        origin: {
          type: 'GATE',
          gateId: 'GATE-02',
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-ADMIN',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(RouteStatus.ROUTE_FOUND);
    expect(res.body.route.origin.graphNodeId).toBe('PLANAR-NODE-GATE-02');
  });

  it('4c. should reject disconnected or non-existent campus gate (GATE-03)', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GATE',
          gateId: 'GATE-03',
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-ADMIN',
        },
      });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe(RouteStatus.INVALID_ORIGIN);
    expect(res.body.message).toContain('could not be resolved');
  });

  // -------------------------------------------------------------
  // Test Group 5: Accessibility / Wheelchair Safety Rejection
  // -------------------------------------------------------------
  it('5. should reject wheelchair routing requests with NO_VERIFIED_ACCESSIBLE_ROUTE because accessibility is UNKNOWN', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GATE',
          gateId: 'GATE-01',
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-ADMIN',
        },
        accessibilityMode: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(RouteStatus.NO_VERIFIED_ACCESSIBLE_ROUTE);
    expect(res.body.navigationAvailable).toBe(false);
    expect(res.body.route).toBeUndefined();
  });

  // -------------------------------------------------------------
  // Test Group 6: Component 2 Snapping Isolation
  // -------------------------------------------------------------
  it('6. should prevent GPS snapping from latching onto disconnected Component 2 stub', async () => {
    // Coordinate near Component 2 (PLANAR-NODE-0072 is at [72.8230687, 22.6029217])
    // With component isolation enabled, snapping must never latch to Component 2
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.60292,
          longitude: 72.82307,
          accuracyMeters: 4.0,
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-ADMIN',
        },
      });

    // If snapped successfully to Component 1, route is found; if too far from Component 1, ORIGIN_TOO_FAR_FROM_NETWORK
    // In neither case must origin snap to PLANAR-NODE-0072 or PLANAR-NODE-0073
    if (res.body.success) {
      expect(res.body.route.origin.graphNodeId).not.toBe('PLANAR-NODE-0072');
      expect(res.body.route.origin.graphNodeId).not.toBe('PLANAR-NODE-0073');
      expect(res.body.route.graphComponentId).toBe(1);
    } else {
      expect(res.body.status).toBe(RouteStatus.ORIGIN_TOO_FAR_FROM_NETWORK);
    }
  });

  // -------------------------------------------------------------
  // Test Group 7: Boundary & Input Validation
  // -------------------------------------------------------------
  it('7. should reject out-of-bounds GPS coordinates outside CHARUSAT AOI', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.7,
          longitude: 72.82,
          accuracyMeters: 5.0,
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-ADMIN',
        },
      });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe(RouteStatus.ORIGIN_OUTSIDE_CAMPUS);
  });

  it('8. should reject GPS with degraded horizontal accuracy (> 30m)', async () => {
    const res = await request(app)
      .post('/api/v1/navigation/routes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        origin: {
          type: 'GPS',
          latitude: 22.59966,
          longitude: 72.82031,
          accuracyMeters: 35.0,
        },
        destination: {
          type: 'FACILITY',
          facilityId: 'CHARUSAT-LOC-ADMIN',
        },
      });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe(RouteStatus.INVALID_ORIGIN);
    expect(res.body.message).toContain('exceeds maximum allowable threshold (30m)');
  });
});
