import { GeoJSONPointCoordinates } from '@campusnav/shared';

export class EdgeValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EdgeValidationError';
  }
}

export interface PlanarNode {
  nodeId: string;
  coordinates: GeoJSONPointCoordinates; // [lon, lat]
  componentId: number;
  nodeType: string; // 'ENDPOINT' | 'INTERSECTION' | 'GATE'
  degree: number;
  gateId?: string | null;
  gateName?: string | null;
}

export interface PlanarEdge {
  edgeId: string;
  fromNode: string;
  toNode: string;
  distanceMeters: number;
  source: string;
  sourceId: string;
  authority: string;
  class?: string;
  verificationStatus: string; // 'VERIFIED' | 'OFFICIAL_UNVERIFIED'
  accessibility: string; // 'UNKNOWN' | 'ACCESSIBLE' | 'INACCESSIBLE'
  componentId: number;
  geometry: {
    type: 'LineString';
    coordinates: GeoJSONPointCoordinates[];
  };
}

export interface PlanarNeighborConnection {
  neighborNodeId: string;
  edgeId: string;
  isForward: boolean;
}

export class CharusatPlanarGraph {
  public readonly nodes = new Map<string, PlanarNode>();
  public readonly edges = new Map<string, PlanarEdge>();
  private readonly adjacency = new Map<string, PlanarNeighborConnection[]>();
  private readonly components = new Map<number, Set<string>>();
  public readonly version = 'CHARUSAT-GIS-PHASE-3D-PLANAR-V1';

  /**
   * Constructs and validates a graph from GeoJSON node and edge features.
   * Performs fail-fast validation of all graph invariants.
   */
  public static fromFeatures(
    nodeFeatures: Array<{ properties: Record<string, unknown>; geometry: { coordinates: number[] } }>,
    edgeFeatures: Array<{ properties: Record<string, unknown>; geometry: { coordinates: number[][] } }>,
  ): CharusatPlanarGraph {
    const graph = new CharusatPlanarGraph();

    if (!nodeFeatures || nodeFeatures.length === 0) {
      throw new EdgeValidationError('Graph initialization failed: node features collection is empty.');
    }
    if (!edgeFeatures || edgeFeatures.length === 0) {
      throw new EdgeValidationError('Graph initialization failed: edge features collection is empty.');
    }

    // 1. Register and Validate Nodes
    for (const nf of nodeFeatures) {
      const props = nf.properties || {};
      const coords = nf.geometry?.coordinates;
      if (!coords || coords.length < 2) {
        throw new EdgeValidationError(`Malformed node geometry for feature: ${JSON.stringify(props)}`);
      }

      const nodeId = String(props['nodeId']);
      if (!nodeId || nodeId === 'undefined') {
        throw new EdgeValidationError(`Node feature missing 'nodeId' property: ${JSON.stringify(props)}`);
      }

      if (graph.nodes.has(nodeId)) {
        throw new EdgeValidationError(`Duplicate node ID detected: '${nodeId}'`);
      }

      const lon = Number(coords[0]);
      const lat = Number(coords[1]);
      if (isNaN(lon) || isNaN(lat) || lon < -180 || lon > 180 || lat < -90 || lat > 90) {
        throw new EdgeValidationError(`Node '${nodeId}' possesses invalid coordinates: [${lon}, ${lat}]`);
      }

      const componentId = Number(props['componentId'] ?? 1);
      const node: PlanarNode = {
        nodeId,
        coordinates: [lon, lat],
        componentId,
        nodeType: String(props['nodeType'] || 'INTERSECTION'),
        degree: Number(props['degree'] ?? 0),
        gateId: props['gateId'] ? String(props['gateId']) : null,
        gateName: props['gateName'] ? String(props['gateName']) : null,
      };

      graph.nodes.set(nodeId, node);
      graph.adjacency.set(nodeId, []);

      if (!graph.components.has(componentId)) {
        graph.components.set(componentId, new Set<string>());
      }
      graph.components.get(componentId)!.add(nodeId);
    }

    // 2. Register and Validate Edges
    for (const ef of edgeFeatures) {
      const props = ef.properties || {};
      const coords = ef.geometry?.coordinates;

      const edgeId = String(props['edgeId']);
      if (!edgeId || edgeId === 'undefined') {
        throw new EdgeValidationError(`Edge feature missing 'edgeId' property: ${JSON.stringify(props)}`);
      }

      if (graph.edges.has(edgeId)) {
        throw new EdgeValidationError(`Duplicate edge ID detected: '${edgeId}'`);
      }

      const fromNode = String(props['fromNode']);
      const toNode = String(props['toNode']);

      if (!fromNode || !graph.nodes.has(fromNode)) {
        throw new EdgeValidationError(`Edge '${edgeId}' references missing or invalid fromNode: '${fromNode}'`);
      }
      if (!toNode || !graph.nodes.has(toNode)) {
        throw new EdgeValidationError(`Edge '${edgeId}' references missing or invalid toNode: '${toNode}'`);
      }

      const dist = Number(props['distanceMeters'] ?? 0);
      if (dist <= 0 || isNaN(dist)) {
        throw new EdgeValidationError(`Edge '${edgeId}' distance must be strictly positive (> 0), found: ${dist}`);
      }

      if (!coords || coords.length < 2) {
        throw new EdgeValidationError(`Edge '${edgeId}' geometry must contain at least 2 coordinate pairs`);
      }

      const componentId = Number(props['componentId'] ?? 1);

      const edge: PlanarEdge = {
        edgeId,
        fromNode,
        toNode,
        distanceMeters: Math.round(dist * 100) / 100,
        source: String(props['source'] || 'UNKNOWN'),
        sourceId: String(props['sourceId'] || edgeId),
        authority: String(props['authority'] || 'SECONDARY'),
        class: props['class'] ? String(props['class']) : undefined,
        verificationStatus: String(props['verificationStatus'] || 'OFFICIAL_UNVERIFIED'),
        accessibility: String(props['accessibility'] || 'UNKNOWN'),
        componentId,
        geometry: {
          type: 'LineString',
          coordinates: coords.map((c) => [Number(c[0]), Number(c[1])] as GeoJSONPointCoordinates),
        },
      };

      graph.edges.set(edgeId, edge);

      // Bidirectional adjacency for pedestrian walking network
      graph.adjacency.get(fromNode)!.push({ neighborNodeId: toNode, edgeId, isForward: true });
      graph.adjacency.get(toNode)!.push({ neighborNodeId: fromNode, edgeId, isForward: false });
    }

    return graph;
  }

  public getNode(nodeId: string): PlanarNode | undefined {
    return this.nodes.get(nodeId);
  }

  public getEdge(edgeId: string): PlanarEdge | undefined {
    return this.edges.get(edgeId);
  }

  public getNeighbors(nodeId: string): PlanarNeighborConnection[] {
    return this.adjacency.get(nodeId) || [];
  }

  public getComponentNodes(componentId: number): Set<string> | undefined {
    return this.components.get(componentId);
  }

  public get totalNodes(): number {
    return this.nodes.size;
  }

  public get totalEdges(): number {
    return this.edges.size;
  }
}
