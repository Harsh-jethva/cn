import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  FieldGPSTelemetry,
  GPSAccuracyState,
  LocationVerificationStatus,
  OriginSource,
} from '@campusnav/shared';

const SENTINEL_LON = 72.8173924;
const SENTINEL_LAT = 22.5941837;
const SENTINEL_OFF_LON = 72.8189123;
const SENTINEL_OFF_LAT = 22.5956789;
const SENTINEL_ACCURACY = 7.42;

const {
  sqlWrites,
  secureWrites,
  fileWrites,
  reqPermMock,
  getCurrentPosMock,
  watchPosMock,
  watchRemoveMock,
} = vi.hoisted(() => ({
  sqlWrites: [] as { sql: string; params: unknown[] }[],
  secureWrites: [] as { key: string; value: string }[],
  fileWrites: [] as { uri: string; contents: string }[],
  reqPermMock: vi.fn(),
  getCurrentPosMock: vi.fn(),
  watchPosMock: vi.fn(),
  watchRemoveMock: vi.fn(),
}));

const mockDb = {
  execAsync: vi.fn(async (sql: string) => {
    sqlWrites.push({ sql, params: [] });
  }),
  runAsync: vi.fn(async (sql: string, params: unknown[] = []) => {
    sqlWrites.push({ sql, params });
    return { changes: 0 };
  }),
  getFirstAsync: vi.fn(async () => null),
};

vi.mock('expo-sqlite', () => ({
  openDatabaseAsync: vi.fn(async () => mockDb),
}));

vi.mock('expo-secure-store', () => ({
  setItemAsync: vi.fn(async (key: string, value: string) => {
    secureWrites.push({ key, value });
  }),
  getItemAsync: vi.fn(async () => null),
  deleteItemAsync: vi.fn(async () => {}),
}));

vi.mock('expo-file-system', () => ({
  writeAsStringAsync: vi.fn(async (uri: string, contents: string) => {
    fileWrites.push({ uri, contents });
  }),
}));

vi.mock('expo-location', () => ({
  Accuracy: { High: 5 },
  requestForegroundPermissionsAsync: (...args: unknown[]) => reqPermMock(...args),
  getCurrentPositionAsync: (...args: unknown[]) => getCurrentPosMock(...args),
  watchPositionAsync: (...args: unknown[]) => watchPosMock(...args),
}));

vi.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  StyleSheet: { create: (s: unknown) => s },
  TouchableOpacity: 'TouchableOpacity',
}));

vi.mock('../src/services/api.client', () => ({
  apiFetch: vi.fn(),
}));

import { LocationService } from '../src/services/location.service';
import {
  applyRerouteToGuidanceState,
  createInitialGuidanceState,
  stepGuidanceState,
} from '../src/navigation/live-guidance-engine';
import { NavigationCacheService } from '../src/services/navigation-cache.service';
import { calculatePedestrianRoute, RouteResponseData } from '../src/services/navigation.api';
import * as apiClient from '../src/services/api.client';
import { NAVIGATION_THRESHOLDS } from '../src/config/navigation-thresholds';
import { ErrorBoundary } from '../src/components/ErrorBoundary';

function makeGpsOriginRoute(): RouteResponseData {
  const p0: [number, number] = [SENTINEL_LON, SENTINEL_LAT];
  const p1: [number, number] = [SENTINEL_LON, 22.5960];
  const p2: [number, number] = [72.8205, 22.5989];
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
      routeId: 'route-gps-secret',
      status: 'ROUTE_FOUND',
      origin: {
        type: 'GPS',
        graphNodeId: 'PLANAR-NODE-0005',
        accuracyMeters: SENTINEL_ACCURACY,
        snappedCoordinates: p0,
      },
      destination: {
        type: 'FACILITY',
        facilityId: 'CHARUSAT-LOC-ADMIN',
        graphNodeId: 'PLANAR-NODE-0015',
        coordinates: p2,
      },
      graphComponentId: 1,
      distanceMeters: 420,
      estimatedDurationSeconds: 313,
      totalDistanceMeters: 420,
      totalDurationSeconds: 313,
      pathNodeIds: ['PLANAR-NODE-0005', 'PLANAR-NODE-0015'],
      pathEdgeIds: ['PLANAR-EDGE-0001'],
      isAccessible: false,
      geometry: { type: 'LineString', coordinates: [p0, p1, p2] },
      legs: [],
      maneuvers: [
        {
          stepIndex: 0,
          maneuverType: 'START',
          instruction: 'Head north toward Admin',
          distanceMeters: 200,
          startCoordinates: p0,
          endCoordinates: p1,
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

describe('Phase 3B — Zero-Trace Privacy Verification', () => {
  const originalDev = (globalThis as Record<string, unknown>).__DEV__;

  beforeEach(() => {
    sqlWrites.length = 0;
    secureWrites.length = 0;
    fileWrites.length = 0;
    vi.clearAllMocks();
  });

  afterEach(() => {
    (globalThis as Record<string, unknown>).__DEV__ = originalDev;
    vi.restoreAllMocks();
  });

  it('1. Fails if live GPS coordinates, accuracy, or GPS-origin routes reach SQLite, SecureStore, FileSystem, or console logs', async () => {
    const consoleCalls: string[] = [];
    const recordConsole =
      (level: string) =>
      (...args: unknown[]) => {
        consoleCalls.push(`${level}:${JSON.stringify(args)}`);
      };

    vi.spyOn(console, 'log').mockImplementation(recordConsole('log'));
    vi.spyOn(console, 'info').mockImplementation(recordConsole('info'));
    vi.spyOn(console, 'warn').mockImplementation(recordConsole('warn'));
    vi.spyOn(console, 'error').mockImplementation(recordConsole('error'));
    vi.spyOn(console, 'debug').mockImplementation(recordConsole('debug'));

    reqPermMock.mockResolvedValue({ status: 'granted' });
    getCurrentPosMock.mockResolvedValue({
      coords: {
        longitude: SENTINEL_LON,
        latitude: SENTINEL_LAT,
        accuracy: SENTINEL_ACCURACY,
        altitude: 35,
        heading: 180,
      },
      timestamp: 1700000000000,
    });

    let watchCallback: ((loc: unknown) => void) | null = null;
    watchPosMock.mockImplementation(async (_opts: unknown, cb: (loc: unknown) => void) => {
      watchCallback = cb;
      return { remove: watchRemoveMock };
    });

    // Step A: One-shot GPS capture + foreground watch in RAM only
    const locService = new LocationService();
    const initialFix = await locService.getCurrentTelemetry();
    expect(initialFix.success).toBe(true);

    const streamFixes: FieldGPSTelemetry[] = [];
    const watchHandle = await locService.watchForegroundPosition(
      (t) => streamFixes.push(t),
      () => {},
    );

    for (let i = 0; i < 3; i++) {
      watchCallback!({
        coords: {
          longitude: SENTINEL_OFF_LON,
          latitude: SENTINEL_OFF_LAT,
          accuracy: SENTINEL_ACCURACY,
          altitude: null,
          heading: 90,
        },
        timestamp: 1700000002000 + i * 2000,
      });
    }
    expect(streamFixes).toHaveLength(3);

    // Step B: Drive off-route state machine & reroute API call
    const initialRoute = makeGpsOriginRoute();
    let guidance = createInitialGuidanceState(initialRoute);
    for (let i = 0; i < 3; i++) {
      guidance = stepGuidanceState(
        guidance,
        initialRoute,
        streamFixes[i]!,
        NAVIGATION_THRESHOLDS,
        10_000 + i * 2000,
      );
    }
    expect(guidance.shouldRequestReroute).toBe(true);
    expect(JSON.stringify(guidance)).not.toContain(String(SENTINEL_OFF_LON));
    expect(JSON.stringify(guidance)).not.toContain(String(SENTINEL_OFF_LAT));

    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce({
      success: true,
      status: 'ROUTE_FOUND',
      navigationAvailable: true,
      facilityId: 'CHARUSAT-LOC-ADMIN',
      timestamp: '2026-12-03T00:00:00.000Z',
      route: initialRoute.route,
    });

    const rerouted = await calculatePedestrianRoute({
      originType: 'GPS',
      originSource: OriginSource.LIVE_GPS,
      originCoordinates: [SENTINEL_OFF_LON, SENTINEL_OFF_LAT],
      originAccuracyMeters: SENTINEL_ACCURACY,
      destinationLocationId: 'CHARUSAT-LOC-ADMIN',
    });
    guidance = applyRerouteToGuidanceState(guidance, rerouted);

    // Step C: Attempt to persist GPS-origin route via every possible parameter variation -> ALL must be rejected
    const cacheService = new NavigationCacheService();
    cacheService.resetConnectionForTesting();

    await expect(
      cacheService.saveManualRoute(
        {
          originType: 'GPS',
          originSource: OriginSource.LIVE_GPS,
          originCoordinates: [SENTINEL_OFF_LON, SENTINEL_OFF_LAT],
          originAccuracyMeters: SENTINEL_ACCURACY,
          destinationLocationId: 'CHARUSAT-LOC-ADMIN',
        },
        rerouted,
      ),
    ).resolves.toBe(false);

    // Even if caller omitted originType/originSource but accuracy or route.origin.type is GPS -> rejected
    await expect(
      cacheService.saveManualRoute(
        {
          originCoordinates: [SENTINEL_LON, SENTINEL_LAT],
          destinationLocationId: 'CHARUSAT-LOC-ADMIN',
        },
        rerouted,
      ),
    ).resolves.toBe(false);

    await expect(
      cacheService.saveManualRoute(
        {
          originSource: OriginSource.MANUAL_VENUE,
          originEntityId: 'CHARUSAT-LOC-ADMIN',
          originAccuracyMeters: SENTINEL_ACCURACY,
          destinationLocationId: 'CHARUSAT-LOC-ADMIN',
        },
        rerouted,
      ),
    ).resolves.toBe(false);

    watchHandle.remove();

    // Step D: ErrorBoundary under non-DEV never logs error coordinates
    (globalThis as Record<string, unknown>).__DEV__ = false;
    const boundary = new ErrorBoundary({ children: null });
    boundary.componentDidCatch(
      new Error(`Crash at [${SENTINEL_LON}, ${SENTINEL_LAT}] acc=${SENTINEL_ACCURACY}`),
      { componentStack: '' },
    );

    // ZERO-TRACE ASSERTIONS across all sinks
    const forbiddenTokens = [
      String(SENTINEL_LON),
      String(SENTINEL_LAT),
      String(SENTINEL_OFF_LON),
      String(SENTINEL_OFF_LAT),
      String(SENTINEL_ACCURACY),
      'LIVE_GPS',
      'route-gps-secret',
    ];

    const allSinkPayloads = [
      ...sqlWrites.map((w) => `${w.sql} ${JSON.stringify(w.params)}`),
      ...secureWrites.map((s) => `${s.key}:${s.value}`),
      ...fileWrites.map((f) => `${f.uri}:${f.contents}`),
      ...consoleCalls,
    ];

    for (const sinkText of allSinkPayloads) {
      for (const token of forbiddenTokens) {
        expect(sinkText).not.toContain(token);
      }
    }

    const routeTableWrites = sqlWrites.filter((w) =>
      w.sql.includes('INSERT INTO cached_manual_route'),
    );
    expect(routeTableWrites).toHaveLength(0);
    expect(consoleCalls).toHaveLength(0);
    expect(secureWrites).toHaveLength(0);
    expect(fileWrites).toHaveLength(0);
  });

  it('2. Static source audit confirms zero console logging in navigation, cache, guidance, and API client modules', () => {
    const filesToAudit = [
      '../src/services/location.service.ts',
      '../src/services/navigation-cache.service.ts',
      '../src/services/navigation.api.ts',
      '../src/services/api.client.ts',
      '../src/navigation/live-guidance-engine.ts',
      '../src/components/map/LiveGuidanceOverlay.tsx',
      '../src/screens/NavigationScreen.tsx',
    ];

    for (const relPath of filesToAudit) {
      const src = fs.readFileSync(path.resolve(__dirname, relPath), 'utf8');
      expect(src).not.toMatch(/console\.(log|info|warn|error|debug)\s*\(/);
    }
  });
});
