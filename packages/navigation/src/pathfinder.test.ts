import { describe, it, expect, beforeEach } from 'vitest';
import { LocationVerificationStatus } from '@campusnav/shared';
import { PedestrianGraphNetwork } from './graph.js';
import { AStarPathfinder } from './pathfinder.js';
import { EntranceSelector } from './entrance-selector.js';

describe('Phase 3 Pedestrian Graph & A* Pathfinder Test Suite', () => {
  let graph: PedestrianGraphNetwork;

  beforeEach(() => {
    graph = new PedestrianGraphNetwork();

    /*
     * Synthetic Test Fixture Network Layout:
     * Node A (0,0) --- Edge AB (10m, accessible) ---> Node B (0, 0.0001)
     * Node B (0, 0.0001) --- Edge BC (15m, NOT accessible) ---> Node C (0, 0.0002)
     * Node B (0, 0.0001) --- Edge BD (12m, accessible) ---> Node D (0.0001, 0.0001)
     * Node D (0.0001, 0.0001) --- Edge DC (8m, accessible) ---> Node C (0, 0.0002)
     * Node Isolated (0.001, 0.001) [Unconnected]
     */

    graph.addNode({
      id: 'node_A',
      coordinates: [72.82, 22.59],
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    graph.addNode({
      id: 'node_B',
      coordinates: [72.8201, 22.5901],
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    graph.addNode({
      id: 'node_C',
      coordinates: [72.8202, 22.5902],
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    graph.addNode({
      id: 'node_D',
      coordinates: [72.8203, 22.5901],
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    graph.addNode({
      id: 'node_Isolated',
      coordinates: [72.825, 22.595],
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    // Edges
    graph.addEdge({
      id: 'edge_AB',
      startNodeId: 'node_A',
      endNodeId: 'node_B',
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

    graph.addEdge({
      id: 'edge_BC', // Direct but NOT accessible (e.g. stairs)
      startNodeId: 'node_B',
      endNodeId: 'node_C',
      geometry: [
        [72.8201, 22.5901],
        [72.8202, 22.5902],
      ],
      distanceMeters: 20,
      isAccessible: false,
      surfaceType: 'Stairs',
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    graph.addEdge({
      id: 'edge_BD',
      startNodeId: 'node_B',
      endNodeId: 'node_D',
      geometry: [
        [72.8201, 22.5901],
        [72.8203, 22.5901],
      ],
      distanceMeters: 25,
      isAccessible: true,
      surfaceType: 'Paved',
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    graph.addEdge({
      id: 'edge_DC',
      startNodeId: 'node_D',
      endNodeId: 'node_C',
      geometry: [
        [72.8203, 22.5901],
        [72.8202, 22.5902],
      ],
      distanceMeters: 20,
      isAccessible: true,
      surfaceType: 'Ramp',
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });
  });

  it('1. graph construction: should contain all valid nodes and edges', () => {
    expect(graph.nodes.size).toBe(5);
    expect(graph.edges.size).toBe(4);
  });

  it('2. invalid/missing edge references should be rejected during edge creation', () => {
    expect(() =>
      graph.addEdge({
        id: 'edge_invalid',
        startNodeId: 'node_A',
        endNodeId: 'node_NonExistent',
        geometry: [[72.82, 22.59]],
        distanceMeters: 20,
        isAccessible: true,
        surfaceType: 'Paved',
        verificationStatus: LocationVerificationStatus.VERIFIED,
        source: 'SYNTHETIC_TEST_FIXTURE',
        isActive: true,
      }),
    ).toThrow(/missing endNodeId/i);
  });

  it('3. A* shortest path: should find optimal path A -> B -> C when accessible filter is off', () => {
    const result = AStarPathfinder.findPath(graph, 'node_A', 'node_C', {
      requireAccessible: false,
    });
    expect(result.status).toBe('SUCCESS');
    expect(result.pathNodeIds).toEqual(['node_A', 'node_B', 'node_C']);
    expect(result.pathEdgeIds).toEqual(['edge_AB', 'edge_BC']);
    expect(result.totalDistanceMeters).toBe(40); // 20 + 20
  });

  it('4. accessibility filtering: should bypass stairs (Edge BC) and route A -> B -> D -> C when requireAccessible is true', () => {
    const result = AStarPathfinder.findPath(graph, 'node_A', 'node_C', { requireAccessible: true });
    expect(result.status).toBe('SUCCESS');
    expect(result.pathNodeIds).toEqual(['node_A', 'node_B', 'node_D', 'node_C']);
    expect(result.pathEdgeIds).toEqual(['edge_AB', 'edge_BD', 'edge_DC']);
    expect(result.totalDistanceMeters).toBe(65); // 20 + 25 + 20
  });

  it('5. accessibility routes never silently fall back to normal routes when no accessible route exists', () => {
    // Add isolated node E connected to D only via stairs (inaccessible)
    graph.addNode({
      id: 'node_E',
      coordinates: [72.8204, 22.5904],
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });
    graph.addEdge({
      id: 'edge_DE_stairs',
      startNodeId: 'node_D',
      endNodeId: 'node_E',
      geometry: [
        [72.8203, 22.5901],
        [72.8204, 22.5904],
      ],
      distanceMeters: 50,
      isAccessible: false, // Inaccessible
      surfaceType: 'Steep Stairs',
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    const result = AStarPathfinder.findPath(graph, 'node_A', 'node_E', { requireAccessible: true });
    expect(result.status).toBe('NO_ACCESSIBLE_ROUTE_FOUND');
    expect(result.pathNodeIds).toEqual([]);
    expect(result.geometry.coordinates).toEqual([]);
  });

  it('6. unreachable destination should return NO_ROUTE_FOUND', () => {
    const result = AStarPathfinder.findPath(graph, 'node_A', 'node_Isolated');
    expect(result.status).toBe('NO_ROUTE_FOUND');
    expect(result.pathNodeIds).toEqual([]);
  });

  it('7. origin equals destination should return 0-distance 1-node path', () => {
    const result = AStarPathfinder.findPath(graph, 'node_A', 'node_A');
    expect(result.status).toBe('SUCCESS');
    expect(result.pathNodeIds).toEqual(['node_A']);
    expect(result.totalDistanceMeters).toBe(0);
  });

  it('8. deterministic routing: running A* multiple times produces identical results', () => {
    const run1 = AStarPathfinder.findPath(graph, 'node_A', 'node_C');
    const run2 = AStarPathfinder.findPath(graph, 'node_A', 'node_C');
    expect(run1).toEqual(run2);
  });

  it('9. deprecated/inactive edges must be rejected or ignored during pathfinding', () => {
    graph.addNode({
      id: 'node_X',
      coordinates: [72.821, 22.591],
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    // Adding DEPRECATED edge must throw validation error
    expect(() =>
      graph.addEdge({
        id: 'edge_AX_deprecated',
        startNodeId: 'node_A',
        endNodeId: 'node_X',
        geometry: [
          [72.82, 22.59],
          [72.821, 22.591],
        ],
        distanceMeters: 5,
        isAccessible: true,
        surfaceType: 'Paved',
        verificationStatus: LocationVerificationStatus.DEPRECATED,
        source: 'SYNTHETIC_TEST_FIXTURE',
        isActive: true,
      }),
    ).toThrow(/deprecated or inactive/i);

    // Marking existing edge inactive causes pathfinder to ignore it
    const edgeAB = graph.edges.get('edge_AB')!;
    edgeAB.isActive = false;

    const result = AStarPathfinder.findPath(graph, 'node_A', 'node_C');
    expect(result.status).toBe('NO_ROUTE_FOUND');
  });

  it('10. unverified spatial data rejection: unverified node is rejected when allowUnverified is false', () => {
    graph.addNode({
      id: 'node_Unverified',
      coordinates: [72.822, 22.592],
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    const result = AStarPathfinder.findPath(graph, 'node_A', 'node_Unverified', {
      allowUnverified: false,
    });
    expect(result.status).toBe('UNVERIFIED_DATA_REJECTED');
  });

  it('11. entrance selection based on pedestrian route cost rather than straight-line distance', () => {
    const building = {
      id: 'bldg_1',
      name: 'Engineering Block',
      code: 'ENG',
      coordinates: [72.8202, 22.5902] as [number, number],
      exteriorEntranceIds: ['ent_east', 'ent_west'],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    };

    // Associate ent_east with node_C (distance via graph from A: 25m)
    // Associate ent_west with node_D (distance via graph from A: 22m)
    const entrances = [
      {
        id: 'ent_east',
        buildingId: 'bldg_1',
        name: 'East Entrance',
        coordinates: [72.8202, 22.5902] as [number, number],
        isPedestrianAccessible: true,
        isAccessibilityCompatible: true,
        verificationStatus: LocationVerificationStatus.VERIFIED,
        source: 'SYNTHETIC_TEST_FIXTURE',
        isActive: true,
      },
      {
        id: 'ent_west',
        buildingId: 'bldg_1',
        name: 'West Entrance',
        coordinates: [72.8203, 22.5901] as [number, number],
        isPedestrianAccessible: true,
        isAccessibilityCompatible: true,
        verificationStatus: LocationVerificationStatus.VERIFIED,
        source: 'SYNTHETIC_TEST_FIXTURE',
        isActive: true,
      },
    ];

    // Node D has associatedEntranceId = 'ent_west'
    const nodeD = graph.nodes.get('node_D')!;
    nodeD.associatedEntranceId = 'ent_west';

    // Node C has associatedEntranceId = 'ent_east'
    const nodeC = graph.nodes.get('node_C')!;
    nodeC.associatedEntranceId = 'ent_east';

    const selection = EntranceSelector.selectBestEntrance(graph, 'node_A', building, entrances);
    expect(selection).not.toBeNull();
    // Path to ent_east (via C) is 40m, path to ent_west (via D) is 45m -> East entrance selected!
    expect(selection?.selectedEntrance.id).toBe('ent_east');
    expect(selection?.bestRoute.totalDistanceMeters).toBe(40);
  });

  it('12. A* heuristic admissibility validation: edge distanceMeters strictly less than Haversine straight-line distance must be rejected', () => {
    // Add two distant nodes (~100 meters apart)
    graph.addNode({
      id: 'node_FarStart',
      coordinates: [72.82, 22.59],
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });
    graph.addNode({
      id: 'node_FarEnd',
      coordinates: [72.821, 22.591], // ~150 meters away
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    // Attempting to add an edge with invalid distanceMeters = 1m (far less than ~150m Haversine) must be rejected!
    expect(() =>
      graph.addEdge({
        id: 'edge_invalid_admissibility',
        startNodeId: 'node_FarStart',
        endNodeId: 'node_FarEnd',
        geometry: [
          [72.82, 22.59],
          [72.821, 22.591],
        ],
        distanceMeters: 1, // Physically impossible shortcut
        isAccessible: true,
        surfaceType: 'Paved',
        verificationStatus: LocationVerificationStatus.VERIFIED,
        source: 'SYNTHETIC_TEST_FIXTURE',
        isActive: true,
      }),
    ).toThrow(/violates A\* heuristic admissibility/i);
  });

  it('13. A* optimal path regression test: proves A* returns provably shortest path under documented cost model', () => {
    /*
     * Graph topology:
     * Node S -> Node X1 -> Node G (Path 1: 50m + 50m = 100m)
     * Node S -> Node Y1 -> Node Y2 -> Node G (Path 2: 10m + 10m + 10m = 30m)
     */
    const pathGraph = new PedestrianGraphNetwork();
    pathGraph.addNode({
      id: 'S',
      coordinates: [72.82, 22.59],
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });
    pathGraph.addNode({
      id: 'X1',
      coordinates: [72.8202, 22.5902],
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });
    pathGraph.addNode({
      id: 'Y1',
      coordinates: [72.82005, 22.59005],
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });
    pathGraph.addNode({
      id: 'Y2',
      coordinates: [72.8201, 22.5901],
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });
    pathGraph.addNode({
      id: 'G',
      coordinates: [72.8204, 22.5904],
      connectedEdgeIds: [],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    pathGraph.addEdge({
      id: 'e_S_X1',
      startNodeId: 'S',
      endNodeId: 'X1',
      geometry: [
        [72.82, 22.59],
        [72.8202, 22.5902],
      ],
      distanceMeters: 50,
      isAccessible: true,
      surfaceType: 'Paved',
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });
    pathGraph.addEdge({
      id: 'e_X1_G',
      startNodeId: 'X1',
      endNodeId: 'G',
      geometry: [
        [72.8202, 22.5902],
        [72.8204, 22.5904],
      ],
      distanceMeters: 50,
      isAccessible: true,
      surfaceType: 'Paved',
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    pathGraph.addEdge({
      id: 'e_S_Y1',
      startNodeId: 'S',
      endNodeId: 'Y1',
      geometry: [
        [72.82, 22.59],
        [72.82005, 22.59005],
      ],
      distanceMeters: 10,
      isAccessible: true,
      surfaceType: 'Paved',
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });
    pathGraph.addEdge({
      id: 'e_Y1_Y2',
      startNodeId: 'Y1',
      endNodeId: 'Y2',
      geometry: [
        [72.82005, 22.59005],
        [72.8201, 22.5901],
      ],
      distanceMeters: 10,
      isAccessible: true,
      surfaceType: 'Paved',
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });
    pathGraph.addEdge({
      id: 'e_Y2_G',
      startNodeId: 'Y2',
      endNodeId: 'G',
      geometry: [
        [72.8201, 22.5901],
        [72.8204, 22.5904],
      ],
      distanceMeters: 50,
      isAccessible: true,
      surfaceType: 'Paved',
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    const result = AStarPathfinder.findPath(pathGraph, 'S', 'G');
    expect(result.status).toBe('SUCCESS');
    expect(result.pathNodeIds).toEqual(['S', 'Y1', 'Y2', 'G']);
    expect(result.totalDistanceMeters).toBe(70); // 10 + 10 + 50 = 70m vs 100m
  });
});
