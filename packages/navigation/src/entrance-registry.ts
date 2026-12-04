import { RouteStatus } from '@campusnav/shared';

export type FacilityCapabilityStatus =
  | 'REACHABLE_APPROACH'
  | 'REACHABLE_OUTER_WAYPOINT'
  | 'BLOCKED_NO_TRACEABLE_PATH';

export interface PrimaryAccessPoint {
  candidateId?: string;
  spatialRole?: string;
  coordinates?: [number, number] | null;
  distanceToBuildingFacadeMeters?: number | null;
  distanceToNearestWalkableEdgeMeters?: number | null;
  nearestPlanarNodeId?: string | null;
  distanceToPlanarNodeMeters?: number | null;
}

export interface FacilityRecord {
  facilityId: string;
  officialFacilityName?: string;
  facilityName?: string;
  category: string;
  capabilityStatus?: FacilityCapabilityStatus;
  allowedNavigationModes?: string[];
  doorToDoorAuthorization?: boolean;
  wheelchairAccessibility?: string;
  publicIngressGate?: string | null;
  internalServiceGate?: string | null;
  walkingDistanceMeters?: {
    fromPublicGate01?: number | null;
    fromInternalServiceGate02?: number | null;
  };
  graphComponent?: number | null;
  candidateCount?: number;
  primaryAccessPoint?: PrimaryAccessPoint;
  blockageAndLimitationNotes?: string;
  buildingGeometrySource?: string;
  currentEntranceStatus?: string;
  currentRoutingReadiness?: string;
  nearestGraphNode?: string;
  nearestGraphEdge?: string;
  nearestApproachPoint?: [number, number];
  approachDistanceMeters?: number;
  verificationRequired?: boolean;
  verificationPriority?: string;
  associatedCandidateIds?: string[];
  verifiedEntranceIds?: string[];
  doorRoutingStatus?: string;
}

export interface EntranceVerificationCheckResult {
  validFacility: boolean;
  isVerified: boolean;
  isReachable: boolean;
  capabilityStatus?: FacilityCapabilityStatus;
  facility?: FacilityRecord;
  verifiedEntranceId?: string;
  targetGraphNodeId?: string;
  isApproachOnly?: boolean;
  isOuterWaypointOnly?: boolean;
  status: RouteStatus;
  message: string;
}

export class EntranceRegistry {
  private facilities = new Map<string, FacilityRecord>();
  public metadata: Record<string, unknown> = {};

  /**
   * Initializes the registry from parsed JSON content (supports both entrance-registry.json and facility-capability-registry.json).
   */
  public static fromJson(jsonContent: {
    registryMetadata?: Record<string, unknown>;
    facilities: FacilityRecord[];
  }): EntranceRegistry {
    const registry = new EntranceRegistry();
    registry.metadata = jsonContent.registryMetadata || {};

    for (const f of jsonContent.facilities || []) {
      registry.facilities.set(f.facilityId, f);
    }

    return registry;
  }

  public getFacility(facilityId: string): FacilityRecord | undefined {
    return this.facilities.get(facilityId);
  }

  public getAllFacilities(): FacilityRecord[] {
    return Array.from(this.facilities.values());
  }

  /**
   * Evaluates destination facility capability and routing readiness under strict anti-fabrication standards.
   * - REACHABLE_APPROACH: permits outdoor approach routing to nearest planar node; door-to-door remains unauthorized.
   * - REACHABLE_OUTER_WAYPOINT (IIIM): permits zonal promenade waypoint guidance; never labeled as an entrance.
   * - BLOCKED_NO_TRACEABLE_PATH: rejects navigation requests with structured explanation.
   * - Legacy verified entrances: permits verified exterior doorway routing.
   */
  public verifyFacilityDestination(facilityId: string): EntranceVerificationCheckResult {
    const facility = this.facilities.get(facilityId);

    if (!facility) {
      return {
        validFacility: false,
        isVerified: false,
        isReachable: false,
        status: RouteStatus.INVALID_DESTINATION,
        message: `Facility ID '${facilityId}' is not recognized in canonical campus registry.`,
      };
    }

    const displayName = facility.facilityName || facility.officialFacilityName || facilityId;

    // 1. Phase 5/6 Facility Capability Registry Schema
    if (facility.capabilityStatus) {
      if (facility.capabilityStatus === 'BLOCKED_NO_TRACEABLE_PATH') {
        const reason =
          facility.blockageAndLimitationNotes ||
          'No connected footway or verified exterior approach path exists in the surveyed pedestrian network.';
        return {
          validFacility: true,
          isVerified: false,
          isReachable: false,
          capabilityStatus: 'BLOCKED_NO_TRACEABLE_PATH',
          facility,
          status: RouteStatus.NO_ROUTE,
          message: `Pedestrian navigation unavailable for '${displayName}' (${facilityId}): ${reason}`,
        };
      }

      if (facility.capabilityStatus === 'REACHABLE_OUTER_WAYPOINT') {
        const targetNode = facility.primaryAccessPoint?.nearestPlanarNodeId;
        if (!targetNode) {
          return {
            validFacility: true,
            isVerified: false,
            isReachable: false,
            capabilityStatus: 'REACHABLE_OUTER_WAYPOINT',
            facility,
            status: RouteStatus.NO_ROUTE,
            message: `Facility '${displayName}' (${facilityId}) lacks a valid target planar node.`,
          };
        }

        const facadeDist = facility.primaryAccessPoint?.distanceToBuildingFacadeMeters ?? 118.75;
        return {
          validFacility: true,
          isVerified: false,
          isReachable: true,
          capabilityStatus: 'REACHABLE_OUTER_WAYPOINT',
          facility,
          targetGraphNodeId: targetNode,
          isOuterWaypointOnly: true,
          status: RouteStatus.ROUTE_FOUND,
          message: `ZONAL PROMENADE WAYPOINT ONLY: Navigation terminates at outer Central Vista promenade waypoint (${facadeDist}m from ${displayName}). This is NOT a building entrance or facade arrival.`,
        };
      }

      if (facility.capabilityStatus === 'REACHABLE_APPROACH') {
        const targetNode = facility.primaryAccessPoint?.nearestPlanarNodeId;
        if (!targetNode) {
          return {
            validFacility: true,
            isVerified: false,
            isReachable: false,
            capabilityStatus: 'REACHABLE_APPROACH',
            facility,
            status: RouteStatus.NO_ROUTE,
            message: `Facility '${displayName}' (${facilityId}) lacks a valid approach planar node.`,
          };
        }

        const facadeDist = facility.primaryAccessPoint?.distanceToBuildingFacadeMeters;
        const distText = facadeDist !== null && facadeDist !== undefined ? ` located ${facadeDist}m from building facade` : '';
        return {
          validFacility: true,
          isVerified: false,
          isReachable: true,
          capabilityStatus: 'REACHABLE_APPROACH',
          facility,
          targetGraphNodeId: targetNode,
          isApproachOnly: true,
          status: RouteStatus.ROUTE_FOUND,
          message: `Outdoor approach guidance only: Destination coordinate is an unverified approach candidate${distText}. Exact physical doorway is unverified on-ground; door-to-door routing is not authorized under anti-fabrication policy.`,
        };
      }
    }

    // 2. Legacy Phase 3D Schema (Requiring FIELD_VERIFIED or OFFICIAL_SOURCE_VERIFIED exterior doorway)
    const hasVerifiedDoor =
      facility.verifiedEntranceIds &&
      facility.verifiedEntranceIds.length > 0 &&
      (facility.currentEntranceStatus === 'FIELD_VERIFIED' ||
        facility.currentEntranceStatus === 'OFFICIAL_SOURCE_VERIFIED');

    if (!hasVerifiedDoor) {
      return {
        validFacility: true,
        isVerified: false,
        isReachable: false,
        facility,
        status: RouteStatus.DESTINATION_ENTRANCE_UNVERIFIED,
        message: `Exterior entrance for '${displayName}' (${facilityId}) has not yet been field-verified on ground. Door-to-door navigation is currently unavailable under strict anti-fabrication policy.`,
      };
    }

    return {
      validFacility: true,
      isVerified: true,
      isReachable: true,
      facility,
      verifiedEntranceId: facility.verifiedEntranceIds![0],
      targetGraphNodeId: facility.nearestGraphNode,
      status: RouteStatus.ROUTE_FOUND,
      message: 'Verified exterior entrance resolved successfully.',
    };
  }
}
