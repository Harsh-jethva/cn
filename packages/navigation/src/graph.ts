import {
  PedestrianNode,
  PedestrianEdge,
  LocationVerificationStatus,
  GeoJSONPointCoordinates,
} from '@campusnav/shared';
import { haversineDistanceMeters } from './distance.js';

export interface NeighborConnection {
  neighborNode: PedestrianNode;
  edge: PedestrianEdge;
}

export class PedestrianGraphNetwork {
  public readonly nodes = new Map<string, PedestrianNode>();
  public readonly edges = new Map<string, PedestrianEdge>();
  public version = '1.0.0';

  /**
   * Adds a pedestrian graph node to the network after validating data integrity.
   */
  public addNode(node: PedestrianNode): void {
    if (!node.id || typeof node.id !== 'string') {
      throw new Error('Graph node must possess a valid string ID.');
    }

    if (
      node.verificationStatus === LocationVerificationStatus.DEPRECATED ||
      node.isActive === false
    ) {
      throw new Error(`Cannot add deprecated or inactive graph node: ${node.id}`);
    }

    const [lng, lat] = node.coordinates;
    if (lng < -180 || lng > 180 || lat < -90 || lat > 90) {
      throw new Error(
        `Graph node ${node.id} possesses invalid GeoJSON coordinates: [${lng}, ${lat}]`,
      );
    }

    if (this.nodes.has(node.id)) {
      throw new Error(`Graph node with ID ${node.id} already exists in network.`);
    }

    // Ensure connectedEdgeIds array exists
    const normalizedNode: PedestrianNode = {
      ...node,
      connectedEdgeIds: Array.from(new Set(node.connectedEdgeIds || [])),
    };

    this.nodes.set(node.id, normalizedNode);
  }

  /**
   * Adds a pedestrian graph edge connecting two existing nodes.
   */
  public addEdge(edge: PedestrianEdge): void {
    if (!edge.id || typeof edge.id !== 'string') {
      throw new Error('Graph edge must possess a valid string ID.');
    }

    if (
      edge.verificationStatus === LocationVerificationStatus.DEPRECATED ||
      edge.isActive === false
    ) {
      throw new Error(`Cannot add deprecated or inactive graph edge: ${edge.id}`);
    }

    if (!this.nodes.has(edge.startNodeId)) {
      throw new Error(`Graph edge ${edge.id} references missing startNodeId: ${edge.startNodeId}`);
    }

    if (!this.nodes.has(edge.endNodeId)) {
      throw new Error(`Graph edge ${edge.id} references missing endNodeId: ${edge.endNodeId}`);
    }

    if (edge.distanceMeters <= 0) {
      throw new Error(`Graph edge ${edge.id} distanceMeters must be strictly positive (> 0).`);
    }

    if (this.edges.has(edge.id)) {
      throw new Error(`Graph edge with ID ${edge.id} already exists in network.`);
    }

    this.edges.set(edge.id, edge);

    const startNode = this.nodes.get(edge.startNodeId)!;
    const endNode = this.nodes.get(edge.endNodeId)!;

    // Validate A* Heuristic Admissibility Invariant:
    // edge.distanceMeters >= haversineDistanceMeters(startNode.coordinates, endNode.coordinates)
    const straightLineMeters = haversineDistanceMeters(startNode.coordinates, endNode.coordinates);
    if (edge.distanceMeters < straightLineMeters) {
      throw new Error(
        `Graph edge ${edge.id} distanceMeters (${edge.distanceMeters}m) is strictly less than straight-line Haversine distance (${straightLineMeters}m). This violates A* heuristic admissibility!`,
      );
    }

    if (!startNode.connectedEdgeIds.includes(edge.id)) {
      startNode.connectedEdgeIds.push(edge.id);
    }
    if (!endNode.connectedEdgeIds.includes(edge.id)) {
      endNode.connectedEdgeIds.push(edge.id);
    }
  }

  /**
   * Validates candidate pedestrian graph edge distance against straight-line Haversine lower bound.
   */
  public static validateCandidatePathEdge(
    edge: PedestrianEdge,
    startCoords: GeoJSONPointCoordinates,
    endCoords: GeoJSONPointCoordinates,
  ): { isValid: boolean; error?: string } {
    if (edge.distanceMeters <= 0) {
      return { isValid: false, error: 'Edge distanceMeters must be strictly positive (> 0).' };
    }

    const straightLineMeters = haversineDistanceMeters(startCoords, endCoords);
    if (edge.distanceMeters < straightLineMeters) {
      return {
        isValid: false,
        error: `Edge distanceMeters (${edge.distanceMeters}m) is strictly less than straight-line Haversine distance (${straightLineMeters}m). Violates A* admissibility!`,
      };
    }

    return { isValid: true };
  }

  /**
   * Retrieves neighbor nodes connected to specified nodeId along valid, active edges.
   */
  public getNeighbors(
    nodeId: string,
    options?: { requireAccessible?: boolean; allowUnverified?: boolean },
  ): NeighborConnection[] {
    const currentNode = this.nodes.get(nodeId);
    if (!currentNode) return [];

    const connections: NeighborConnection[] = [];

    for (const edgeId of currentNode.connectedEdgeIds) {
      const edge = this.edges.get(edgeId);
      if (
        !edge ||
        edge.isActive === false ||
        edge.verificationStatus === LocationVerificationStatus.DEPRECATED
      ) {
        continue;
      }

      // Filter unverified edges if allowUnverified is false
      if (
        !options?.allowUnverified &&
        edge.verificationStatus === LocationVerificationStatus.UNVERIFIED
      ) {
        continue;
      }

      // Filter accessibility if required
      if (options?.requireAccessible && !edge.isAccessible) {
        continue;
      }

      // Determine neighbor node ID (supports bi-directional edges)
      const neighborId = edge.startNodeId === nodeId ? edge.endNodeId : edge.startNodeId;
      const neighborNode = this.nodes.get(neighborId);

      if (
        !neighborNode ||
        neighborNode.isActive === false ||
        neighborNode.verificationStatus === LocationVerificationStatus.DEPRECATED
      ) {
        continue;
      }

      if (
        !options?.allowUnverified &&
        neighborNode.verificationStatus === LocationVerificationStatus.UNVERIFIED
      ) {
        continue;
      }

      connections.push({ neighborNode, edge });
    }

    return connections;
  }

  /**
   * Finds the nearest graph node to given coordinates within maximum search distance.
   */
  public findNearestNode(
    coordinates: GeoJSONPointCoordinates,
    options?: {
      maxDistanceMeters?: number;
      requireAccessible?: boolean;
      allowUnverified?: boolean;
    },
  ): PedestrianNode | null {
    const maxDistance = options?.maxDistanceMeters ?? 100;
    let closestNode: PedestrianNode | null = null;
    let minDistance = Infinity;

    for (const node of this.nodes.values()) {
      if (
        node.isActive === false ||
        node.verificationStatus === LocationVerificationStatus.DEPRECATED
      ) {
        continue;
      }

      if (
        !options?.allowUnverified &&
        node.verificationStatus === LocationVerificationStatus.UNVERIFIED
      ) {
        continue;
      }

      const dist = haversineDistanceMeters(coordinates, node.coordinates);
      if (dist <= maxDistance && dist < minDistance) {
        minDistance = dist;
        closestNode = node;
      }
    }

    return closestNode;
  }

  /**
   * Serializes graph into standard JSON representation.
   */
  public toJSON() {
    return {
      version: this.version,
      nodes: Array.from(this.nodes.values()),
      edges: Array.from(this.edges.values()),
    };
  }

  /**
   * Hydrates graph network from node and edge arrays.
   */
  public static fromJSON(data: {
    nodes: PedestrianNode[];
    edges: PedestrianEdge[];
  }): PedestrianGraphNetwork {
    const graph = new PedestrianGraphNetwork();
    for (const n of data.nodes) {
      graph.addNode(n);
    }
    for (const e of data.edges) {
      graph.addEdge(e);
    }
    return graph;
  }
}
