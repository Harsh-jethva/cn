import { OriginSource, LocationVerificationStatus } from '@campusnav/shared';

/**
 * 2D GeoJSON Point coordinate tuple: [longitude, latitude].
 */
export type GeoJSONPointCoordinates = [number, number];

/**
 * Origin location for generating a pedestrian route.
 */
export interface NavigationOrigin {
  coordinates: GeoJSONPointCoordinates;
  source: OriginSource;
  entityId?: string; // Optional ID if origin is a verified venue, entrance, or node
  label?: string;
}

/**
 * Target destination for pedestrian navigation.
 * Navigation always terminates at a verified exterior building entrance.
 */
export interface NavigationDestination {
  locationId: string;
  entranceId: string;
  entranceCoordinates: GeoJSONPointCoordinates;
  locationName: string;
  entranceName: string;
  roomNumberText?: string;
  floorText?: string;
  verificationStatus: LocationVerificationStatus;
}

/**
 * Single turn-by-turn instruction maneuver along a route.
 */
export interface RouteStep {
  stepIndex: number;
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
  startCoordinates: GeoJSONPointCoordinates;
  endCoordinates: GeoJSONPointCoordinates;
  maneuverType:
    'STRAIGHT' | 'TURN_LEFT' | 'TURN_RIGHT' | 'SLIGHT_LEFT' | 'SLIGHT_RIGHT' | 'UTURN' | 'ARRIVE';
  pathSegmentName?: string;
}

/**
 * Calculated pedestrian route container.
 */
export interface Route {
  id: string;
  origin: NavigationOrigin;
  destination: NavigationDestination;
  geometry: {
    type: 'LineString';
    coordinates: GeoJSONPointCoordinates[];
  };
  totalDistanceMeters: number;
  estimatedDurationSeconds: number;
  steps: RouteStep[];
  isAccessible: boolean;
  createdAt: string;
}

/**
 * Pedestrian graph network structure representing walkable campus footpaths.
 */
export interface GraphNode {
  id: string;
  coordinates: GeoJSONPointCoordinates;
  connectedEdgeIds: string[];
  associatedEntranceId?: string;
}

export interface GraphEdge {
  id: string;
  startNodeId: string;
  endNodeId: string;
  geometry: GeoJSONPointCoordinates[];
  distanceMeters: number;
  isAccessible: boolean;
  surfaceType: string;
}

export interface PedestrianGraph {
  nodes: Map<string, GraphNode> | Record<string, GraphNode>;
  edges: Map<string, GraphEdge> | Record<string, GraphEdge>;
  version: string;
}

/**
 * Contract for pedestrian navigation services.
 * Real pathfinding implementation (A*) will be provided in Phase 3.
 */
export interface NavigationService {
  calculateRoute(
    origin: NavigationOrigin,
    destination: NavigationDestination,
    options?: { requireAccessible?: boolean },
  ): Promise<Route>;

  recalculateRoute(currentLocation: GeoJSONPointCoordinates, activeRouteId: string): Promise<Route>;
}
