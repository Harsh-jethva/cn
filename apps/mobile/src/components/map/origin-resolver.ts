import { BuildingLocation, OriginSource } from '@campusnav/shared';
import { LocationTelemetryResult } from '../../services/location.service';

export interface ResolvedRouteOrigin {
  originType?: 'GPS' | 'GATE' | 'MANUAL_VERIFIED_LOCATION' | 'GRAPH_NODE';
  originGateId?: string;
  originCoordinates?: [number, number];
  originSource?: OriginSource;
  originEntityId?: string;
  originAccuracyMeters?: number;
  label: string;
}

/**
 * Resolves a real, non-fabricated route origin.
 * Returns null if no gate, building, or valid GPS fix is available.
 */
export function resolveOriginParams(input: {
  selectedOriginGate: string | null;
  selectedOriginBuilding: BuildingLocation | null;
  gpsTelemetry: LocationTelemetryResult | null;
}): ResolvedRouteOrigin | null {
  if (input.selectedOriginGate) {
    return {
      originType: 'GATE',
      originGateId: input.selectedOriginGate,
      label: `Gate: ${input.selectedOriginGate}`,
    };
  }

  if (
    input.selectedOriginBuilding?.coordinates &&
    input.selectedOriginBuilding.coordinates.length >= 2
  ) {
    return {
      originCoordinates: input.selectedOriginBuilding.coordinates,
      originSource: OriginSource.MANUAL_VENUE,
      originEntityId: input.selectedOriginBuilding.id,
      label: `${input.selectedOriginBuilding.code} — ${input.selectedOriginBuilding.name}`,
    };
  }

  if (input.gpsTelemetry?.success && input.gpsTelemetry.telemetry) {
    return {
      originType: 'GPS',
      originCoordinates: input.gpsTelemetry.telemetry.coordinates,
      originSource: OriginSource.LIVE_GPS,
      originAccuracyMeters: input.gpsTelemetry.telemetry.accuracyMeters,
      label: 'Live GPS Location',
    };
  }

  return null;
}
