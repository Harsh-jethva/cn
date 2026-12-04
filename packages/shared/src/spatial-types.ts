import { FacilityCapabilityStatus, GPSAccuracyState, LocationVerificationStatus } from './enums.js';

/**
 * 2D GeoJSON Point coordinate tuple: [longitude, latitude].
 */
export type GeoJSONPointCoordinates = [number, number];

/**
 * Live device GPS telemetry sample captured during navigation.
 */
export interface FieldGPSTelemetry {
  coordinates: GeoJSONPointCoordinates;
  accuracyMeters: number;
  accuracyState: GPSAccuracyState;
  altitudeMeters?: number;
  headingDegrees?: number;
  capturedAt: string;
}

/**
 * Spatial Provenance metadata tracking source, evidence, and verification status.
 */
export interface SpatialProvenance {
  source: string; // e.g., 'CHARUSAT_OFFICIAL_SURVEY', 'SYNTHETIC_TEST_FIXTURE', 'OSM_VERIFIED_EXPORT'
  sourceReference?: string; // Survey document ID, CAD drawing ref, or test fixture ID
  verificationStatus: LocationVerificationStatus;
  verifiedAt?: string;
  verifiedBy?: string;
}

/**
 * Campus Building or Venue location entity.
 */
export interface BuildingLocation extends SpatialProvenance {
  id: string;
  name: string;
  code: string;
  description?: string;
  coordinates: GeoJSONPointCoordinates; // Representative centroid
  footprintGeometry?: {
    type: 'Polygon';
    coordinates: GeoJSONPointCoordinates[][];
  };
  exteriorEntranceIds: string[];
  departmentNames?: string[];
  isActive: boolean;
  textualGuidance?: string; // Textual arrival guidance for rooms/floors
  capabilityStatus?: FacilityCapabilityStatus;
  needsReview?: boolean;
  reviewReason?: string;
}

/**
 * Verified Exterior Building Entrance entity.
 */
export interface ExteriorEntrance extends SpatialProvenance {
  id: string;
  buildingId: string;
  name: string;
  coordinates: GeoJSONPointCoordinates;
  isPedestrianAccessible: boolean;
  isAccessibilityCompatible: boolean;
  isActive: boolean;
}

/**
 * Destination Waypoint for pedestrian navigation termination.
 */
export interface DestinationWaypoint {
  locationId: string;
  entranceId: string;
  entranceCoordinates: GeoJSONPointCoordinates;
  locationName: string;
  entranceName: string;
  verificationStatus: LocationVerificationStatus;
  roomNumberText?: string;
  floorText?: string;
  buildingCode?: string;
}

/**
 * Routable Pedestrian Graph Node.
 */
export interface PedestrianNode extends SpatialProvenance {
  id: string;
  coordinates: GeoJSONPointCoordinates;
  connectedEdgeIds: string[];
  associatedEntranceId?: string;
  associatedBuildingId?: string;
  isActive: boolean;
}

/**
 * Routable Pedestrian Graph Edge representing walkable footpaths.
 */
export interface PedestrianEdge extends SpatialProvenance {
  id: string;
  startNodeId: string;
  endNodeId: string;
  geometry: GeoJSONPointCoordinates[];
  distanceMeters: number;
  isAccessible: boolean;
  surfaceType: string;
  speedMetersPerSecond?: number;
  isActive: boolean;
}

/**
 * Single edge traversal leg within a calculated route.
 */
export interface RouteLeg {
  fromNodeId: string;
  toNodeId: string;
  edgeId: string;
  distanceMeters: number;
  durationSeconds?: number;
  isAccessible: boolean;
  surfaceType?: string;
  geometry: GeoJSONPointCoordinates[];
}

/**
 * Turn-by-turn maneuver instruction for client-side navigation guidance.
 */
export interface RouteManeuver {
  stepIndex: number;
  maneuverType: string;
  instruction: string;
  distanceMeters: number;
  durationSeconds?: number;
  startCoordinates: GeoJSONPointCoordinates;
  endCoordinates: GeoJSONPointCoordinates;
}

/**
 * Complete production route container.
 */
export interface CampusRouteResult {
  routeId: string;
  status: string;
  origin: {
    type: string;
    requestedCoordinates?: GeoJSONPointCoordinates;
    snappedCoordinates?: GeoJSONPointCoordinates;
    snapDistanceMeters?: number;
    graphNodeId: string;
    accuracyMeters?: number;
  };
  destination: {
    type: string;
    facilityId?: string;
    entranceId?: string;
    graphNodeId: string;
    coordinates: GeoJSONPointCoordinates;
  };
  graphComponentId: number;
  distanceMeters: number;
  estimatedDurationSeconds?: number;
  geometry: {
    type: 'LineString';
    coordinates: GeoJSONPointCoordinates[];
  };
  legs: RouteLeg[];
  maneuvers: RouteManeuver[];
  warnings: string[];
  verification: {
    originVerified: boolean;
    destinationVerified: boolean;
    networkVerified: boolean;
    datasetVersion: string;
    unverifiedCadUsed: boolean;
  };
  accessibility: {
    isWheelchairAccessible: boolean;
    mode: 'ACCESSIBLE' | 'STANDARD';
  };
  routingDataVersion: string;
  routingEngineVersion: string;
}

/**
 * Standard API response envelope for routing endpoints.
 */
export interface CampusRouteResponseDto {
  success: boolean;
  status: string;
  navigationAvailable: boolean;
  facilityId?: string;
  message?: string;
  route?: CampusRouteResult;
  timestamp: string;
}

export interface CampusGateFeature extends SpatialProvenance {
  id: string;
  name: string;
  gateType: string;
  isPublicIngress: boolean;
  coordinates: GeoJSONPointCoordinates;
}

export interface CampusBoundaryFeature extends SpatialProvenance {
  id: string;
  name: string;
  geometry: {
    type: 'Polygon';
    coordinates: GeoJSONPointCoordinates[][];
  };
  areaAcres?: number;
  areaSqMeters?: number;
}

export interface CampusMapFeaturesPayload {
  buildings: BuildingLocation[];
  entrances: ExteriorEntrance[];
  paths: PedestrianEdge[];
  gates: CampusGateFeature[];
  campusBoundary: CampusBoundaryFeature | null;
  datasetVersion: string;
}
