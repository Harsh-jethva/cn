import {
  FieldGPSTelemetry,
  GeoJSONPointCoordinates,
  NavigationState,
  RouteManeuver,
} from '@campusnav/shared';
import { NAVIGATION_THRESHOLDS, NavigationThresholds } from '../config/navigation-thresholds';
import { RouteResponseData } from '../services/navigation.api';

export interface LiveGuidanceState {
  navState: NavigationState;
  currentStepIndex: number;
  currentInstruction: string;
  nextInstruction: string | null;
  distanceToNextManeuverMeters: number;
  remainingDistanceMeters: number;
  estimatedRemainingSeconds?: number;
  hasArrived: boolean;
  gpsQualityWarning: string | null;
  consecutiveOffRouteCount: number;
  lastRerouteRequestedAtMs: number | null;
  shouldRequestReroute: boolean;
  crossTrackDistanceMeters: number;
}

const EARTH_RADIUS_M = 6371000;

export function haversineDistanceMeters(
  a: GeoJSONPointCoordinates,
  b: GeoJSONPointCoordinates,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function projectPointToSegment(
  p: GeoJSONPointCoordinates,
  a: GeoJSONPointCoordinates,
  b: GeoJSONPointCoordinates,
): { distanceToSegmentM: number; fractionAlongSegment: number } {
  const cosLat = Math.cos((p[1] * Math.PI) / 180);
  const metersPerDegLat = 111320;
  const metersPerDegLon = 111320 * cosLat;

  const ax = 0;
  const ay = 0;
  const bx = (b[0] - a[0]) * metersPerDegLon;
  const by = (b[1] - a[1]) * metersPerDegLat;
  const px = (p[0] - a[0]) * metersPerDegLon;
  const py = (p[1] - a[1]) * metersPerDegLat;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return { distanceToSegmentM: Math.hypot(px, py), fractionAlongSegment: 0 };
  }

  const t = Math.max(0, Math.min(1, (px * dx + py * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return {
    distanceToSegmentM: Math.hypot(px - projX, py - projY),
    fractionAlongSegment: t,
  };
}

function computeRemainingAlongPolyline(
  pos: GeoJSONPointCoordinates,
  coords: GeoJSONPointCoordinates[],
): { remainingMeters: number; crossTrackMeters: number } {
  if (coords.length === 0) {
    return { remainingMeters: 0, crossTrackMeters: 0 };
  }
  if (coords.length === 1) {
    const d = haversineDistanceMeters(pos, coords[0]!);
    return { remainingMeters: d, crossTrackMeters: d };
  }

  const segLengths: number[] = [];
  for (let i = 0; i < coords.length - 1; i++) {
    segLengths.push(haversineDistanceMeters(coords[i]!, coords[i + 1]!));
  }

  let bestIdx = 0;
  let bestDist = Infinity;
  let bestT = 0;

  for (let i = 0; i < coords.length - 1; i++) {
    const proj = projectPointToSegment(pos, coords[i]!, coords[i + 1]!);
    if (proj.distanceToSegmentM < bestDist) {
      bestDist = proj.distanceToSegmentM;
      bestIdx = i;
      bestT = proj.fractionAlongSegment;
    }
  }

  let remaining = bestDist + (1 - bestT) * segLengths[bestIdx]!;
  for (let i = bestIdx + 1; i < segLengths.length; i++) {
    remaining += segLengths[i]!;
  }

  return {
    remainingMeters: Math.round(remaining * 10) / 10,
    crossTrackMeters: Math.round(bestDist * 10) / 10,
  };
}

export function createInitialGuidanceState(
  routeData: RouteResponseData,
  thresholds: NavigationThresholds = NAVIGATION_THRESHOLDS,
): LiveGuidanceState {
  const maneuvers: RouteManeuver[] = routeData.route.maneuvers ?? [];
  const first = maneuvers[0];
  const second = maneuvers[1];
  const totalDist = routeData.route.totalDistanceMeters;
  const estSec =
    typeof routeData.route.estimatedDurationSeconds === 'number'
      ? routeData.route.estimatedDurationSeconds
      : Math.round(totalDist / thresholds.DEFAULT_WALKING_SPEED_MPS);

  return {
    navState: NavigationState.NAVIGATING,
    currentStepIndex: 0,
    currentInstruction: first?.instruction || 'Follow the pedestrian path',
    nextInstruction: second?.instruction ?? null,
    distanceToNextManeuverMeters: Math.round(first?.distanceMeters ?? totalDist),
    remainingDistanceMeters: Math.round(totalDist),
    estimatedRemainingSeconds: estSec,
    hasArrived: false,
    gpsQualityWarning: null,
    consecutiveOffRouteCount: 0,
    lastRerouteRequestedAtMs: null,
    shouldRequestReroute: false,
    crossTrackDistanceMeters: 0,
  };
}

/**
 * Transitions guidance onto a newly calculated route while preserving cooldown timestamp.
 */
export function applyRerouteToGuidanceState(
  prev: LiveGuidanceState,
  newRouteData: RouteResponseData,
  thresholds: NavigationThresholds = NAVIGATION_THRESHOLDS,
): LiveGuidanceState {
  return {
    ...createInitialGuidanceState(newRouteData, thresholds),
    lastRerouteRequestedAtMs: prev.lastRerouteRequestedAtMs,
  };
}

/**
 * Pure navigation state machine step.
 * Advances maneuvers monotonically, ignores low-accuracy GPS fixes for arrival/progress/off-route,
 * detects off-route deviations with confirmation count + cooldown,
 * and transitions to ARRIVED within ARRIVAL_RADIUS_M of the destination.
 */
export function stepGuidanceState(
  prev: LiveGuidanceState,
  routeData: RouteResponseData,
  telemetry: FieldGPSTelemetry,
  thresholds: NavigationThresholds = NAVIGATION_THRESHOLDS,
  nowMs: number = Date.now(),
): LiveGuidanceState {
  if (prev.hasArrived || prev.navState === NavigationState.ARRIVED) {
    return prev.shouldRequestReroute ? { ...prev, shouldRequestReroute: false } : prev;
  }

  if (telemetry.accuracyMeters > thresholds.MAX_USABLE_GPS_ACCURACY_M) {
    return {
      ...prev,
      shouldRequestReroute: false,
      gpsQualityWarning: `Weak GPS signal (±${Math.round(telemetry.accuracyMeters)}m). Waiting for accurate fix.`,
    };
  }

  const coords = routeData.route.geometry?.coordinates ?? [];
  const maneuvers: RouteManeuver[] = routeData.route.maneuvers ?? [];
  const destCoord =
    routeData.destinationEntrance?.coordinates ??
    coords[coords.length - 1];

  const distToDest = destCoord
    ? haversineDistanceMeters(telemetry.coordinates, destCoord)
    : Infinity;

  if (distToDest <= thresholds.ARRIVAL_RADIUS_M) {
    const arriveStepIdx = Math.max(0, maneuvers.length - 1);
    return {
      navState: NavigationState.ARRIVED,
      currentStepIndex: arriveStepIdx,
      currentInstruction: maneuvers[arriveStepIdx]?.instruction || 'You have arrived',
      nextInstruction: null,
      distanceToNextManeuverMeters: 0,
      remainingDistanceMeters: 0,
      estimatedRemainingSeconds: 0,
      hasArrived: true,
      gpsQualityWarning: null,
      consecutiveOffRouteCount: 0,
      lastRerouteRequestedAtMs: prev.lastRerouteRequestedAtMs,
      shouldRequestReroute: false,
      crossTrackDistanceMeters: Math.round(distToDest),
    };
  }

  const { remainingMeters, crossTrackMeters } = computeRemainingAlongPolyline(
    telemetry.coordinates,
    coords,
  );

  const isOffRoute = coords.length > 0 && crossTrackMeters > thresholds.OFF_ROUTE_DISTANCE_M;

  let nextNavState = NavigationState.NAVIGATING;
  let nextOffRouteCount = 0;
  let nextLastRerouteAtMs = prev.lastRerouteRequestedAtMs;
  let shouldRequestReroute = false;

  if (isOffRoute) {
    nextNavState = NavigationState.OFF_ROUTE_WAITING;
    nextOffRouteCount = prev.consecutiveOffRouteCount + 1;
    const cooldownElapsed =
      prev.lastRerouteRequestedAtMs === null ||
      nowMs - prev.lastRerouteRequestedAtMs >= thresholds.REROUTE_COOLDOWN_MS;

    if (nextOffRouteCount >= thresholds.OFF_ROUTE_CONFIRMATION_COUNT && cooldownElapsed) {
      shouldRequestReroute = true;
      nextLastRerouteAtMs = nowMs;
      nextOffRouteCount = 0;
    }
  }

  // Monotonic maneuver step progression while on the active corridor
  let nextIdx = prev.currentStepIndex;
  if (!isOffRoute) {
    while (nextIdx < maneuvers.length - 1) {
      const step = maneuvers[nextIdx];
      if (!step) break;
      const distToEnd = haversineDistanceMeters(telemetry.coordinates, step.endCoordinates);
      if (distToEnd <= thresholds.MANEUVER_ADVANCE_RADIUS_M) {
        nextIdx++;
      } else {
        break;
      }
    }
  }

  const activeStep = maneuvers[nextIdx];
  const upcomingStep = maneuvers[nextIdx + 1] ?? null;
  const distToStepEnd = activeStep
    ? Math.round(haversineDistanceMeters(telemetry.coordinates, activeStep.endCoordinates))
    : Math.round(remainingMeters);

  const estSec = Math.round(remainingMeters / thresholds.DEFAULT_WALKING_SPEED_MPS);

  return {
    navState: nextNavState,
    currentStepIndex: nextIdx,
    currentInstruction: activeStep?.instruction || prev.currentInstruction,
    nextInstruction: upcomingStep?.instruction ?? null,
    distanceToNextManeuverMeters: distToStepEnd,
    remainingDistanceMeters: Math.round(remainingMeters),
    estimatedRemainingSeconds: estSec,
    hasArrived: false,
    gpsQualityWarning: null,
    consecutiveOffRouteCount: nextOffRouteCount,
    lastRerouteRequestedAtMs: nextLastRerouteAtMs,
    shouldRequestReroute,
    crossTrackDistanceMeters: Math.round(crossTrackMeters),
  };
}
