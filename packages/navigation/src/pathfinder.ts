import {
  PedestrianNode,
  PedestrianEdge,
  LocationVerificationStatus,
  GeoJSONPointCoordinates,
} from '@campusnav/shared';
import { PedestrianGraphNetwork } from './graph.js';
import { haversineDistanceMeters } from './distance.js';

export type RouteResultStatus =
  | 'SUCCESS'
  | 'NO_ROUTE_FOUND'
  | 'NO_ACCESSIBLE_ROUTE_FOUND'
  | 'INVALID_ORIGIN'
  | 'INVALID_DESTINATION'
  | 'UNVERIFIED_DATA_REJECTED';

export interface PathfindingResult {
  status: RouteResultStatus;
  pathNodeIds: string[];
  pathEdgeIds: string[];
  totalDistanceMeters: number;
  totalDurationSeconds: number;
  nodes: PedestrianNode[];
  edges: PedestrianEdge[];
  geometry: {
    type: 'LineString';
    coordinates: GeoJSONPointCoordinates[];
  };
}

export interface PathfindingOptions {
  requireAccessible?: boolean;
  allowUnverified?: boolean;
  walkingSpeedMetersPerSecond?: number; // Default 1.34 m/s (4.8 km/h)
}

interface OpenNode {
  nodeId: string;
  gScore: number;
  fScore: number;
}

export class AStarPathfinder {
  /**
   * Calculates the deterministic shortest path between origin and destination nodes using A*.
   * Strictly enforces graph edge connectivity, accessibility filters, and data verification rules.
   * NEVER produces straight-line fallback routes.
   */
  public static findPath(
    graph: PedestrianGraphNetwork,
    startNodeId: string,
    endNodeId: string,
    options?: PathfindingOptions,
  ): PathfindingResult {
    const walkingSpeed = options?.walkingSpeedMetersPerSecond || 1.34;
    const requireAccessible = options?.requireAccessible ?? false;
    const allowUnverified = options?.allowUnverified ?? false;

    const startNode = graph.nodes.get(startNodeId);
    if (!startNode) {
      return this.emptyResult('INVALID_ORIGIN');
    }

    const endNode = graph.nodes.get(endNodeId);
    if (!endNode) {
      return this.emptyResult('INVALID_DESTINATION');
    }

    // Reject unverified origin or destination if allowUnverified is false
    if (!allowUnverified) {
      if (
        startNode.verificationStatus === LocationVerificationStatus.UNVERIFIED ||
        endNode.verificationStatus === LocationVerificationStatus.UNVERIFIED
      ) {
        return this.emptyResult('UNVERIFIED_DATA_REJECTED');
      }
    }

    // Origin equals Destination
    if (startNodeId === endNodeId) {
      return {
        status: 'SUCCESS',
        pathNodeIds: [startNodeId],
        pathEdgeIds: [],
        totalDistanceMeters: 0,
        totalDurationSeconds: 0,
        nodes: [startNode],
        edges: [],
        geometry: {
          type: 'LineString',
          coordinates: [startNode.coordinates, startNode.coordinates],
        },
      };
    }

    const gScore = new Map<string, number>();
    const fScore = new Map<string, number>();
    const cameFromNode = new Map<string, string>();
    const cameFromEdge = new Map<string, PedestrianEdge>();

    gScore.set(startNodeId, 0);
    const initialH = haversineDistanceMeters(startNode.coordinates, endNode.coordinates);
    fScore.set(startNodeId, initialH);

    const openSet: OpenNode[] = [{ nodeId: startNodeId, gScore: 0, fScore: initialH }];

    while (openSet.length > 0) {
      // Deterministic min-pick: sort by fScore ASC, gScore ASC, nodeId ASC
      openSet.sort((a, b) => {
        if (a.fScore !== b.fScore) return a.fScore - b.fScore;
        if (a.gScore !== b.gScore) return a.gScore - b.gScore;
        return a.nodeId.localeCompare(b.nodeId);
      });

      const current = openSet.shift()!;
      const currentId = current.nodeId;

      if (currentId === endNodeId) {
        return this.reconstructPath(
          graph,
          startNodeId,
          endNodeId,
          cameFromNode,
          cameFromEdge,
          gScore.get(endNodeId) || 0,
          walkingSpeed,
        );
      }

      const neighbors = graph.getNeighbors(currentId, { requireAccessible, allowUnverified });

      for (const { neighborNode, edge } of neighbors) {
        const tentativeG = (gScore.get(currentId) ?? Infinity) + edge.distanceMeters;
        const neighborG = gScore.get(neighborNode.id) ?? Infinity;

        if (tentativeG < neighborG) {
          cameFromNode.set(neighborNode.id, currentId);
          cameFromEdge.set(neighborNode.id, edge);

          gScore.set(neighborNode.id, tentativeG);
          const h = haversineDistanceMeters(neighborNode.coordinates, endNode.coordinates);
          const f = tentativeG + h;
          fScore.set(neighborNode.id, f);

          const existingOpenItem = openSet.find((item) => item.nodeId === neighborNode.id);
          if (existingOpenItem) {
            existingOpenItem.gScore = tentativeG;
            existingOpenItem.fScore = f;
          } else {
            openSet.push({ nodeId: neighborNode.id, gScore: tentativeG, fScore: f });
          }
        }
      }
    }

    // Destination unreachable
    return this.emptyResult(requireAccessible ? 'NO_ACCESSIBLE_ROUTE_FOUND' : 'NO_ROUTE_FOUND');
  }

  private static reconstructPath(
    graph: PedestrianGraphNetwork,
    startNodeId: string,
    endNodeId: string,
    cameFromNode: Map<string, string>,
    cameFromEdge: Map<string, PedestrianEdge>,
    totalDistance: number,
    walkingSpeed: number,
  ): PathfindingResult {
    const nodePath: string[] = [endNodeId];
    const edgePath: PedestrianEdge[] = [];

    let curr = endNodeId;
    while (curr !== startNodeId) {
      const prev = cameFromNode.get(curr);
      const edge = cameFromEdge.get(curr);
      if (!prev || !edge) break;
      edgePath.unshift(edge);
      nodePath.unshift(prev);
      curr = prev;
    }

    const nodes = nodePath.map((id) => graph.nodes.get(id)!);
    const lineCoords: GeoJSONPointCoordinates[] = nodes.map((n) => n.coordinates);

    const roundedDistance = Math.round(totalDistance * 100) / 100;
    const durationSeconds = Math.round(roundedDistance / walkingSpeed);

    return {
      status: 'SUCCESS',
      pathNodeIds: nodePath,
      pathEdgeIds: edgePath.map((e) => e.id),
      totalDistanceMeters: roundedDistance,
      totalDurationSeconds: durationSeconds,
      nodes,
      edges: edgePath,
      geometry: {
        type: 'LineString',
        coordinates: lineCoords,
      },
    };
  }

  private static emptyResult(status: RouteResultStatus): PathfindingResult {
    return {
      status,
      pathNodeIds: [],
      pathEdgeIds: [],
      totalDistanceMeters: 0,
      totalDurationSeconds: 0,
      nodes: [],
      edges: [],
      geometry: {
        type: 'LineString',
        coordinates: [],
      },
    };
  }
}
