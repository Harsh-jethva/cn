import { describe, it, expect } from 'vitest';
import { RouteStatus, RoutingProfile, ManeuverType } from '@campusnav/shared';
import { CharusatPlanarGraph, EdgeValidationError } from './charusat-planar-graph.js';
import { CharusatAStarRouter } from './charusat-astar-router.js';
import { ManeuverGenerator } from './maneuver-generator.js';
import { OriginSnapper } from './origin-snapper.js';
import { EntranceRegistry } from './entrance-registry.js';

describe('Phase 3E: CHARUSAT Planar Graph & Routing Engine Unit Tests', () => {
  // Test fixture with 4 nodes in Component 1 and 1 node in Component 2
  const testNodeFeatures = [
    {
      type: 'Feature',
      properties: { nodeId: 'N1', componentId: 1, nodeType: 'GATE', degree: 1 },
      geometry: { coordinates: [72.82, 22.6] },
    },
    {
      type: 'Feature',
      properties: { nodeId: 'N2', componentId: 1, nodeType: 'INTERSECTION', degree: 2 },
      geometry: { coordinates: [72.821, 22.6] },
    },
    {
      type: 'Feature',
      properties: { nodeId: 'N3', componentId: 1, nodeType: 'ENDPOINT', degree: 1 },
      geometry: { coordinates: [72.822, 22.6] },
    },
    {
      type: 'Feature',
      properties: { nodeId: 'N4', componentId: 1, nodeType: 'ENDPOINT', degree: 1 },
      geometry: { coordinates: [72.821, 22.601] },
    },
    {
      type: 'Feature',
      properties: { nodeId: 'N_DISCONNECTED', componentId: 2, nodeType: 'ENDPOINT', degree: 0 },
      geometry: { coordinates: [72.825, 22.605] },
    },
  ];

  const testEdgeFeatures = [
    {
      type: 'Feature',
      properties: {
        edgeId: 'E1',
        fromNode: 'N1',
        toNode: 'N2',
        distanceMeters: 105.0,
        source: 'TEST',
        sourceId: 'E1',
        authority: 'SECONDARY',
        verificationStatus: 'VERIFIED',
        accessibility: 'ACCESSIBLE',
        componentId: 1,
      },
      geometry: {
        coordinates: [
          [72.82, 22.6],
          [72.821, 22.6],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        edgeId: 'E2',
        fromNode: 'N2',
        toNode: 'N3',
        distanceMeters: 105.0,
        source: 'TEST',
        sourceId: 'E2',
        authority: 'SECONDARY',
        verificationStatus: 'VERIFIED',
        accessibility: 'UNKNOWN',
        componentId: 1,
      },
      geometry: {
        coordinates: [
          [72.821, 22.6],
          [72.822, 22.6],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        edgeId: 'E3',
        fromNode: 'N2',
        toNode: 'N4',
        distanceMeters: 115.0,
        source: 'TEST_CAD',
        sourceId: 'E3',
        authority: 'AUTHORITATIVE',
        verificationStatus: 'OFFICIAL_UNVERIFIED',
        accessibility: 'UNKNOWN',
        componentId: 1,
      },
      geometry: {
        coordinates: [
          [72.821, 22.6],
          [72.821, 22.601],
        ],
      },
    },
  ];

  it('1. should construct CharusatPlanarGraph and validate node and edge integrity', () => {
    const graph = CharusatPlanarGraph.fromFeatures(testNodeFeatures, testEdgeFeatures);
    expect(graph.totalNodes).toBe(5);
    expect(graph.totalEdges).toBe(3);
    expect(graph.getNode('N1')?.coordinates).toEqual([72.82, 22.6]);
    expect(graph.getNeighbors('N2').length).toBe(3);
  });

  it('2. should fail fast with EdgeValidationError on corrupted graph data', () => {
    // Missing node reference
    expect(() =>
      CharusatPlanarGraph.fromFeatures(testNodeFeatures, [
        {
          type: 'Feature',
          properties: {
            edgeId: 'E_BAD',
            fromNode: 'N_NON_EXISTENT',
            toNode: 'N1',
            distanceMeters: 50,
          },
          geometry: {
            coordinates: [
              [72.82, 22.6],
              [72.821, 22.6],
            ],
          },
        },
      ]),
    ).toThrow(EdgeValidationError);

    // Negative distance
    expect(() =>
      CharusatPlanarGraph.fromFeatures(testNodeFeatures, [
        {
          type: 'Feature',
          properties: {
            edgeId: 'E_BAD_DIST',
            fromNode: 'N1',
            toNode: 'N2',
            distanceMeters: -10,
          },
          geometry: {
            coordinates: [
              [72.82, 22.6],
              [72.821, 22.6],
            ],
          },
        },
      ]),
    ).toThrow(EdgeValidationError);
  });

  it('3. should calculate shortest path using A* on verified network', () => {
    const graph = CharusatPlanarGraph.fromFeatures(testNodeFeatures, testEdgeFeatures);
    const router = new CharusatAStarRouter(graph);

    const result = router.findRoute('N1', 'N3', RoutingProfile.VERIFIED_ONLY);
    expect(result.status).toBe(RouteStatus.ROUTE_FOUND);
    expect(result.nodePath).toEqual(['N1', 'N2', 'N3']);
    expect(result.edgePath).toEqual(['E1', 'E2']);
    expect(result.distanceMeters).toBe(210.0);
    expect(result.unverifiedCadUsed).toBe(false);
  });

  it('4. should return identity route when origin equals destination', () => {
    const graph = CharusatPlanarGraph.fromFeatures(testNodeFeatures, testEdgeFeatures);
    const router = new CharusatAStarRouter(graph);

    const result = router.findRoute('N1', 'N1', RoutingProfile.VERIFIED_ONLY);
    expect(result.status).toBe(RouteStatus.ROUTE_FOUND);
    expect(result.nodePath).toEqual(['N1']);
    expect(result.edgePath).toEqual([]);
    expect(result.distanceMeters).toBe(0);
  });

  it('5. should reject unverified CAD geometry in VERIFIED_ONLY profile but permit it in DEFAULT', () => {
    const graph = CharusatPlanarGraph.fromFeatures(testNodeFeatures, testEdgeFeatures);
    const router = new CharusatAStarRouter(graph);

    // E3 to N4 is OFFICIAL_UNVERIFIED
    const verifiedResult = router.findRoute('N1', 'N4', RoutingProfile.VERIFIED_ONLY);
    expect(verifiedResult.status).toBe(RouteStatus.NO_ROUTE);

    const defaultResult = router.findRoute('N1', 'N4', RoutingProfile.DEFAULT);
    expect(defaultResult.status).toBe(RouteStatus.ROUTE_FOUND);
    expect(defaultResult.nodePath).toEqual(['N1', 'N2', 'N4']);
    expect(defaultResult.unverifiedCadUsed).toBe(true);
  });

  it('6. should strictly enforce accessibility filtering in ACCESSIBLE profile', () => {
    const graph = CharusatPlanarGraph.fromFeatures(testNodeFeatures, testEdgeFeatures);
    const router = new CharusatAStarRouter(graph);

    // E1 is ACCESSIBLE, E2 is UNKNOWN
    const accessibleResult = router.findRoute('N1', 'N2', RoutingProfile.ACCESSIBLE);
    expect(accessibleResult.status).toBe(RouteStatus.ROUTE_FOUND);

    const blockedResult = router.findRoute('N1', 'N3', RoutingProfile.ACCESSIBLE);
    expect(blockedResult.status).toBe(RouteStatus.NO_VERIFIED_ACCESSIBLE_ROUTE);
  });

  it('7. should detect component mismatch between disconnected graph components', () => {
    const graph = CharusatPlanarGraph.fromFeatures(testNodeFeatures, testEdgeFeatures);
    const router = new CharusatAStarRouter(graph);

    const result = router.findRoute('N1', 'N_DISCONNECTED', RoutingProfile.VERIFIED_ONLY);
    expect(result.status).toBe(RouteStatus.COMPONENT_MISMATCH);
  });

  it('8. should snap GPS origin to nearest graph node within campus bounds', () => {
    const graph = CharusatPlanarGraph.fromFeatures(testNodeFeatures, testEdgeFeatures);

    // Coordinate near N1 [72.82, 22.6]
    const snapResult = OriginSnapper.snapOrigin(graph, 22.6001, 72.82005, 5.0);
    expect(snapResult.success).toBe(true);
    expect(snapResult.status).toBe(RouteStatus.ROUTE_FOUND);
    expect(snapResult.originGraphNodeId).toBe('N1');
    expect(snapResult.originSnapDistanceMeters).toBeLessThan(25.0);
  });

  it('9. should reject GPS origin outside supported campus bounding box', () => {
    const graph = CharusatPlanarGraph.fromFeatures(testNodeFeatures, testEdgeFeatures);

    // Outside campus AOI
    const snapResult = OriginSnapper.snapOrigin(graph, 25.0, 72.82, 5.0);
    expect(snapResult.success).toBe(false);
    expect(snapResult.status).toBe(RouteStatus.ORIGIN_OUTSIDE_CAMPUS);
  });

  it('10. should reject GPS origin with degraded/excessive accuracy (> 30m)', () => {
    const graph = CharusatPlanarGraph.fromFeatures(testNodeFeatures, testEdgeFeatures);

    const snapResult = OriginSnapper.snapOrigin(graph, 22.6, 72.82, 45.0);
    expect(snapResult.success).toBe(false);
    expect(snapResult.status).toBe(RouteStatus.INVALID_ORIGIN);
  });

  it('11. should generate turn-by-turn maneuvers from geometry', () => {
    // Route from [72.82, 22.6] to [72.821, 22.6] to [72.821, 22.601] (East, then North = 90 deg Left turn)
    const coords: [number, number][] = [
      [72.82, 22.6],
      [72.821, 22.6],
      [72.821, 22.601],
    ];

    const maneuvers = ManeuverGenerator.generateManeuvers(coords);
    expect(maneuvers.length).toBe(3);
    expect(maneuvers[0].maneuverType).toBe(ManeuverType.START);
    expect(maneuvers[1].maneuverType).toBe(ManeuverType.TURN_LEFT);
    expect(maneuvers[2].maneuverType).toBe(ManeuverType.ARRIVE);
  });

  it('12. should reject facility destinations without verified exterior entrances', () => {
    const registry = EntranceRegistry.fromJson({
      facilities: [
        {
          facilityId: 'CHARUSAT-LOC-ADMIN',
          officialFacilityName: 'Central Administrative Building',
          category: 'Administration',
          buildingGeometrySource: 'CAD',
          currentEntranceStatus: 'MISSING',
          currentRoutingReadiness: 'APPROACH_ONLY',
          nearestGraphNode: 'N1',
          nearestGraphEdge: 'E1',
          nearestApproachPoint: [72.82, 22.6],
          approachDistanceMeters: 0,
          verificationRequired: true,
          verificationPriority: 'PRIORITY_1',
          candidateCount: 4,
          associatedCandidateIds: ['C1'],
          verifiedEntranceIds: [],
          doorRoutingStatus: 'BLOCKED_NO_VERIFIED_DOORWAY',
        },
      ],
    });

    const check = registry.verifyFacilityDestination('CHARUSAT-LOC-ADMIN');
    expect(check.validFacility).toBe(true);
    expect(check.isVerified).toBe(false);
    expect(check.status).toBe(RouteStatus.DESTINATION_ENTRANCE_UNVERIFIED);
  });

  it('13. should reject unknown facility ID', () => {
    const registry = EntranceRegistry.fromJson({ facilities: [] });
    const check = registry.verifyFacilityDestination('NON-EXISTENT-ID');
    expect(check.validFacility).toBe(false);
    expect(check.status).toBe(RouteStatus.INVALID_DESTINATION);
  });

  it('14. should accept live GPS accuracy at 5m, 15m, and 30m, but reject > 30m', () => {
    const graph = CharusatPlanarGraph.fromFeatures(testNodeFeatures, testEdgeFeatures);

    expect(OriginSnapper.snapOrigin(graph, 22.6001, 72.82005, 5.0).success).toBe(true);
    expect(OriginSnapper.snapOrigin(graph, 22.6001, 72.82005, 15.0).success).toBe(true);
    expect(OriginSnapper.snapOrigin(graph, 22.6001, 72.82005, 30.0).success).toBe(true);

    const rejected31 = OriginSnapper.snapOrigin(graph, 22.6001, 72.82005, 30.5);
    expect(rejected31.success).toBe(false);
    expect(rejected31.status).toBe(RouteStatus.INVALID_ORIGIN);
  });

  it('15. should enforce origin snap distance boundaries and support custom configured threshold', () => {
    const graph = CharusatPlanarGraph.fromFeatures(testNodeFeatures, testEdgeFeatures);

    // Node N1 is at [72.82, 22.6]
    // Point ~100m away
    const nearResult = OriginSnapper.snapOrigin(graph, 22.6008, 72.82, 5.0, 150.0);
    expect(nearResult.success).toBe(true);
    const actualDist = nearResult.originSnapDistanceMeters!;

    // At exact threshold
    const atThreshold = OriginSnapper.snapOrigin(graph, 22.6008, 72.82, 5.0, actualDist);
    expect(atThreshold.success).toBe(true);

    // Below threshold (threshold set strictly smaller than actual distance)
    const beyondThreshold = OriginSnapper.snapOrigin(graph, 22.6008, 72.82, 5.0, actualDist - 5.0);
    expect(beyondThreshold.success).toBe(false);
    expect(beyondThreshold.status).toBe(RouteStatus.ORIGIN_TOO_FAR_FROM_NETWORK);
  });

  it('16. should omit durationSeconds in maneuvers when walking speed is omitted', () => {
    const coords: [number, number][] = [
      [72.82, 22.6],
      [72.821, 22.6],
    ];

    const maneuversWithSpeed = ManeuverGenerator.generateManeuvers(coords, 1.34);
    expect(maneuversWithSpeed[0].durationSeconds).toBeDefined();

    const maneuversWithoutSpeed = ManeuverGenerator.generateManeuvers(coords, undefined);
    expect(maneuversWithoutSpeed[0].durationSeconds).toBeUndefined();
    expect(maneuversWithoutSpeed[1].durationSeconds).toBeUndefined();
  });

  it('17. should deduplicate repeated edge vertices and omit 0m phantom turns in maneuvers', () => {
    const dupGraph = CharusatPlanarGraph.fromFeatures(
      [
        {
          type: 'Feature',
          properties: { nodeId: 'A', componentId: 1, nodeType: 'GATE', degree: 1 },
          geometry: { coordinates: [72.82, 22.6] },
        },
        {
          type: 'Feature',
          properties: { nodeId: 'B', componentId: 1, nodeType: 'INTERSECTION', degree: 2 },
          geometry: { coordinates: [72.821, 22.6] },
        },
        {
          type: 'Feature',
          properties: { nodeId: 'C', componentId: 1, nodeType: 'ENDPOINT', degree: 1 },
          geometry: { coordinates: [72.822, 22.6] },
        },
      ],
      [
        {
          type: 'Feature',
          properties: {
            edgeId: 'EA',
            fromNode: 'A',
            toNode: 'B',
            distanceMeters: 103.0,
            verificationStatus: 'VERIFIED',
            accessibility: 'ACCESSIBLE',
            componentId: 1,
          },
          geometry: {
            coordinates: [
              [72.82, 22.6],
              [72.821, 22.6],
              [72.821, 22.6], // trailing duplicate inside edge geometry
            ],
          },
        },
        {
          type: 'Feature',
          properties: {
            edgeId: 'EB',
            fromNode: 'B',
            toNode: 'C',
            distanceMeters: 103.0,
            verificationStatus: 'VERIFIED',
            accessibility: 'ACCESSIBLE',
            componentId: 1,
          },
          geometry: {
            coordinates: [
              [72.821, 22.6],
              [72.821001, 22.6], // sub-meter (<1m) micro stub
              [72.822, 22.6],
            ],
          },
        },
      ],
    );

    const router = new CharusatAStarRouter(dupGraph);
    const result = router.findRoute('A', 'C', RoutingProfile.VERIFIED_ONLY);
    // Exact duplicate removed by router reconstruction
    expect(result.geometry.coordinates).toEqual([
      [72.82, 22.6],
      [72.821, 22.6],
      [72.821001, 22.6],
      [72.822, 22.6],
    ]);

    const maneuvers = ManeuverGenerator.generateManeuvers(result.geometry.coordinates, 1.34);
    // Collinear continuation merged + sub-meter stub dropped -> only START and ARRIVE
    expect(maneuvers).toHaveLength(2);
    expect(maneuvers[0]!.maneuverType).toBe(ManeuverType.START);
    expect(maneuvers[0]!.distanceMeters).toBeGreaterThan(200);
    expect(maneuvers[1]!.maneuverType).toBe(ManeuverType.ARRIVE);
  });

  it('18. should detect gradual rounded corners exceeding 45 degrees accumulated heading shift', () => {
    // 3 consecutive ~28 deg turns left = ~84 deg left total
    const curvedCoords: [number, number][] = [
      [72.8200, 22.6000],
      [72.8205, 22.6000], // due East (~90 deg)
      [72.8210, 22.60025], // ~63 deg
      [72.8213, 22.60065], // ~35 deg (accumulated delta from 90 deg is -55 deg -> TURN_LEFT)
    ];

    const maneuvers = ManeuverGenerator.generateManeuvers(curvedCoords);
    expect(maneuvers.some((m) => m.maneuverType === ManeuverType.TURN_LEFT)).toBe(true);
    for (let i = 0; i < maneuvers.length - 1; i++) {
      expect(maneuvers[i]!.distanceMeters).toBeGreaterThanOrEqual(1);
    }
  });
});
