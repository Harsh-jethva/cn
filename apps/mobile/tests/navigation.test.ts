import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  searchCampusLocations,
  getLocationDetails,
  calculatePedestrianRoute,
  getCampusMapFeatures,
  resolveCanonicalFacilityId,
  RouteResponseData,
} from '../src/services/navigation.api';
import * as apiClient from '../src/services/api.client';
import {
  LocationVerificationStatus,
  OriginSource,
  CampusRouteResponseDto,
} from '@campusnav/shared';

vi.mock('../src/services/api.client', () => ({
  apiFetch: vi.fn(),
  mobileEnv: { apiUrl: 'http://127.0.0.1:4000/api/v1' },
}));

describe('Phase 7.1 Mobile Routing API Migration & Safety UI Unit Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockVerifiedRouteDto: CampusRouteResponseDto = {
    success: true,
    status: 'ROUTE_FOUND',
    navigationAvailable: true,
    facilityId: 'CHARUSAT-LOC-CSPIT-BLDG1',
    timestamp: '2026-10-26T10:00:00.000Z',
    route: {
      routeId: 'route-test-123',
      status: 'ROUTE_FOUND',
      origin: {
        type: 'GPS',
        graphNodeId: 'PLANAR-NODE-GATE-01',
        accuracyMeters: 5.0,
        snappedCoordinates: [72.8201, 22.5991],
      },
      destination: {
        type: 'FACILITY',
        facilityId: 'CHARUSAT-LOC-CSPIT-BLDG1',
        entranceId: 'ENT-CSPIT-01',
        graphNodeId: 'PLANAR-NODE-0012',
        coordinates: [72.8205, 22.5996],
      },
      graphComponentId: 1,
      distanceMeters: 145.5,
      estimatedDurationSeconds: 112,
      geometry: {
        type: 'LineString',
        coordinates: [
          [72.8201, 22.5991],
          [72.8203, 22.5994],
          [72.8205, 22.5996],
        ],
      },
      legs: [
        {
          fromNodeId: 'PLANAR-NODE-GATE-01',
          toNodeId: 'PLANAR-NODE-0012',
          edgeId: 'PLANAR-EDGE-0001',
          distanceMeters: 145.5,
          durationSeconds: 112,
          isAccessible: true,
          geometry: [
            [72.8201, 22.5991],
            [72.8205, 22.5996],
          ],
        },
      ],
      maneuvers: [
        {
          stepIndex: 1,
          maneuverType: 'DEPART',
          instruction: 'Head north from Gate 1',
          distanceMeters: 145.5,
          startCoordinates: [72.8201, 22.5991],
          endCoordinates: [72.8205, 22.5996],
        },
      ],
      warnings: [],
      verification: {
        originVerified: true,
        destinationVerified: true,
        networkVerified: true,
        datasetVersion: 'Phase 5 Zero-Survey QA Release',
        unverifiedCadUsed: false,
      },
      accessibility: {
        isWheelchairAccessible: false,
        mode: 'STANDARD',
      },
      routingDataVersion: '1.0.0',
      routingEngineVersion: '1.0.0',
    },
  };

  const mockApproachRouteDto: CampusRouteResponseDto = {
    success: true,
    status: 'ROUTE_FOUND',
    navigationAvailable: true,
    facilityId: 'CHARUSAT-LOC-ADMIN',
    timestamp: '2026-10-26T10:00:00.000Z',
    route: {
      routeId: 'route-admin-approach',
      status: 'ROUTE_FOUND',
      origin: {
        type: 'GATE',
        graphNodeId: 'PLANAR-NODE-GATE-01',
      },
      destination: {
        type: 'FACILITY',
        facilityId: 'CHARUSAT-LOC-ADMIN',
        graphNodeId: 'PLANAR-NODE-0015',
        coordinates: [72.8207, 22.5995],
      },
      graphComponentId: 1,
      distanceMeters: 240.0,
      estimatedDurationSeconds: 185,
      geometry: {
        type: 'LineString',
        coordinates: [
          [72.8201, 22.5991],
          [72.8207, 22.5995],
        ],
      },
      legs: [
        {
          fromNodeId: 'PLANAR-NODE-GATE-01',
          toNodeId: 'PLANAR-NODE-0015',
          edgeId: 'PLANAR-EDGE-0002',
          distanceMeters: 240.0,
          durationSeconds: 185,
          isAccessible: false,
          geometry: [
            [72.8201, 22.5991],
            [72.8207, 22.5995],
          ],
        },
      ],
      maneuvers: [],
      warnings: [
        'OUTDOOR APPROACH GUIDANCE ONLY: Route terminates at nearest walkable approach point. Exact physical entrance is unverified on ground; door-to-door navigation is not authorized.',
      ],
      verification: {
        originVerified: true,
        destinationVerified: false,
        networkVerified: true,
        datasetVersion: 'Phase 5 Zero-Survey QA Release',
        unverifiedCadUsed: false,
      },
      accessibility: {
        isWheelchairAccessible: false,
        mode: 'STANDARD',
      },
      routingDataVersion: '1.0.0',
      routingEngineVersion: '1.0.0',
    },
  };

  const mockIiimPromenadeRouteDto: CampusRouteResponseDto = {
    success: true,
    status: 'ROUTE_FOUND',
    navigationAvailable: true,
    facilityId: 'CHARUSAT-LOC-IIIM',
    timestamp: '2026-10-26T10:00:00.000Z',
    route: {
      routeId: 'route-iiim-promenade',
      status: 'ROUTE_FOUND',
      origin: {
        type: 'GATE',
        graphNodeId: 'PLANAR-NODE-GATE-01',
      },
      destination: {
        type: 'FACILITY',
        facilityId: 'CHARUSAT-LOC-IIIM',
        graphNodeId: 'PLANAR-NODE-0043',
        coordinates: [72.8198, 22.6002],
      },
      graphComponentId: 1,
      distanceMeters: 310.0,
      estimatedDurationSeconds: 238,
      geometry: {
        type: 'LineString',
        coordinates: [
          [72.8201, 22.5991],
          [72.8198, 22.6002],
        ],
      },
      legs: [
        {
          fromNodeId: 'PLANAR-NODE-GATE-01',
          toNodeId: 'PLANAR-NODE-0043',
          edgeId: 'PLANAR-EDGE-0010',
          distanceMeters: 310.0,
          durationSeconds: 238,
          isAccessible: false,
          geometry: [
            [72.8201, 22.5991],
            [72.8198, 22.6002],
          ],
        },
      ],
      maneuvers: [],
      warnings: [
        'Route traverses official CAD corridors not yet surveyed on ground.',
        'ZONAL PROMENADE WAYPOINT ONLY: Route terminates at Central Vista outer promenade (118.8m from IIIM building). This is NOT a building entrance or facade arrival.',
      ],
      verification: {
        originVerified: true,
        destinationVerified: false,
        networkVerified: false,
        datasetVersion: 'Phase 5 Zero-Survey QA Release',
        unverifiedCadUsed: true,
      },
      accessibility: {
        isWheelchairAccessible: false,
        mode: 'STANDARD',
      },
      routingDataVersion: '1.0.0',
      routingEngineVersion: '1.0.0',
    },
  };

  it('1. searchCampusLocations fetches matching locations from API', async () => {
    const mockLocations = [
      {
        id: 'bldg_cspit',
        name: 'Chandubhai S Patel Institute of Technology',
        code: 'CSPIT',
        coordinates: [72.8202, 22.5902] as [number, number],
        verificationStatus: LocationVerificationStatus.VERIFIED,
        isActive: true,
        exteriorEntranceIds: ['ent_cspit_main'],
      },
    ];

    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce({
      success: true,
      data: mockLocations,
    });

    const results = await searchCampusLocations('CSPIT');
    expect(apiClient.apiFetch).toHaveBeenCalledWith('/navigation/locations?query=CSPIT');
    expect(results).toEqual(mockLocations);
    expect(results[0].verificationStatus).toBe(LocationVerificationStatus.VERIFIED);
  });

  it('2. getLocationDetails retrieves building details and exterior entrances', async () => {
    const mockDetails = {
      building: {
        id: 'bldg_cspit',
        name: 'CSPIT',
        code: 'CSPIT',
        coordinates: [72.8202, 22.5902] as [number, number],
        verificationStatus: LocationVerificationStatus.VERIFIED,
        isActive: true,
        exteriorEntranceIds: ['ent_1'],
      },
      entrances: [
        {
          id: 'ent_1',
          buildingId: 'bldg_cspit',
          name: 'Main Gate',
          coordinates: [72.8201, 22.5901] as [number, number],
          isPedestrianAccessible: true,
          isAccessibilityCompatible: true,
          verificationStatus: LocationVerificationStatus.VERIFIED,
          isActive: true,
        },
      ],
    };

    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce({
      success: true,
      data: mockDetails,
    });

    const res = await getLocationDetails('bldg_cspit');
    expect(apiClient.apiFetch).toHaveBeenCalledWith('/navigation/locations/bldg_cspit');
    expect(res.building.id).toBe('bldg_cspit');
    expect(res.entrances).toHaveLength(1);
  });

  it('3. calculatePedestrianRoute serializes CampusRouteRequestDto and calls POST /navigation/routes', async () => {
    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce(mockVerifiedRouteDto);

    const result = await calculatePedestrianRoute(
      {
        originCoordinates: [72.8201, 22.5991],
        originAccuracyMeters: 5.0,
        destinationLocationId: 'bldg-cspit-001',
        requireAccessible: false,
      },
      'test-jwt-token',
    );

    expect(apiClient.apiFetch).toHaveBeenCalledWith(
      '/navigation/routes',
      expect.objectContaining({
        method: 'POST',
        authToken: 'test-jwt-token',
        body: JSON.stringify({
          origin: {
            type: 'GPS',
            latitude: 22.5991,
            longitude: 72.8201,
            accuracyMeters: 5.0,
          },
          destination: {
            type: 'FACILITY',
            facilityId: 'CHARUSAT-LOC-CSPIT-BLDG1',
          },
          accessibilityMode: false,
          routingMode: 'VERIFIED_ONLY',
        }),
      }),
    );

    expect(result.destinationVerified).toBe(true);
    expect(result.isApproachOnly).toBe(false);
    expect(result.isOuterWaypoint).toBe(false);
    expect(result.route.totalDistanceMeters).toBe(145.5);
    expect(result.route.geometry.coordinates).toHaveLength(3);
    expect(result.destinationEntrance.name).toBe('Entrance ENT-CSPIT-01');
  });

  it('4. calculatePedestrianRoute serializes GATE origin properly', async () => {
    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce(mockApproachRouteDto);

    const result = await calculatePedestrianRoute(
      {
        originGateId: 'GATE-01',
        originType: 'GATE',
        destinationLocationId: 'CHARUSAT-LOC-ADMIN',
      },
      'test-jwt-token',
    );

    expect(apiClient.apiFetch).toHaveBeenCalledWith(
      '/navigation/routes',
      expect.objectContaining({
        method: 'POST',
        authToken: 'test-jwt-token',
        body: JSON.stringify({
          origin: {
            type: 'GATE',
            gateId: 'GATE-01',
          },
          destination: {
            type: 'FACILITY',
            facilityId: 'CHARUSAT-LOC-ADMIN',
          },
          accessibilityMode: false,
          routingMode: 'VERIFIED_ONLY',
        }),
      }),
    );

    expect(result.route.totalDistanceMeters).toBe(240.0);
  });

  it('5. calculatePedestrianRoute parses outdoor approach route and flags isApproachOnly', async () => {
    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce(mockApproachRouteDto);

    const result = await calculatePedestrianRoute({
      originGateId: 'GATE-01',
      originType: 'GATE',
      destinationLocationId: 'CHARUSAT-LOC-ADMIN',
    });

    expect(result.destinationVerified).toBe(false);
    expect(result.isApproachOnly).toBe(true);
    expect(result.isOuterWaypoint).toBe(false);
    expect(result.arrivalPointLabel).toBe('Outdoor Approach Point (Unverified Doorway)');
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain('OUTDOOR APPROACH GUIDANCE ONLY');
    expect(result.destinationEntrance.isApproachOnly).toBe(true);
  });

  it('6. calculatePedestrianRoute parses IIIM promenade waypoint and NEVER labels it as an entrance', async () => {
    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce(mockIiimPromenadeRouteDto);

    const result = await calculatePedestrianRoute({
      originGateId: 'GATE-01',
      originType: 'GATE',
      destinationLocationId: 'CHARUSAT-LOC-IIIM',
    });

    expect(result.destinationVerified).toBe(false);
    expect(result.isOuterWaypoint).toBe(true);
    expect(result.isApproachOnly).toBe(false);
    expect(result.arrivalPointLabel).toBe(
      'Central Vista Promenade Waypoint (118.8m from IIIM)',
    );
    // Anti-fabrication check: Label must NEVER claim to be an entrance
    expect(result.arrivalPointLabel.toLowerCase()).not.toContain('entrance');
    expect(result.warnings.some((w) => w.includes('ZONAL PROMENADE WAYPOINT'))).toBe(true);
    expect(result.warnings.some((w) => w.includes('CAD'))).toBe(true);
    expect(result.destinationEntrance.isOuterWaypoint).toBe(true);
  });

  it('7. Rejects blocked facility without silent fallback to legacy MongoDB service', async () => {
    vi.mocked(apiClient.apiFetch).mockRejectedValueOnce(
      new Error(
        'Facility CHARUSAT-LOC-HOSPITAL is unreachable from campus gates; path audit identified 0 valid pedestrian edges.',
      ),
    );

    await expect(
      calculatePedestrianRoute({
        originGateId: 'GATE-01',
        originType: 'GATE',
        destinationLocationId: 'CHARUSAT-LOC-HOSPITAL',
      }),
    ).rejects.toThrow(
      'Facility CHARUSAT-LOC-HOSPITAL is unreachable from campus gates; path audit identified 0 valid pedestrian edges.',
    );
  });

  it('8. Rejects unauthorized service gate GATE-02 with explicit policy message', async () => {
    vi.mocked(apiClient.apiFetch).mockRejectedValueOnce(
      new Error(
        'GATE-02 is an internal service gate and cannot be used as an external public entrance. Public campus ingress must use GATE-01 (Main Entrance Gate).',
      ),
    );

    await expect(
      calculatePedestrianRoute({
        originGateId: 'GATE-02',
        originType: 'GATE',
        destinationLocationId: 'CHARUSAT-LOC-CSPIT-BLDG1',
      }),
    ).rejects.toThrow('GATE-02 is an internal service gate');
  });

  it('9. Rejects wheelchair routing when no verified accessible path exists', async () => {
    vi.mocked(apiClient.apiFetch).mockRejectedValueOnce(
      new Error(
        'No accessible pedestrian route found between origin and destination under ACCESSIBLE profile.',
      ),
    );

    await expect(
      calculatePedestrianRoute({
        originGateId: 'GATE-01',
        originType: 'GATE',
        destinationLocationId: 'CHARUSAT-LOC-ADMIN',
        requireAccessible: true,
      }),
    ).rejects.toThrow('No accessible pedestrian route found');
  });

  it('10. resolveCanonicalFacilityId normalizes known legacy IDs and preserves canonical IDs', () => {
    expect(resolveCanonicalFacilityId('bldg-cspit-001')).toBe('CHARUSAT-LOC-CSPIT-BLDG1');
    expect(resolveCanonicalFacilityId('bldg-depstar-001')).toBe('CHARUSAT-LOC-DEPSTAR');
    expect(resolveCanonicalFacilityId('admin')).toBe('CHARUSAT-LOC-ADMIN');
    expect(resolveCanonicalFacilityId('bldg_i2im')).toBe('CHARUSAT-LOC-IIIM');
    expect(resolveCanonicalFacilityId('bldg_iiim')).toBe('CHARUSAT-LOC-IIIM');
    expect(resolveCanonicalFacilityId('hospital')).toBe('CHARUSAT-LOC-HOSPITAL');
    expect(resolveCanonicalFacilityId('CHARUSAT-LOC-ARIP')).toBe('CHARUSAT-LOC-ARIP');
  });

  it('11. getCampusMapFeatures fetches buildings, entrances, and paths from /navigation/features', async () => {
    const mockFeatures = {
      buildings: [
        {
          id: 'bldg_cspit',
          name: 'CSPIT',
          code: 'CSPIT',
          coordinates: [72.8205, 22.5996] as [number, number],
          exteriorEntranceIds: ['ent_cspit_main'],
          verificationStatus: LocationVerificationStatus.VERIFIED,
          source: 'SRC_OFFICIAL',
          isActive: true,
        },
      ],
      entrances: [
        {
          id: 'ent_cspit_main',
          buildingId: 'bldg_cspit',
          name: 'Main Atrium Entrance',
          coordinates: [72.8194, 22.5993] as [number, number],
          isPedestrianAccessible: true,
          isAccessibilityCompatible: true,
          verificationStatus: LocationVerificationStatus.UNVERIFIED,
          source: 'SRC_CAMPUS_MAP',
          isActive: true,
        },
      ],
      paths: [
        {
          id: 'edge_gate1_admin',
          startNodeId: 'node_gate1',
          endNodeId: 'node_admin',
          geometry: [
            [72.8188, 22.5978],
            [72.8191, 22.5987],
          ] as [number, number][],
          distanceMeters: 110,
          isAccessible: true,
          surfaceType: 'Asphalt',
          verificationStatus: LocationVerificationStatus.UNVERIFIED,
          source: 'SRC_SUSTAINABILITY',
          isActive: true,
        },
      ],
    };

    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce({
      success: true,
      data: mockFeatures,
    });

    const features = await getCampusMapFeatures();
    expect(apiClient.apiFetch).toHaveBeenCalledWith('/navigation/features');
    expect(features.buildings).toHaveLength(1);
    expect(features.entrances).toHaveLength(1);
    expect(features.paths).toHaveLength(1);
  });

  it('12. getCampusMapFeatures handles empty campus features data', async () => {
    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce({
      success: true,
      data: { buildings: [], entrances: [], paths: [] },
    });

    const features = await getCampusMapFeatures();
    expect(features.buildings).toHaveLength(0);
    expect(features.entrances).toHaveLength(0);
    expect(features.paths).toHaveLength(0);
  });

  it('13. getCampusMapFeatures propagates API error for honest error state display', async () => {
    vi.mocked(apiClient.apiFetch).mockRejectedValueOnce(
      new Error('Failed to connect to campus API'),
    );

    await expect(getCampusMapFeatures()).rejects.toThrow('Failed to connect to campus API');
  });
});
