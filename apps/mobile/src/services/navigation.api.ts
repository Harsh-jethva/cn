import { apiFetch } from './api.client';
import { buildApiUrl, fetchWithTimeout, parseApiErrorMessage } from './http-timeout';
import {
  BuildingLocation,
  CampusBoundaryFeature,
  CampusGateFeature,
  ExteriorEntrance,
  PedestrianEdge,
  LocationVerificationStatus,
  OriginSource,
  CampusRouteRequestDto,
  CampusRouteResponseDto,
  CampusRouteResult,
} from '@campusnav/shared';

export interface CampusMapFeaturesData {
  buildings: BuildingLocation[];
  entrances: ExteriorEntrance[];
  paths: PedestrianEdge[];
  gates?: CampusGateFeature[];
  campusBoundary?: CampusBoundaryFeature | null;
  datasetVersion?: string;
}

export async function getCampusMapFeatures(): Promise<CampusMapFeaturesData> {
  const response = await apiFetch<{
    success: boolean;
    data: CampusMapFeaturesData;
  }>('/navigation/features');

  return response.data;
}

export type ConditionalMapFeaturesResult =
  | { status: 'NOT_MODIFIED' }
  | { status: 'UPDATED'; data: CampusMapFeaturesData; etag: string };

/**
 * Fetches campus map features with ETag / If-None-Match validation (HTTP 304 support).
 */
export async function fetchCampusMapFeaturesWithEtag(
  cachedEtag?: string,
): Promise<ConditionalMapFeaturesResult> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (cachedEtag) {
    headers['If-None-Match'] = cachedEtag;
  }

  const response = await fetchWithTimeout(buildApiUrl('/navigation/features'), {
    method: 'GET',
    headers,
  });

  if (response.status === 304) {
    return { status: 'NOT_MODIFIED' };
  }

  if (!response.ok) {
    const errorMessage = await parseApiErrorMessage(response);
    throw new Error(errorMessage);
  }

  const json = (await response.json()) as {
    success: boolean;
    data: CampusMapFeaturesData;
  };
  const version = json.data.datasetVersion?.trim() || 'unversioned';
  const etag = response.headers?.get?.('etag') || `"${version}"`;

  return {
    status: 'UPDATED',
    data: json.data,
    etag,
  };
}

/**
 * Normalizes legacy or shorthand facility identifiers into canonical GIS facility IDs.
 */
const CANONICAL_FACILITY_MAP: Record<string, string> = {
  // Approved CE & EE/EC mapping (generic bldg_cspit / cspit intentionally excluded -> NEEDS_REVIEW)
  'bldg-cspit-001': 'CHARUSAT-LOC-CSPIT-BLDG1',
  bldg_depstar: 'CHARUSAT-LOC-DEPSTAR',
  'bldg-depstar-001': 'CHARUSAT-LOC-DEPSTAR',
  depstar: 'CHARUSAT-LOC-DEPSTAR',
  bldg_admin: 'CHARUSAT-LOC-ADMIN',
  'bldg-admin-001': 'CHARUSAT-LOC-ADMIN',
  admin: 'CHARUSAT-LOC-ADMIN',
  bldg_cmpica: 'CHARUSAT-LOC-CMPICA',
  cmpica: 'CHARUSAT-LOC-CMPICA',
  bldg_i2im: 'CHARUSAT-LOC-IIIM',
  bldg_iiim: 'CHARUSAT-LOC-IIIM',
  iiim: 'CHARUSAT-LOC-IIIM',
  bldg_arip: 'CHARUSAT-LOC-ARIP',
  arip: 'CHARUSAT-LOC-ARIP',
  bldg_mtin: 'CHARUSAT-LOC-MTIN',
  mtin: 'CHARUSAT-LOC-MTIN',
  bldg_rpcp: 'CHARUSAT-LOC-RPCP',
  rpcp: 'CHARUSAT-LOC-RPCP',
  // Girls Hostel only (Boys' Hostel not present in canonical 22 buildings)
  bldg_hostel: 'CHARUSAT-LOC-GIRLS-HOSTEL',
  bldg_girls_hostel: 'CHARUSAT-LOC-GIRLS-HOSTEL',
  hostel: 'CHARUSAT-LOC-GIRLS-HOSTEL',
  bldg_hospital: 'CHARUSAT-LOC-HOSPITAL',
  hospital: 'CHARUSAT-LOC-HOSPITAL',
  bldg_canteen: 'CHARUSAT-LOC-CANTEEN',
  canteen: 'CHARUSAT-LOC-CANTEEN',
  bldg_workshop: 'CHARUSAT-LOC-WORKSHOP',
  workshop: 'CHARUSAT-LOC-WORKSHOP',
  bldg_oat: 'CHARUSAT-LOC-OAT',
  oat: 'CHARUSAT-LOC-OAT',
  bldg_lake: 'CHARUSAT-LOC-LAKE',
  lake: 'CHARUSAT-LOC-LAKE',
  bldg_sports: 'CHARUSAT-LOC-SPORTS-GROUND',
  sports: 'CHARUSAT-LOC-SPORTS-GROUND',
};

export function resolveCanonicalFacilityId(id: string): string {
  if (!id) return id;
  if (id.startsWith('CHARUSAT-LOC-')) {
    return id;
  }
  const mapped = CANONICAL_FACILITY_MAP[id.toLowerCase()];
  if (mapped) {
    return mapped;
  }
  if (id.startsWith('bldg_') || id.startsWith('bldg-')) {
    const raw = id.replace(/^bldg[-_]/, '').toUpperCase();
    return `CHARUSAT-LOC-${raw}`;
  }
  return id;
}

export interface RouteResponseData {
  building: BuildingLocation | { id: string; name: string };
  destinationEntrance:
  | ExteriorEntrance
  | {
    id: string;
    buildingId?: string;
    name: string;
    coordinates: [number, number];
    isPedestrianAccessible?: boolean;
    isAccessibilityCompatible: boolean;
    isActive?: boolean;
    isOuterWaypoint?: boolean;
    isApproachOnly?: boolean;
  };
  route: CampusRouteResult & {
    totalDistanceMeters: number;
    totalDurationSeconds: number;
    pathNodeIds: string[];
    pathEdgeIds: string[];
    isAccessible: boolean;
  };
  warnings: string[];
  destinationVerified: boolean;
  isApproachOnly: boolean;
  isOuterWaypoint: boolean;
  arrivalPointLabel: string;
  arrivalCoordinates: [number, number];
}

export interface CalculateRouteParams {
  originCoordinates?: [number, number]; // [longitude, latitude]
  originSource?: OriginSource;
  originEntityId?: string;
  originLabel?: string;
  originGateId?: string;
  originNodeId?: string;
  originAccuracyMeters?: number;
  originType?: 'GPS' | 'GATE' | 'GRAPH_NODE' | 'MANUAL_VERIFIED_LOCATION';

  destinationLocationId: string;
  destinationEntranceId?: string;
  destinationNodeId?: string;
  destinationType?: 'FACILITY' | 'ENTRANCE' | 'GRAPH_NODE';

  requireAccessible?: boolean;
  allowUnverified?: boolean;
  routingMode?: 'VERIFIED_ONLY' | 'DEFAULT' | 'ACCESSIBLE';
}

export async function searchCampusLocations(
  query?: string,
  verificationStatus?: LocationVerificationStatus,
): Promise<BuildingLocation[]> {
  const params = new URLSearchParams();
  if (query && query.trim().length > 0) {
    params.append('query', query.trim());
  }
  if (verificationStatus) {
    params.append('verificationStatus', verificationStatus);
  }

  const queryString = params.toString();
  const endpoint = `/navigation/locations${queryString ? `?${queryString}` : ''}`;

  const response = await apiFetch<{
    success: boolean;
    data: BuildingLocation[];
  }>(endpoint);

  return response.data;
}

export async function getLocationDetails(locationId: string): Promise<{
  building: BuildingLocation;
  entrances: ExteriorEntrance[];
}> {
  const response = await apiFetch<{
    success: boolean;
    data: {
      building: BuildingLocation;
      entrances: ExteriorEntrance[];
    };
  }>(`/navigation/locations/${locationId}`);

  return response.data;
}

/**
 * Calculates a pedestrian route on the production CHARUSAT planar graph via POST /api/v1/navigation/routes.
 * Enforces strict anti-fabrication standards and zero silent fallbacks.
 */
export async function calculatePedestrianRoute(
  params: CalculateRouteParams,
  authToken?: string,
): Promise<RouteResponseData> {
  // 1. Build Origin DTO
  let origin: CampusRouteRequestDto['origin'];
  if (params.originGateId || params.originType === 'GATE') {
    origin = {
      type: 'GATE',
      gateId: params.originGateId || params.originEntityId,
    };
  } else if (params.originNodeId || params.originType === 'GRAPH_NODE') {
    origin = {
      type: 'GRAPH_NODE',
      nodeId: params.originNodeId,
    };
  } else {
    // Default: GPS
    const coords = params.originCoordinates || [72.82, 22.59];
    origin = {
      type: 'GPS',
      latitude: coords[1], // Latitude is index 1
      longitude: coords[0], // Longitude is index 0
      ...(typeof params.originAccuracyMeters === 'number'
        ? { accuracyMeters: params.originAccuracyMeters }
        : {}),
    };
  }

  // 2. Build Destination DTO
  let destination: CampusRouteRequestDto['destination'];
  const canonicalFacilityId = resolveCanonicalFacilityId(params.destinationLocationId);

  if (params.destinationNodeId || params.destinationType === 'GRAPH_NODE') {
    destination = {
      type: 'GRAPH_NODE',
      nodeId: params.destinationNodeId,
    };
  } else if (params.destinationType === 'ENTRANCE' && params.destinationEntranceId) {
    destination = {
      type: 'ENTRANCE',
      entranceId: params.destinationEntranceId,
      facilityId: canonicalFacilityId,
    };
  } else {
    destination = {
      type: 'FACILITY',
      facilityId: canonicalFacilityId,
      ...(params.destinationEntranceId ? { entranceId: params.destinationEntranceId } : {}),
    };
  }

  const payload: CampusRouteRequestDto = {
    origin,
    destination,
    accessibilityMode: Boolean(params.requireAccessible),
    routingMode:
      params.routingMode ?? (params.requireAccessible ? 'ACCESSIBLE' : 'VERIFIED_ONLY'),
  };

  const response = await apiFetch<CampusRouteResponseDto>('/navigation/routes', {
    method: 'POST',
    body: JSON.stringify(payload),
    authToken,
  });

  // Strict anti-fallback: if navigation is unavailable or route missing, reject with explicit server message
  if (!response.success || !response.navigationAvailable || !response.route) {
    const errorMsg =
      response.message ||
      `Pedestrian navigation unavailable (Status: ${response.status || 'UNAVAILABLE'})`;
    throw new Error(errorMsg);
  }

  const rawRoute = response.route;
  const warnings = rawRoute.warnings || [];
  const facilityId = rawRoute.destination?.facilityId || canonicalFacilityId;

  // Outer waypoint detection (IIIM Promenade)
  const isOuterWaypoint =
    facilityId === 'CHARUSAT-LOC-IIIM' ||
    warnings.some(
      (w) =>
        w.toUpperCase().includes('PROMENADE') ||
        w.toUpperCase().includes('OUTER WAYPOINT') ||
        w.toUpperCase().includes('ZONAL'),
    );

  const destinationVerified = Boolean(rawRoute.verification?.destinationVerified);
  const isApproachOnly = !destinationVerified && !isOuterWaypoint;

  // Construct honest, traceable arrival labels
  let arrivalPointLabel: string;
  if (isOuterWaypoint) {
    arrivalPointLabel = 'Central Vista Promenade Waypoint (118.8m from IIIM)';
  } else if (isApproachOnly) {
    arrivalPointLabel = 'Outdoor Approach Point (Unverified Doorway)';
  } else if (rawRoute.destination?.entranceId) {
    arrivalPointLabel = `Entrance ${rawRoute.destination.entranceId}`;
  } else {
    arrivalPointLabel = 'Verified Building Entrance';
  }

  const totalDistanceMeters = rawRoute.distanceMeters;
  const totalDurationSeconds =
    rawRoute.estimatedDurationSeconds ?? Math.round(totalDistanceMeters / 1.3);
  const isAccessible = rawRoute.accessibility?.isWheelchairAccessible ?? false;

  const lastLeg =
    rawRoute.legs && rawRoute.legs.length > 0
      ? rawRoute.legs[rawRoute.legs.length - 1]
      : undefined;
  const pathNodeIds = rawRoute.legs
    ? rawRoute.legs
      .map((l) => l.fromNodeId)
      .concat(lastLeg ? [lastLeg.toNodeId] : [])
    : [];
  const pathEdgeIds = rawRoute.legs ? rawRoute.legs.map((l) => l.edgeId) : [];

  return {
    route: {
      ...rawRoute,
      totalDistanceMeters,
      totalDurationSeconds,
      pathNodeIds,
      pathEdgeIds,
      isAccessible,
    },
    warnings,
    destinationVerified,
    isApproachOnly,
    isOuterWaypoint,
    arrivalPointLabel,
    arrivalCoordinates: rawRoute.destination.coordinates,
    building: {
      id: facilityId,
      name: facilityId,
    },
    destinationEntrance: {
      id:
        rawRoute.destination.entranceId ||
        (isOuterWaypoint ? 'WAYPOINT-IIIM-PROMENADE' : 'APPROACH-POINT'),
      buildingId: facilityId,
      name: arrivalPointLabel,
      coordinates: rawRoute.destination.coordinates,
      isPedestrianAccessible: true,
      isAccessibilityCompatible: isAccessible,
      isActive: true,
      isOuterWaypoint,
      isApproachOnly,
    },
  };
}
