import { GeoJSONPointCoordinates, ManeuverType } from '@campusnav/shared';
import { haversineDistanceMeters } from './distance.js';

export interface RouteManeuverStep {
  stepIndex: number;
  maneuverType: ManeuverType;
  instruction: string;
  distanceMeters: number;
  durationSeconds?: number;
  startCoordinates: GeoJSONPointCoordinates;
  endCoordinates: GeoJSONPointCoordinates;
}

export function calculateBearing(
  coord1: GeoJSONPointCoordinates,
  coord2: GeoJSONPointCoordinates,
): number {
  const lon1 = (coord1[0] * Math.PI) / 180;
  const lat1 = (coord1[1] * Math.PI) / 180;
  const lon2 = (coord2[0] * Math.PI) / 180;
  const lat2 = (coord2[1] * Math.PI) / 180;

  const dLon = lon2 - lon1;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);

  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return (brng + 360) % 360;
}

export function calculateAngleDelta(bearing1: number, bearing2: number): number {
  let delta = bearing2 - bearing1;
  while (delta > 180) delta -= 360;
  while (delta < -180) delta += 360;
  return delta;
}

const MIN_SIGNIFICANT_SEGMENT_METERS = 1.0;

/**
 * Strips duplicate vertices and sub-meter (< 1m) micro-stubs that corrupt bearings
 * and emit 0m phantom turns, while preserving exact start and end coordinates.
 */
function cleanPolylineCoordinates(
  coordinates: GeoJSONPointCoordinates[],
): GeoJSONPointCoordinates[] {
  if (!coordinates || coordinates.length === 0) {
    return [];
  }
  if (coordinates.length === 1) {
    return [coordinates[0]!];
  }

  const first = coordinates[0]!;
  const last = coordinates[coordinates.length - 1]!;
  const cleaned: GeoJSONPointCoordinates[] = [first];

  for (let i = 1; i < coordinates.length - 1; i++) {
    const pt = coordinates[i]!;
    const prev = cleaned[cleaned.length - 1]!;
    if (haversineDistanceMeters(prev, pt) >= MIN_SIGNIFICANT_SEGMENT_METERS) {
      cleaned.push(pt);
    }
  }

  while (
    cleaned.length > 1 &&
    haversineDistanceMeters(cleaned[cleaned.length - 1]!, last) < MIN_SIGNIFICANT_SEGMENT_METERS
  ) {
    cleaned.pop();
  }

  if (cleaned.length === 1 && haversineDistanceMeters(cleaned[0]!, last) === 0) {
    return cleaned;
  }

  cleaned.push(last);
  return cleaned;
}

export class ManeuverGenerator {
  /**
   * Generates deterministic turn-by-turn maneuvers from an ordered list of route coordinates.
   * Strictly avoids inventing street names, using neutral directional instructions.
   * Deduplicates zero-length/sub-meter stubs and merges collinear straight continuations.
   * If walkingSpeedMetersPerSecond is omitted or non-positive, durationSeconds will be omitted.
   */
  public static generateManeuvers(
    coordinates: GeoJSONPointCoordinates[],
    walkingSpeedMetersPerSecond?: number,
  ): RouteManeuverStep[] {
    const cleaned = cleanPolylineCoordinates(coordinates);
    if (cleaned.length === 0) {
      return [];
    }

    const firstCoord = cleaned[0]!;
    const hasSpeed =
      typeof walkingSpeedMetersPerSecond === 'number' && walkingSpeedMetersPerSecond > 0;

    if (cleaned.length === 1) {
      return [
        {
          stepIndex: 1,
          maneuverType: ManeuverType.ARRIVE,
          instruction: 'Arrive at destination',
          distanceMeters: 0,
          durationSeconds: hasSpeed ? 0 : undefined,
          startCoordinates: firstCoord,
          endCoordinates: firstCoord,
        },
      ];
    }

    const secondCoord = cleaned[1]!;
    const maneuvers: RouteManeuverStep[] = [];
    const roundDist = (d: number) => Math.round(d * 100) / 100;

    // Segment 1: START
    const initialDist = haversineDistanceMeters(firstCoord, secondCoord);
    const initialDuration = hasSpeed
      ? Math.round(initialDist / walkingSpeedMetersPerSecond!)
      : undefined;

    maneuvers.push({
      stepIndex: 1,
      maneuverType: ManeuverType.START,
      instruction: 'Start walking on the pedestrian path',
      distanceMeters: roundDist(initialDist),
      durationSeconds: initialDuration,
      startCoordinates: firstCoord,
      endCoordinates: secondCoord,
    });

    let runAnchorBearing = calculateBearing(firstCoord, secondCoord);
    let prevBearing = runAnchorBearing;

    for (let i = 1; i < cleaned.length - 1; i++) {
      const c1 = cleaned[i]!;
      const c2 = cleaned[i + 1]!;
      const nextBearing = calculateBearing(c1, c2);
      const localDelta = calculateAngleDelta(prevBearing, nextBearing);
      const accumulatedDelta = calculateAngleDelta(runAnchorBearing, nextBearing);
      const segDist = haversineDistanceMeters(c1, c2);

      // Merge collinear/gentle bends into the current step so guidance points to real turns
      if (Math.abs(localDelta) <= 30 && Math.abs(accumulatedDelta) <= 45) {
        const currentStep = maneuvers[maneuvers.length - 1]!;
        const mergedDist = roundDist(currentStep.distanceMeters + segDist);
        currentStep.distanceMeters = mergedDist;
        currentStep.endCoordinates = c2;
        if (hasSpeed) {
          currentStep.durationSeconds = Math.round(mergedDist / walkingSpeedMetersPerSecond!);
        }
        prevBearing = nextBearing;
        continue;
      }

      const effectiveDelta = Math.abs(localDelta) > 30 ? localDelta : accumulatedDelta;
      let maneuverType: ManeuverType;
      let instruction: string;

      if (effectiveDelta > 30 && effectiveDelta <= 150) {
        maneuverType = ManeuverType.TURN_RIGHT;
        instruction = 'Turn right';
      } else if (effectiveDelta < -30 && effectiveDelta >= -150) {
        maneuverType = ManeuverType.TURN_LEFT;
        instruction = 'Turn left';
      } else {
        maneuverType = ManeuverType.UTURN;
        instruction = 'Make a U-turn';
      }

      const segDuration = hasSpeed ? Math.round(segDist / walkingSpeedMetersPerSecond!) : undefined;

      maneuvers.push({
        stepIndex: maneuvers.length + 1,
        maneuverType,
        instruction,
        distanceMeters: roundDist(segDist),
        durationSeconds: segDuration,
        startCoordinates: c1,
        endCoordinates: c2,
      });

      runAnchorBearing = nextBearing;
      prevBearing = nextBearing;
    }

    // Final arrival step
    const finalCoord = cleaned[cleaned.length - 1]!;
    maneuvers.push({
      stepIndex: maneuvers.length + 1,
      maneuverType: ManeuverType.ARRIVE,
      instruction: 'Arrive at destination',
      distanceMeters: 0,
      durationSeconds: hasSpeed ? 0 : undefined,
      startCoordinates: finalCoord,
      endCoordinates: finalCoord,
    });

    return maneuvers;
  }
}
