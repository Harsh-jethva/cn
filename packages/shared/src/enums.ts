/**
 * Role assigned to users within the CHARUSAT CampusNav system.
 */
export enum UserRole {
  STUDENT = 'STUDENT',
  CAMPUS_SURVEYOR = 'CAMPUS_SURVEYOR',
  CAMPUS_MANAGER = 'CAMPUS_MANAGER',
  ADMIN = 'ADMIN',
}

/**
 * Capability-based permissions for fine-grained authorization.
 */
export enum UserPermission {
  FIELD_SURVEY_CREATE = 'FIELD_SURVEY_CREATE',
  FIELD_SURVEY_SUBMIT = 'FIELD_SURVEY_SUBMIT',
  FIELD_SURVEY_REVIEW = 'FIELD_SURVEY_REVIEW',
  FIELD_SURVEY_APPROVE = 'FIELD_SURVEY_APPROVE',
  FIELD_SURVEY_REJECT = 'FIELD_SURVEY_REJECT',
  SPATIAL_DATA_PROMOTE = 'SPATIAL_DATA_PROMOTE',
  EVENT_CREATE = 'EVENT_CREATE',
  EVENT_EDIT = 'EVENT_EDIT',
  EVENT_PUBLISH = 'EVENT_PUBLISH',
  EVENT_DELETE = 'EVENT_DELETE',
  DIRECTORY_CREATE = 'DIRECTORY_CREATE',
  DIRECTORY_EDIT = 'DIRECTORY_EDIT',
  DIRECTORY_DELETE = 'DIRECTORY_DELETE',
}

/**
 * Controlled categories for CHARUSAT campus facilities and directory entities.
 */
export enum FacilityCategory {
  ACADEMIC_BUILDING = 'ACADEMIC_BUILDING',
  ADMINISTRATION = 'ADMINISTRATION',
  DEPARTMENT = 'DEPARTMENT',
  LAB = 'LAB',
  LIBRARY = 'LIBRARY',
  HOSTEL = 'HOSTEL',
  CANTEEN = 'CANTEEN',
  SPORTS = 'SPORTS',
  MEDICAL = 'MEDICAL',
  PARKING = 'PARKING',
  FACILITY = 'FACILITY',
  SERVICE = 'SERVICE',
  OTHER = 'OTHER',
}

/**
 * Explicit mapping of roles to capability permissions.
 */
export const ROLE_PERMISSIONS: Record<UserRole, UserPermission[]> = {
  [UserRole.STUDENT]: [],
  [UserRole.CAMPUS_SURVEYOR]: [
    UserPermission.FIELD_SURVEY_CREATE,
    UserPermission.FIELD_SURVEY_SUBMIT,
  ],
  [UserRole.CAMPUS_MANAGER]: [
    UserPermission.FIELD_SURVEY_CREATE,
    UserPermission.FIELD_SURVEY_SUBMIT,
    UserPermission.FIELD_SURVEY_REVIEW,
    UserPermission.FIELD_SURVEY_APPROVE,
    UserPermission.FIELD_SURVEY_REJECT,
    UserPermission.SPATIAL_DATA_PROMOTE,
    UserPermission.EVENT_CREATE,
    UserPermission.EVENT_EDIT,
    UserPermission.EVENT_PUBLISH,
    UserPermission.EVENT_DELETE,
    UserPermission.DIRECTORY_CREATE,
    UserPermission.DIRECTORY_EDIT,
    UserPermission.DIRECTORY_DELETE,
  ],
  [UserRole.ADMIN]: [
    UserPermission.FIELD_SURVEY_CREATE,
    UserPermission.FIELD_SURVEY_SUBMIT,
    UserPermission.FIELD_SURVEY_REVIEW,
    UserPermission.FIELD_SURVEY_APPROVE,
    UserPermission.FIELD_SURVEY_REJECT,
    UserPermission.SPATIAL_DATA_PROMOTE,
    UserPermission.EVENT_CREATE,
    UserPermission.EVENT_EDIT,
    UserPermission.EVENT_PUBLISH,
    UserPermission.EVENT_DELETE,
    UserPermission.DIRECTORY_CREATE,
    UserPermission.DIRECTORY_EDIT,
    UserPermission.DIRECTORY_DELETE,
  ],
};

/**
 * Helper function to verify if a given user role possesses a specific permission.
 */
export function hasPermission(role: UserRole, permission: UserPermission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

/**
 * Verification state of campus geographic features (locations, entrances, pedestrian paths).
 */
export enum LocationVerificationStatus {
  VERIFIED = 'VERIFIED',
  PENDING = 'PENDING',
  UNVERIFIED = 'UNVERIFIED',
  DEPRECATED = 'DEPRECATED',
}

/**
 * Status of campus events.
 */
export enum EventStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

/**
 * Audience visibility of campus events.
 */
export enum EventVisibility {
  PUBLIC = 'PUBLIC',
  STUDENTS_ONLY = 'STUDENTS_ONLY',
}

/**
 * Mobile application navigation state machine states.
 */
export enum NavigationState {
  IDLE = 'IDLE',
  SEARCHING = 'SEARCHING',
  DESTINATION_SELECTED = 'DESTINATION_SELECTED',
  ROUTING = 'ROUTING',
  NAVIGATING = 'NAVIGATING',
  OFF_ROUTE_WAITING = 'OFF_ROUTE_WAITING',
  ARRIVED = 'ARRIVED',
}

/**
 * GPS signal accuracy categorization.
 * - GOOD: accuracy <= 15m
 * - DEGRADED: 15m < accuracy <= 20m
 * - LOW_ACCURACY: accuracy > 20m
 * - PERMISSION_DENIED: User denied location permission
 */
export enum GPSAccuracyState {
  GOOD = 'GOOD',
  DEGRADED = 'DEGRADED',
  LOW_ACCURACY = 'LOW_ACCURACY',
  PERMISSION_DENIED = 'PERMISSION_DENIED',
}

/**
 * Source of origin point used for route calculation.
 */
export enum OriginSource {
  LIVE_GPS = 'LIVE_GPS',
  MANUAL_VENUE = 'MANUAL_VENUE',
  MANUAL_ENTRANCE = 'MANUAL_ENTRANCE',
  MANUAL_NETWORK_NODE = 'MANUAL_NETWORK_NODE',
}

/**
 * Classification of emails for event ingestion.
 */
export enum EventEmailClassification {
  EVENT = 'EVENT',
  NON_EVENT = 'NON_EVENT',
  UNCERTAIN = 'UNCERTAIN',
}

/**
 * Venue to campus database location matching status.
 */
export enum LocationMatchStatus {
  VERIFIED = 'VERIFIED',
  MATCHED_UNVERIFIED = 'MATCHED_UNVERIFIED',
  AMBIGUOUS = 'AMBIGUOUS',
  NOT_FOUND = 'NOT_FOUND',
  DEPRECATED = 'DEPRECATED',
}

/**
 * Pedestrian navigation eligibility for event drafts and events.
 */
export enum NavigationReadiness {
  READY = 'READY',
  NOT_READY = 'NOT_READY',
}

/**
 * Moderation and lifecycle status for ingested event drafts.
 */
export enum EventDraftStatus {
  PENDING_REVIEW = 'PENDING_REVIEW',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  PUBLISHED = 'PUBLISHED',
  NEEDS_CORRECTION = 'NEEDS_CORRECTION',
}

/**
 * Routing status enum representing deterministic pathfinder and API outcomes.
 */
export enum RouteStatus {
  ROUTE_FOUND = 'ROUTE_FOUND',
  DESTINATION_ENTRANCE_UNVERIFIED = 'DESTINATION_ENTRANCE_UNVERIFIED',
  NO_ROUTE = 'NO_ROUTE',
  NO_VERIFIED_ACCESSIBLE_ROUTE = 'NO_VERIFIED_ACCESSIBLE_ROUTE',
  INVALID_ORIGIN = 'INVALID_ORIGIN',
  INVALID_DESTINATION = 'INVALID_DESTINATION',
  COMPONENT_MISMATCH = 'COMPONENT_MISMATCH',
  ORIGIN_OUTSIDE_CAMPUS = 'ORIGIN_OUTSIDE_CAMPUS',
  ORIGIN_TOO_FAR_FROM_NETWORK = 'ORIGIN_TOO_FAR_FROM_NETWORK',
}

/**
 * Deterministic turn-by-turn maneuver types.
 */
export enum ManeuverType {
  START = 'START',
  CONTINUE = 'CONTINUE',
  TURN_LEFT = 'TURN_LEFT',
  TURN_RIGHT = 'TURN_RIGHT',
  UTURN = 'UTURN',
  ARRIVE = 'ARRIVE',
}

/**
 * Routing profiles supported by CHARUSAT pedestrian router.
 */
export enum RoutingProfile {
  DEFAULT = 'DEFAULT',
  VERIFIED_ONLY = 'VERIFIED_ONLY',
  ACCESSIBLE = 'ACCESSIBLE',
}

/**
 * Capability status from the Phase 5 CHARUSAT facility capability registry.
 */
export enum FacilityCapabilityStatus {
  REACHABLE_APPROACH = 'REACHABLE_APPROACH',
  REACHABLE_OUTER_WAYPOINT = 'REACHABLE_OUTER_WAYPOINT',
  BLOCKED_NO_TRACEABLE_PATH = 'BLOCKED_NO_TRACEABLE_PATH',
}

