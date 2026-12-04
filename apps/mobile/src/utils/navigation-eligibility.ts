import {
  BuildingLocation,
  FacilityCapabilityStatus,
  LocationVerificationStatus,
} from '@campusnav/shared';

export interface ItemNavigationStatus {
  canNavigate: boolean;
  badgeLabel: string | null;
}

/**
 * Determines whether a campus building is eligible for pedestrian approach routing.
 * Respects Phase 5 GIS capabilityStatus when present, falling back to verified entrances.
 */
export function isBuildingNavigable(building?: BuildingLocation | null): boolean {
  if (!building || building.needsReview) {
    return false;
  }
  if (building.verificationStatus === LocationVerificationStatus.DEPRECATED) {
    return false;
  }
  if (building.capabilityStatus === FacilityCapabilityStatus.BLOCKED_NO_TRACEABLE_PATH) {
    return false;
  }
  if (
    building.capabilityStatus === FacilityCapabilityStatus.REACHABLE_APPROACH ||
    building.capabilityStatus === FacilityCapabilityStatus.REACHABLE_OUTER_WAYPOINT
  ) {
    return true;
  }
  return (
    building.verificationStatus === LocationVerificationStatus.VERIFIED &&
    (building.exteriorEntranceIds?.length ?? 0) > 0
  );
}

/**
 * Shared navigation eligibility guard for Search, Directory, LocationDetail, and Events.
 * Never permits navigation for needsReview or unlinked (no buildingId/locationId) items.
 */
export function getItemNavigationStatus(input: {
  needsReview?: boolean;
  hasBuildingLink: boolean;
  navigationAvailable: boolean;
}): ItemNavigationStatus {
  if (input.needsReview) {
    return { canNavigate: false, badgeLabel: 'Needs review' };
  }
  if (!input.hasBuildingLink) {
    return { canNavigate: false, badgeLabel: 'No building linked' };
  }
  if (!input.navigationAvailable) {
    return { canNavigate: false, badgeLabel: 'Navigation Unavailable' };
  }
  return { canNavigate: true, badgeLabel: null };
}
