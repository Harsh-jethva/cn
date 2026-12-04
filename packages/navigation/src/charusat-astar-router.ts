import { RouteStatus, RoutingProfile, GeoJSONPointCoordinates } from '@campusnav/shared';
import { CharusatPlanarGraph, PlanarEdge, PlanarNode } from './charusat-planar-graph.js';

// Earth semi-minor (polar) radius in meters to guarantee strict admissibility under all ellipsoidal projections
export const EARTH_ADMISSIBLE_RADIUS_METERS = 6356752.3142;

export function admissibleHaversineDistance(
  coord1: GeoJSONPointCoordinates,
  coord2: GeoJSONPointCoordinates,
): number {
  const lon1 = (coord1[0] * Math.PI) / 180;
  const lat1 = (coord1[1] * Math.PI) / 180;
  const lon2 = (coord2[0] * Math.PI) / 180;
  const lat2 = (coord2[1] * Math.PI) / 180;

  const dLon = lon2 - lon1;
  const dLat = lat2 - lat1;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_ADMISSIBLE_RADIUS_METERS * c;
}

export interface InternalRouteResult {
  status: RouteStatus;
  originNodeId: string;
  destinationNodeId: string;
  nodePath: string[];
  edgePath: string[];
  edges: PlanarEdge[];
  nodes: PlanarNode[];
  geometry: {
    type: 'LineString';
    coordinates: GeoJSONPointCoordinates[];
  };
  distanceMeters: number;
  visitedNodeCount: number;
  unverifiedCadUsed: boolean;
  metadata: Record<string, unknown>;
}

interface PriorityQueueItem {
  fScore: number;
  tieBreaker: number;
  nodeId: string;
}

export class CharusatAStarRouter {
  constructor(public readonly graph: CharusatPlanarGraph) {}

  /**
   * Calculates the deterministic shortest walkable pedestrian path using A*.
   * Strictly respects topological edge connectivity and profile constraints.
   */
  public findRoute(
    originNodeId: string,
    destinationNodeId: string,
    profile: RoutingProfile = RoutingProfile.VERIFIED_ONLY,
  ): InternalRouteResult {
    const originNode = this.graph.getNode(originNodeId);
    if (!originNode) {
      return this.errorResult(RouteStatus.INVALID_ORIGIN, originNodeId, destinationNodeId, {
        error: `Origin node '${originNodeId}' does not exist in graph.`,
      });
    }

    const destinationNode = this.graph.getNode(destinationNodeId);
    if (!destinationNode) {
      return this.errorResult(RouteStatus.INVALID_DESTINATION, originNodeId, destinationNodeId, {
        error: `Destination node '${destinationNodeId}' does not exist in graph.`,
      });
    }

    // Trivial identity route
    if (originNodeId === destinationNodeId) {
      return {
        status: RouteStatus.ROUTE_FOUND,
        originNodeId,
        destinationNodeId,
        nodePath: [originNodeId],
        edgePath: [],
        edges: [],
        nodes: [originNode],
        geometry: {
          type: 'LineString',
          coordinates: [originNode.coordinates],
        },
        distanceMeters: 0,
        visitedNodeCount: 1,
        unverifiedCadUsed: false,
        metadata: { profile, isDirectTrivial: true },
      };
    }

    // Component mismatch check
    if (originNode.componentId !== destinationNode.componentId) {
      return this.errorResult(RouteStatus.COMPONENT_MISMATCH, originNodeId, destinationNodeId, {
        error: `Origin component (${originNode.componentId}) and destination component (${destinationNode.componentId}) are disconnected.`,
        originComponent: originNode.componentId,
        destinationComponent: destinationNode.componentId,
      });
    }

    // Priority queue setup
    let tieBreaker = 0;
    const destCoords = destinationNode.coordinates;
    const initialH = admissibleHaversineDistance(originNode.coordinates, destCoords);

    // Min-heap simulated with binary search insert for deterministic ordering
    const openSet: PriorityQueueItem[] = [{ fScore: initialH, tieBreaker: tieBreaker++, nodeId: originNodeId }];
    const gScores = new Map<string, number>();
    gScores.set(originNodeId, 0);

    // cameFrom: nodeId -> { prevNodeId, edgeId, isForward }
    const cameFrom = new Map<string, { prevNodeId: string; edgeId: string; isForward: boolean }>();
    const visitedNodes = new Set<string>();
    let visitedCount = 0;

    while (openSet.length > 0) {
      // Extract minimum fScore item (tie-breaker ensures stable FIFO order on identical fScore)
      const current = openSet.shift()!;
      const currentNid = current.nodeId;

      if (visitedNodes.has(currentNid)) {
        continue;
      }
      visitedNodes.add(currentNid);
      visitedCount++;

      // Goal reached
      if (currentNid === destinationNodeId) {
        return this.reconstructRoute(
          originNodeId,
          destinationNodeId,
          cameFrom,
          visitedCount,
          profile,
        );
      }

      const currentG = gScores.get(currentNid)!;

      for (const neighbor of this.graph.getNeighbors(currentNid)) {
        const edge = this.graph.getEdge(neighbor.edgeId);
        if (!edge) continue;

        if (!this.isEdgeAllowed(edge, profile)) {
          continue;
        }

        const tentativeG = currentG + edge.distanceMeters;
        const existingG = gScores.get(neighbor.neighborNodeId);

        if (existingG === undefined || tentativeG < existingG) {
          gScores.set(neighbor.neighborNodeId, tentativeG);
          const neighborNode = this.graph.getNode(neighbor.neighborNodeId)!;
          const hScore = admissibleHaversineDistance(neighborNode.coordinates, destCoords);
          const fScore = tentativeG + hScore;

          cameFrom.set(neighbor.neighborNodeId, {
            prevNodeId: currentNid,
            edgeId: neighbor.edgeId,
            isForward: neighbor.isForward,
          });

          // Insert maintaining sorted order
          this.insertOpenSet(openSet, { fScore, tieBreaker: tieBreaker++, nodeId: neighbor.neighborNodeId });
        }
      }
    }

    // Destination unreachable
    const status = profile === RoutingProfile.ACCESSIBLE ? RouteStatus.NO_VERIFIED_ACCESSIBLE_ROUTE : RouteStatus.NO_ROUTE;
    return this.errorResult(status, originNodeId, destinationNodeId, {
      profile,
      reason: 'No path exists between origin and destination under active profile.',
      visitedNodeCount: visitedCount,
    });
  }

  private isEdgeAllowed(edge: PlanarEdge, profile: RoutingProfile): boolean {
    if (profile === RoutingProfile.VERIFIED_ONLY) {
      return edge.verificationStatus === 'VERIFIED';
    }
    if (profile === RoutingProfile.ACCESSIBLE) {
      // Strictly reject 'UNKNOWN' or 'INACCESSIBLE'
      return edge.accessibility === 'ACCESSIBLE';
    }
    // DEFAULT profile: permits verified and official unverified pedestrian geometry
    return true;
  }

  private insertOpenSet(queue: PriorityQueueItem[], item: PriorityQueueItem): void {
    let low = 0;
    let high = queue.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      const midItem = queue[mid]!;
      const cmp = midItem.fScore - item.fScore || midItem.tieBreaker - item.tieBreaker;
      if (cmp < 0) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    queue.splice(low, 0, item);
  }

  private reconstructRoute(
    originNodeId: string,
    destinationNodeId: string,
    cameFrom: Map<string, { prevNodeId: string; edgeId: string; isForward: boolean }>,
    visitedCount: number,
    profile: RoutingProfile,
  ): InternalRouteResult {
    let curr = destinationNodeId;
    const nodePath: string[] = [curr];
    const edgePath: string[] = [];
    const traversedEdges: Array<{ edge: PlanarEdge; isForward: boolean }> = [];
    let unverifiedCadUsed = false;

    while (curr !== originNodeId) {
      const record = cameFrom.get(curr);
      if (!record) break;

      const edge = this.graph.getEdge(record.edgeId)!;
      if (edge.verificationStatus === 'OFFICIAL_UNVERIFIED') {
        unverifiedCadUsed = true;
      }

      edgePath.push(record.edgeId);
      traversedEdges.push({ edge, isForward: record.isForward });
      curr = record.prevNodeId;
      nodePath.push(curr);
    }

    nodePath.reverse();
    edgePath.reverse();
    traversedEdges.reverse();

    // Reconstruct full coordinate sequence from edge geometries
    const routeCoords: GeoJSONPointCoordinates[] = [];
    let totalDistance = 0;
    const resolvedEdges: PlanarEdge[] = [];
    const resolvedNodes: PlanarNode[] = nodePath.map((nid) => this.graph.getNode(nid)!);

    const pushDedupedCoord = (coord: GeoJSONPointCoordinates) => {
      const prev = routeCoords[routeCoords.length - 1];
      if (!prev || prev[0] !== coord[0] || prev[1] !== coord[1]) {
        routeCoords.push(coord);
      }
    };

    for (const { edge, isForward } of traversedEdges) {
      totalDistance += edge.distanceMeters;
      resolvedEdges.push(edge);
      const edgeCoords = edge.geometry.coordinates;
      const coordsToAdd = isForward ? edgeCoords : [...edgeCoords].reverse();

      for (const coord of coordsToAdd) {
        pushDedupedCoord(coord);
      }
    }

    return {
      status: RouteStatus.ROUTE_FOUND,
      originNodeId,
      destinationNodeId,
      nodePath,
      edgePath,
      edges: resolvedEdges,
      nodes: resolvedNodes,
      geometry: {
        type: 'LineString',
        coordinates: routeCoords,
      },
      distanceMeters: Math.round(totalDistance * 100) / 100,
      visitedNodeCount: visitedCount,
      unverifiedCadUsed,
      metadata: {
        profile,
        nodeCount: nodePath.length,
        edgeCount: edgePath.length,
        unverifiedCadWarning: unverifiedCadUsed
          ? 'Route traverses official CAD corridors not yet surveyed on ground.'
          : null,
      },
    };
  }

  private errorResult(
    status: RouteStatus,
    originNodeId: string,
    destinationNodeId: string,
    metadata: Record<string, unknown>,
  ): InternalRouteResult {
    return {
      status,
      originNodeId,
      destinationNodeId,
      nodePath: [],
      edgePath: [],
      edges: [],
      nodes: [],
      geometry: {
        type: 'LineString',
        coordinates: [],
      },
      distanceMeters: 0,
      visitedNodeCount: 0,
      unverifiedCadUsed: false,
      metadata,
    };
  }
}
