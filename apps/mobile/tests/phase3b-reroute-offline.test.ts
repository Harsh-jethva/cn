import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  FieldGPSTelemetry,
  GPSAccuracyState,
  LocationVerificationStatus,
  NavigationState,
  OriginSource,
} from '@campusnav/shared';

interface SqlRecord {
  [key: string]: unknown;
}

const { featuresRows, routeRows, mockDb, openDatabaseAsyncMock } = vi.hoisted(() => {
  const featuresRows = new Map<string, SqlRecord>();
  const routeRows = new Map<string, SqlRecord>();

  const mockDb = {
    execAsync: vi.fn(async (_sql: string) => {}),
    runAsync: vi.fn(async (sql: string, params: unknown[] = []) => {
      if (sql.includes('DELETE FROM campus_features_cache WHERE datasetVersion != ?')) {
        const keepVersion = String(params[0]);
        for (const key of featuresRows.keys()) {
          if (key !== keepVersion) featuresRows.delete(key);
        }
      } else if (sql.includes('INSERT INTO campus_features_cache')) {
        featuresRows.set(String(params[0]), {
          datasetVersion: String(params[0]),
          etag: String(params[1]),
          payload: String(params[2]),
          cachedAt: String(params[3]),
        });
      } else if (sql.includes('DELETE FROM campus_features_cache')) {
        featuresRows.clear();
      } else if (sql.includes('INSERT INTO cached_manual_route')) {
        routeRows.set(String(params[0]), {
          cacheKey: String(params[0]),
          originType: String(params[1]),
          originSource: String(params[2]),
          destinationId: String(params[3]),
          requireAccessible: Number(params[4]),
          payload: String(params[5]),
          createdAt: String(params[6]),
          expiresAt: String(params[7]),
        });
      } else if (sql.includes('DELETE FROM cached_manual_route WHERE cacheKey = ?')) {
        routeRows.delete(String(params[0]));
      } else if (sql.includes('DELETE FROM cached_manual_route')) {
        routeRows.clear();
      }
      return { changes: 1 };
    }),
    getFirstAsync: vi.fn(async (sql: string, params: unknown[] = []) => {
      if (sql.includes('FROM campus_features_cache')) {
        const sorted = Array.from(featuresRows.values()).sort((a, b) =>
          String(b.cachedAt).localeCompare(String(a.cachedAt)),
        );
        return sorted[0] ?? null;
      }
      if (sql.includes('FROM cached_manual_route WHERE cacheKey = ?')) {
        return routeRows.get(String(params[0])) ?? null;
      }
      return null;
    }),
  };

  return {
    featuresRows,
    routeRows,
    mockDb,
    openDatabaseAsyncMock: vi.fn(async () => mockDb),
  };
});

vi.mock('expo-sqlite', () => ({
  openDatabaseAsync: openDatabaseAsyncMock,
}));

vi.mock('expo-secure-store', () => ({
  setItemAsync: vi.fn().mockResolvedValue(undefined),
  getItemAsync: vi.fn().mockResolvedValue(null),
  deleteItemAsync: vi.fn().mockResolvedValue(undefined),
}));

import {
  applyRerouteToGuidanceState,
  createInitialGuidanceState,
  stepGuidanceState,
} from '../src/navigation/live-guidance-engine';
import { NAVIGATION_THRESHOLDS } from '../src/config/navigation-thresholds';
import { NavigationCacheService } from '../src/services/navigation-cache.service';
import {
  CalculateRouteParams,
  CampusMapFeaturesData,
  fetchCampusMapFeaturesWithEtag,
  RouteResponseData,
} from '../src/services/navigation.api';
import { performLogoutCleanup } from '../src/state/auth.context';
import * as SecureStore from 'expo-secure-store';

function makeRouteData(
  originType: 'GATE' | 'GPS' = 'GATE',
  coords: [number, number][] = [
    [72.8200, 22.5980],
    [72.8200, 22.5989],
    [72.8205, 22.5989],
  ],
): RouteResponseData {
  const p0 = coords[0]!;
  const p1 = coords[1]!;
  const p2 = coords[2]!;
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
    arrivalPointLabel: 'Outdoor Approach Point (Unverified Doorway)',
    isApproachOnly: true,
    isOuterWaypoint: false,
    warnings: [],
    route: {
      routeId: `route-${originType.toLowerCase()}`,
      status: 'ROUTE_FOUND',
      origin:
        originType === 'GATE'
          ? { type: 'GATE', graphNodeId: 'PLANAR-NODE-GATE-01' }
          : { type: 'GPS', graphNodeId: 'PLANAR-NODE-0005', accuracyMeters: 6 },
      destination: {
        type: 'FACILITY',
        facilityId: 'CHARUSAT-LOC-ADMIN',
        graphNodeId: 'PLANAR-NODE-0015',
        coordinates: p2,
      },
      graphComponentId: 1,
      distanceMeters: 151,
      estimatedDurationSeconds: 113,
      totalDistanceMeters: 151,
      totalDurationSeconds: 113,
      pathNodeIds: ['PLANAR-NODE-GATE-01', 'PLANAR-NODE-0015'],
      pathEdgeIds: ['PLANAR-EDGE-0001'],
      isAccessible: false,
      geometry: { type: 'LineString', coordinates: coords },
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
        datasetVersion: 'gis-v1',
        unverifiedCadUsed: false,
      },
      accessibility: { isWheelchairAccessible: false, mode: 'STANDARD' },
      routingDataVersion: '1.0.0',
      routingEngineVersion: '1.0.0',
    },
  };
}

function makeFix(coordinates: [number, number], accuracyMeters = 5): FieldGPSTelemetry {
  return {
    coordinates,
    accuracyMeters,
    accuracyState: accuracyMeters <= 15 ? GPSAccuracyState.GOOD : GPSAccuracyState.LOW_ACCURACY,
    capturedAt: '2026-12-03T00:00:00.000Z',
  };
}

function makeSampleFeatures(version: string): CampusMapFeaturesData {
  return {
    datasetVersion: version,
    buildings: [
      {
        id: 'CHARUSAT-LOC-ADMIN',
        name: 'Central Administrative Building',
        code: 'ADMIN',
        coordinates: [72.8205, 22.5989],
        exteriorEntranceIds: [],
        verificationStatus: LocationVerificationStatus.VERIFIED,
        source: 'CHARUSAT_OFFICIAL_GREEN_AUDIT',
        isActive: true,
      },
    ],
    entrances: [],
    paths: [],
    gates: [],
    campusBoundary: null,
  };
}

describe('Phase 3B — Off-Route Rerouting & Versioned Offline Caching', () => {
  const originalFetch = global.fetch;
  let cacheService: NavigationCacheService;

  beforeEach(() => {
    featuresRows.clear();
    routeRows.clear();
    vi.clearAllMocks();
    cacheService = new NavigationCacheService();
    cacheService.resetConnectionForTesting();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('1. Off-route detection requires 3 consecutive usable fixes (>25m) before requesting reroute', () => {
    const route = makeRouteData('GATE');
    let state = createInitialGuidanceState(route);

    // ~50m east off the north-bound corridor [72.8200, 22.5980 -> 22.5989]
    const offRouteFix = makeFix([72.8205, 22.5984], 5);

    state = stepGuidanceState(state, route, offRouteFix, NAVIGATION_THRESHOLDS, 1000);
    expect(state.navState).toBe(NavigationState.OFF_ROUTE_WAITING);
    expect(state.consecutiveOffRouteCount).toBe(1);
    expect(state.shouldRequestReroute).toBe(false);

    state = stepGuidanceState(state, route, offRouteFix, NAVIGATION_THRESHOLDS, 3000);
    expect(state.navState).toBe(NavigationState.OFF_ROUTE_WAITING);
    expect(state.consecutiveOffRouteCount).toBe(2);
    expect(state.shouldRequestReroute).toBe(false);

    state = stepGuidanceState(state, route, offRouteFix, NAVIGATION_THRESHOLDS, 5000);
    expect(state.navState).toBe(NavigationState.OFF_ROUTE_WAITING);
    expect(state.shouldRequestReroute).toBe(true);
    expect(state.lastRerouteRequestedAtMs).toBe(5000);
    expect(state.consecutiveOffRouteCount).toBe(0);
  });

  it('2. Returning to corridor resets off-route confirmation count and clears OFF_ROUTE_WAITING', () => {
    const route = makeRouteData('GATE');
    let state = createInitialGuidanceState(route);
    const offRouteFix = makeFix([72.8205, 22.5984], 5);
    const onRouteFix = makeFix([72.82005, 22.5984], 5); // ~5m from polyline

    state = stepGuidanceState(state, route, offRouteFix, NAVIGATION_THRESHOLDS, 1000);
    state = stepGuidanceState(state, route, offRouteFix, NAVIGATION_THRESHOLDS, 3000);
    expect(state.consecutiveOffRouteCount).toBe(2);

    state = stepGuidanceState(state, route, onRouteFix, NAVIGATION_THRESHOLDS, 5000);
    expect(state.navState).toBe(NavigationState.NAVIGATING);
    expect(state.consecutiveOffRouteCount).toBe(0);
    expect(state.shouldRequestReroute).toBe(false);
  });

  it('3. Low-accuracy GPS jitter (>30m) off-corridor never increments off-route count or triggers reroute', () => {
    const route = makeRouteData('GATE');
    let state = createInitialGuidanceState(route);
    const jitterFix = makeFix([72.8210, 22.5984], 45);

    for (let t = 1000; t <= 9000; t += 2000) {
      state = stepGuidanceState(state, route, jitterFix, NAVIGATION_THRESHOLDS, t);
      expect(state.shouldRequestReroute).toBe(false);
      expect(state.consecutiveOffRouteCount).toBe(0);
      expect(state.gpsQualityWarning).toContain('Weak GPS signal');
    }
  });

  it('4. Reroute cooldown prevents duplicate reroute requests until REROUTE_COOLDOWN_MS elapses', () => {
    const route = makeRouteData('GATE');
    let state = createInitialGuidanceState(route);
    const offRouteFix = makeFix([72.8205, 22.5984], 5);

    // Trigger initial reroute at t = 10_000
    state = stepGuidanceState(state, route, offRouteFix, NAVIGATION_THRESHOLDS, 6000);
    state = stepGuidanceState(state, route, offRouteFix, NAVIGATION_THRESHOLDS, 8000);
    state = stepGuidanceState(state, route, offRouteFix, NAVIGATION_THRESHOLDS, 10000);
    expect(state.shouldRequestReroute).toBe(true);
    expect(state.lastRerouteRequestedAtMs).toBe(10000);

    // Stay off route during cooldown window (t = 12k, 14k, 16k, 22k < 25k)
    state = stepGuidanceState(state, route, offRouteFix, NAVIGATION_THRESHOLDS, 12000);
    state = stepGuidanceState(state, route, offRouteFix, NAVIGATION_THRESHOLDS, 14000);
    state = stepGuidanceState(state, route, offRouteFix, NAVIGATION_THRESHOLDS, 16000);
    expect(state.shouldRequestReroute).toBe(false);

    state = stepGuidanceState(state, route, offRouteFix, NAVIGATION_THRESHOLDS, 22000);
    expect(state.shouldRequestReroute).toBe(false);

    // Cooldown expired at t = 25_000 (10_000 + 15_000)
    state = stepGuidanceState(state, route, offRouteFix, NAVIGATION_THRESHOLDS, 25000);
    expect(state.shouldRequestReroute).toBe(true);
    expect(state.lastRerouteRequestedAtMs).toBe(25000);
  });

  it('5. applyRerouteToGuidanceState transitions cleanly onto recalculated route and preserves cooldown', () => {
    const oldRoute = makeRouteData('GATE');
    let state = createInitialGuidanceState(oldRoute);
    const offRouteFix = makeFix([72.8205, 22.5984], 5);

    state = stepGuidanceState(state, oldRoute, offRouteFix, NAVIGATION_THRESHOLDS, 1000);
    state = stepGuidanceState(state, oldRoute, offRouteFix, NAVIGATION_THRESHOLDS, 3000);
    state = stepGuidanceState(state, oldRoute, offRouteFix, NAVIGATION_THRESHOLDS, 5000);
    expect(state.shouldRequestReroute).toBe(true);

    const newGpsRoute = makeRouteData('GPS', [
      [72.8205, 22.5984],
      [72.8205, 22.5987],
      [72.8205, 22.5989],
    ]);
    state = applyRerouteToGuidanceState(state, newGpsRoute);
    expect(state.navState).toBe(NavigationState.NAVIGATING);
    expect(state.currentStepIndex).toBe(0);
    expect(state.lastRerouteRequestedAtMs).toBe(5000);
    expect(state.shouldRequestReroute).toBe(false);

    // Arrive along recalculated route
    state = stepGuidanceState(state, newGpsRoute, makeFix([72.8205, 22.59888], 5), NAVIGATION_THRESHOLDS, 7000);
    expect(state.navState).toBe(NavigationState.ARRIVED);
    expect(state.hasArrived).toBe(true);
  });

  it('6. SQLite caches campus features by datasetVersion, validates ETag/304, updates on newer version, and falls back offline', async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    // 1) Initial 200 OK -> persists gis-v1 in SQLite
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => '"gis-v1"' },
      json: async () => ({ success: true, data: makeSampleFeatures('gis-v1') }),
    });
    const first = await cacheService.loadCampusFeaturesCachedFirst(fetchCampusMapFeaturesWithEtag);
    expect(first.fromOfflineCache).toBe(false);
    expect(first.isNotModified).toBe(false);
    expect(first.features.datasetVersion).toBe('gis-v1');
    expect(featuresRows.has('gis-v1')).toBe(true);

    // 2) Second load sends If-None-Match: "gis-v1", gets 304 -> serves cached SQLite data
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 304,
      headers: { get: () => '"gis-v1"' },
    });
    const second = await cacheService.loadCampusFeaturesCachedFirst(fetchCampusMapFeaturesWithEtag);
    expect(second.isNotModified).toBe(true);
    expect(second.fromOfflineCache).toBe(false);
    expect(second.features.datasetVersion).toBe('gis-v1');
    expect(fetchMock.mock.calls[1]![1]).toEqual(
      expect.objectContaining({
        headers: expect.objectContaining({ 'If-None-Match': '"gis-v1"' }),
      }),
    );

    // 3) Network offline -> returns cached gis-v1 honestly marked fromOfflineCache
    fetchMock.mockRejectedValueOnce(new Error('Network request failed'));
    const offline = await cacheService.loadCampusFeaturesCachedFirst(fetchCampusMapFeaturesWithEtag);
    expect(offline.fromOfflineCache).toBe(true);
    expect(offline.features.datasetVersion).toBe('gis-v1');

    // 4) Newer dataset gis-v2 arrives -> replaces gis-v1 row cleanly
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => '"gis-v2"' },
      json: async () => ({ success: true, data: makeSampleFeatures('gis-v2') }),
    });
    const updated = await cacheService.loadCampusFeaturesCachedFirst(fetchCampusMapFeaturesWithEtag);
    expect(updated.features.datasetVersion).toBe('gis-v2');
    expect(featuresRows.has('gis-v1')).toBe(false);
    expect(featuresRows.has('gis-v2')).toBe(true);
  });

  it('7. Non-GPS (Gate / Building) routes cache in SQLite with expiry and clear on expiry or cancel/arrival/logout', async () => {
    const gateParams: CalculateRouteParams = {
      originType: 'GATE',
      originGateId: 'GATE-01',
      destinationLocationId: 'CHARUSAT-LOC-ADMIN',
      requireAccessible: false,
    };
    const gateRoute = makeRouteData('GATE');
    const t0 = 1_700_000_000_000;

    const savedGate = await cacheService.saveManualRoute(gateParams, gateRoute, 60_000, t0);
    expect(savedGate).toBe(true);
    expect(routeRows.size).toBe(1);

    // Before expiry -> hit
    const hit = await cacheService.getCachedManualRoute(gateParams, t0 + 30_000);
    expect(hit?.route.routeId).toBe('route-gate');

    // After expiry -> purged & null
    const expired = await cacheService.getCachedManualRoute(gateParams, t0 + 60_001);
    expect(expired).toBeNull();
    expect(routeRows.size).toBe(0);

    // Manual building origin -> cached safely without persisting origin.type='GPS'
    const buildingParams: CalculateRouteParams = {
      originSource: OriginSource.MANUAL_VENUE,
      originEntityId: 'CHARUSAT-LOC-CSPIT-BLDG1',
      originCoordinates: [72.8202, 22.5902],
      destinationLocationId: 'CHARUSAT-LOC-ADMIN',
    };
    const serverEchoedRoute = makeRouteData('GPS'); // simulates backend echoing type='GPS' on coordinate snap
    const savedBldg = await cacheService.saveManualRoute(buildingParams, serverEchoedRoute, 60_000, t0);
    expect(savedBldg).toBe(true);
    expect(routeRows.size).toBe(1);
    const storedRow = Array.from(routeRows.values())[0]!;
    expect(String(storedRow.payload)).not.toContain('"type":"GPS"');

    // Simulate cancel / arrival cleanup
    await cacheService.clearCachedRoutes();
    expect(routeRows.size).toBe(0);
    expect(await cacheService.getCachedManualRoute(buildingParams, t0 + 1000)).toBeNull();

    // Execute real performLogoutCleanup() -> wipes tokens and cached manual routes in SQLite
    await cacheService.saveManualRoute(gateParams, gateRoute, 60_000, t0);
    expect(routeRows.size).toBe(1);
    await performLogoutCleanup('jwt-token');
    expect(SecureStore.deleteItemAsync).toHaveBeenCalled();
    expect(routeRows.size).toBe(0);
  });
});
