import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  FieldGPSTelemetry,
  GPSAccuracyState,
  LocationVerificationStatus,
  NavigationState,
} from '@campusnav/shared';

const { watchRemoveMock, watchPositionMock, reqPermMock } = vi.hoisted(() => ({
  watchRemoveMock: vi.fn(),
  watchPositionMock: vi.fn(),
  reqPermMock: vi.fn(),
}));

vi.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: (...args: unknown[]) => reqPermMock(...args),
  getCurrentPositionAsync: vi.fn(),
  watchPositionAsync: (...args: unknown[]) => watchPositionMock(...args),
}));

import {
  createInitialGuidanceState,
  stepGuidanceState,
} from '../src/navigation/live-guidance-engine';
import { locationService } from '../src/services/location.service';
import { RouteResponseData } from '../src/services/navigation.api';

function makeRouteData(): RouteResponseData {
  // ~100m walk north then ~50m walk east around CHARUSAT
  const p0: [number, number] = [72.8200, 22.5980];
  const p1: [number, number] = [72.8200, 22.5989]; // ~100m north
  const p2: [number, number] = [72.8205, 22.5989]; // ~51m east

  return {
    building: {
      id: 'CHARUSAT-LOC-ADMIN',
      name: 'Central Administrative Building',
      code: 'ADMIN',
      coordinates: p2,
      exteriorEntranceIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'CHARUSAT_OFFICIAL_GREEN_AUDIT',
      isActive: true,
    },
    destinationEntrance: {
      id: 'APPROACH-ADMIN',
      buildingId: 'CHARUSAT-LOC-ADMIN',
      name: 'Outdoor Approach',
      coordinates: p2,
      isPedestrianAccessible: true,
      isAccessibilityCompatible: false,
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
      source: 'GIS',
      isActive: true,
    },
    arrivalPointLabel: 'Approach point, not a verified entrance',
    isApproachOnly: true,
    isOuterWaypoint: false,
    warnings: [],
    route: {
      routeId: 'route-sim-1',
      status: 'ROUTE_FOUND',
      origin: { type: 'GATE', graphNodeId: 'PLANAR-NODE-GATE-01' },
      destination: { type: 'FACILITY', facilityId: 'CHARUSAT-LOC-ADMIN', graphNodeId: 'PLANAR-NODE-0015' },
      graphComponentId: 1,
      distanceMeters: 151,
      estimatedDurationSeconds: 113,
      geometry: {
        type: 'LineString',
        coordinates: [p0, p1, p2],
      },
      legs: [],
      maneuvers: [
        {
          stepIndex: 0,
          maneuverType: 'START',
          instruction: 'Head north on main walkway',
          distanceMeters: 100,
          startCoordinates: p0,
          endCoordinates: p1,
        },
        {
          stepIndex: 1,
          maneuverType: 'TURN_RIGHT',
          instruction: 'Turn right toward Admin Block',
          distanceMeters: 51,
          startCoordinates: p1,
          endCoordinates: p2,
        },
        {
          stepIndex: 2,
          maneuverType: 'ARRIVE',
          instruction: 'Arrive at Admin Block approach',
          distanceMeters: 0,
          startCoordinates: p2,
          endCoordinates: p2,
        },
      ],
      warnings: [],
      verification: {
        originVerified: true,
        destinationVerified: false,
        networkVerified: true,
        datasetVersion: 'v1',
        unverifiedCadUsed: false,
      },
      accessibility: { isWheelchairAccessible: false, mode: 'STANDARD' },
      routingDataVersion: 'v1',
      routingEngineVersion: 'v1',
    },
  };
}

function makeFix(
  coordinates: [number, number],
  accuracyMeters = 6,
): FieldGPSTelemetry {
  return {
    coordinates,
    accuracyMeters,
    accuracyState: accuracyMeters <= 15 ? GPSAccuracyState.GOOD : GPSAccuracyState.LOW_ACCURACY,
    capturedAt: '2026-12-02T00:00:00.000Z',
  };
}

describe('Phase 3A — Live Guidance State Machine & Foreground GPS Watch', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    watchPositionMock.mockReset();
    watchRemoveMock.mockReset();
  });

  it('1. Happy-path simulated walk advances maneuvers and triggers ARRIVED within 15m', () => {
    const route = makeRouteData();
    let state = createInitialGuidanceState(route);
    expect(state.navState).toBe(NavigationState.NAVIGATING);
    expect(state.currentStepIndex).toBe(0);

    // Midpoint along leg 1 (~50m north)
    state = stepGuidanceState(state, route, makeFix([72.8200, 22.59845]));
    expect(state.currentStepIndex).toBe(0);
    expect(state.remainingDistanceMeters).toBeLessThan(120);
    expect(state.hasArrived).toBe(false);

    // Reach junction p1 -> advances to step 1 (Turn right)
    state = stepGuidanceState(state, route, makeFix([72.8200, 22.59888]));
    expect(state.currentStepIndex).toBe(1);
    expect(state.currentInstruction).toContain('Turn right');
    expect(state.hasArrived).toBe(false);

    // Arrive within 15m of destination p2
    state = stepGuidanceState(state, route, makeFix([72.82045, 22.5989]));
    expect(state.navState).toBe(NavigationState.ARRIVED);
    expect(state.hasArrived).toBe(true);
    expect(state.remainingDistanceMeters).toBe(0);
  });

  it('2. GPS jitter (accuracy > 30m) sets warning and does NOT advance or trigger false arrival', () => {
    const route = makeRouteData();
    const initial = createInitialGuidanceState(route);

    // Jittery fix pretending to be right at destination p2, but accuracy = 48m (> 30m)
    const afterJitter = stepGuidanceState(initial, route, makeFix([72.8205, 22.5989], 48));
    expect(afterJitter.hasArrived).toBe(false);
    expect(afterJitter.navState).toBe(NavigationState.NAVIGATING);
    expect(afterJitter.currentStepIndex).toBe(0);
    expect(afterJitter.gpsQualityWarning).toContain('Weak GPS signal');
  });

  it('3. Wrong-way walk increases remaining distance and does NOT trigger arrival', () => {
    const route = makeRouteData();
    let state = createInitialGuidanceState(route);

    // Walk 80m south (away from p0 -> p1)
    state = stepGuidanceState(state, route, makeFix([72.8200, 22.5973]));
    expect(state.hasArrived).toBe(false);
    expect(state.remainingDistanceMeters).toBeGreaterThan(200);
    expect(state.currentStepIndex).toBe(0);
  });

  it('4. Stationary user keeps current step and stable remaining distance', () => {
    const route = makeRouteData();
    let state = createInitialGuidanceState(route);

    const s1 = stepGuidanceState(state, route, makeFix([72.8200, 22.5982]));
    const s2 = stepGuidanceState(s1, route, makeFix([72.8200, 22.5982]));
    expect(s2.currentStepIndex).toBe(s1.currentStepIndex);
    expect(s2.remainingDistanceMeters).toBe(s1.remainingDistanceMeters);
    expect(s2.hasArrived).toBe(false);
  });

  it('5. watchForegroundPosition delivers live fixes in RAM without console logging and cleans up on remove()', async () => {
    reqPermMock.mockResolvedValue({ status: 'granted' });
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});

    let capturedCb: ((loc: unknown) => void) | null = null;
    watchPositionMock.mockImplementation(async (_opts: unknown, cb: (loc: unknown) => void) => {
      capturedCb = cb;
      return { remove: watchRemoveMock };
    });

    const received: FieldGPSTelemetry[] = [];
    const handle = await locationService.watchForegroundPosition(
      (t) => received.push(t),
      () => {},
    );

    expect(watchPositionMock).toHaveBeenCalledTimes(1);
    capturedCb!({
      coords: { longitude: 72.8201, latitude: 22.5983, accuracy: 8, altitude: null, heading: 10 },
      timestamp: 1700000000000,
    });

    expect(received).toHaveLength(1);
    expect(received[0]!.coordinates).toEqual([72.8201, 22.5983]);
    expect(received[0]!.accuracyState).toBe(GPSAccuracyState.GOOD);

    handle.remove();
    expect(watchRemoveMock).toHaveBeenCalledTimes(1);
    expect(logSpy).not.toHaveBeenCalled();
    expect(infoSpy).not.toHaveBeenCalled();
  });
});
