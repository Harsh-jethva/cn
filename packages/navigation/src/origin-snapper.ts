import { GeoJSONPointCoordinates, RouteStatus } from '@campusnav/shared';
import { CharusatPlanarGraph, PlanarNode } from './charusat-planar-graph.js';
import { haversineDistanceMeters } from './distance.js';

// Authoritative CHARUSAT Campus AOI Bounding Box
export const CHARUSAT_AOI = {
  LAT_MIN: 22.596,
  LAT_MAX: 22.6095,
  LON_MIN: 72.815,
  LON_MAX: 72.8315,
};

// Maximum allowed GPS horizontal accuracy (meters) for safe pedestrian snapping
export const MAX_ALLOWED_GPS_ACCURACY_METERS = 30.0;

// Maximum allowed distance from user's origin to nearest walkable graph node (meters)
export const DEFAULT_MAX_SNAP_DISTANCE_METERS = 150.0;

export interface SnappedOriginResult {
  success: boolean;
  status: RouteStatus;
  message?: string;
  originRequested?: GeoJSONPointCoordinates;
  originSnapped?: GeoJSONPointCoordinates;
  originSnapDistanceMeters?: number;
  originGraphNodeId?: string;
  snappedNode?: PlanarNode;
  accuracyMeters?: number;
}

export class OriginSnapper {
  /**
   * Validates GPS/requested origin coordinates and snaps to the nearest valid pedestrian graph node.
   * Enforces strict campus boundary checks, GPS accuracy ceilings, and network distance limits.
   */
  public static snapOrigin(
    graph: CharusatPlanarGraph,
    latitude: number,
    longitude: number,
    accuracyMeters?: number,
    maxSnapDistanceMeters = DEFAULT_MAX_SNAP_DISTANCE_METERS,
    maxLiveGpsAccuracyMeters = MAX_ALLOWED_GPS_ACCURACY_METERS,
    allowedComponentId?: number,
  ): SnappedOriginResult {
    // 1. Basic numeric validation
    if (
      typeof latitude !== 'number' ||
      typeof longitude !== 'number' ||
      isNaN(latitude) ||
      isNaN(longitude)
    ) {
      return {
        success: false,
        status: RouteStatus.INVALID_ORIGIN,
        message: 'Invalid coordinate values: latitude and longitude must be valid finite numbers.',
      };
    }

    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return {
        success: false,
        status: RouteStatus.INVALID_ORIGIN,
        message: 'Coordinates out of allowable range [-90..90, -180..180].',
      };
    }

    const requestedCoord: GeoJSONPointCoordinates = [longitude, latitude];

    // 2. Validate Campus AOI Bounds
    if (
      latitude < CHARUSAT_AOI.LAT_MIN ||
      latitude > CHARUSAT_AOI.LAT_MAX ||
      longitude < CHARUSAT_AOI.LON_MIN ||
      longitude > CHARUSAT_AOI.LON_MAX
    ) {
      return {
        success: false,
        status: RouteStatus.ORIGIN_OUTSIDE_CAMPUS,
        message: 'Origin coordinates lie outside supported CHARUSAT campus bounds.',
        originRequested: requestedCoord,
      };
    }

    // 3. Validate GPS accuracy if provided
    if (accuracyMeters !== undefined && accuracyMeters !== null) {
      if (typeof accuracyMeters !== 'number' || isNaN(accuracyMeters) || accuracyMeters <= 0) {
        return {
          success: false,
          status: RouteStatus.INVALID_ORIGIN,
          message: 'GPS accuracy must be a positive number of meters.',
          originRequested: requestedCoord,
        };
      }
      if (accuracyMeters > maxLiveGpsAccuracyMeters) {
        return {
          success: false,
          status: RouteStatus.INVALID_ORIGIN,
          message: `Reported GPS accuracy (${accuracyMeters}m) exceeds maximum allowable threshold (${maxLiveGpsAccuracyMeters}m) for safe pedestrian routing.`,
          originRequested: requestedCoord,
          accuracyMeters,
        };
      }
    }

    // 4. Find nearest pedestrian graph node (filtered by allowedComponentId if specified)
    let nearestNode: PlanarNode | null = null;
    let minDistance = Infinity;

    for (const node of graph.nodes.values()) {
      if (allowedComponentId !== undefined && node.componentId !== allowedComponentId) {
        continue;
      }
      const dist = haversineDistanceMeters(requestedCoord, node.coordinates);
      if (dist < minDistance) {
        minDistance = dist;
        nearestNode = node;
      }
    }

    if (!nearestNode) {
      return {
        success: false,
        status: RouteStatus.NO_ROUTE,
        message: 'No nodes present in pedestrian routing graph.',
        originRequested: requestedCoord,
      };
    }

    const roundedDistance = Math.round(minDistance * 100) / 100;

    // 5. Enforce safety snap threshold
    if (roundedDistance > maxSnapDistanceMeters) {
      return {
        success: false,
        status: RouteStatus.ORIGIN_TOO_FAR_FROM_NETWORK,
        message: `Origin is ${roundedDistance}m away from nearest walkable footpath, exceeding safety limit of ${maxSnapDistanceMeters}m.`,
        originRequested: requestedCoord,
        originSnapped: nearestNode.coordinates,
        originSnapDistanceMeters: roundedDistance,
        originGraphNodeId: nearestNode.nodeId,
        accuracyMeters,
      };
    }

    return {
      success: true,
      status: RouteStatus.ROUTE_FOUND,
      originRequested: requestedCoord,
      originSnapped: nearestNode.coordinates,
      originSnapDistanceMeters: roundedDistance,
      originGraphNodeId: nearestNode.nodeId,
      snappedNode: nearestNode,
      accuracyMeters,
    };
  }
}
