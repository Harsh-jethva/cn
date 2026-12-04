import { LocationVerificationStatus } from './enums.js';
import { SpatialProvenance, BuildingLocation, ExteriorEntrance } from './spatial-types.js';

export interface SpatialProvenanceValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Validates SpatialProvenance metadata against strict Phase 3.5 production data trust rules.
 */
export function validateSpatialProvenance(
  entity: SpatialProvenance,
  options?: { isProductionSeed?: boolean },
): SpatialProvenanceValidationResult {
  const errors: string[] = [];
  const isProductionSeed = options?.isProductionSeed ?? true;

  if (!entity.source || typeof entity.source !== 'string' || entity.source.trim().length === 0) {
    errors.push('Spatial entity missing mandatory "source" metadata attribute.');
  }

  if (
    !entity.sourceReference ||
    typeof entity.sourceReference !== 'string' ||
    entity.sourceReference.trim().length === 0
  ) {
    errors.push('Spatial entity missing mandatory "sourceReference" metadata attribute.');
  }

  if (entity.verificationStatus === LocationVerificationStatus.VERIFIED) {
    if (entity.source === 'SYNTHETIC_TEST_FIXTURE') {
      errors.push(
        'Spatial entity cannot be marked VERIFIED when source is SYNTHETIC_TEST_FIXTURE.',
      );
    }
  }

  if (isProductionSeed && entity.source === 'SYNTHETIC_TEST_FIXTURE') {
    errors.push('Synthetic test fixture detected in production seed dataset.');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Checks whether building entity is valid and ready for dataset parsing.
 */
export function validateBuildingRecord(
  building: Partial<BuildingLocation>,
): SpatialProvenanceValidationResult {
  const errors: string[] = [];

  if (!building.id || typeof building.id !== 'string') {
    errors.push('Building record missing string id.');
  }
  if (!building.code || typeof building.code !== 'string') {
    errors.push('Building record missing building code.');
  }
  if (!building.name || typeof building.name !== 'string') {
    errors.push('Building record missing official name.');
  }

  const provResult = validateSpatialProvenance(building as SpatialProvenance, {
    isProductionSeed: false,
  });
  if (!provResult.isValid) {
    errors.push(...provResult.errors);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Checks whether exterior entrance entity is valid.
 */
export function validateEntranceRecord(
  entrance: Partial<ExteriorEntrance>,
): SpatialProvenanceValidationResult {
  const errors: string[] = [];

  if (!entrance.id || typeof entrance.id !== 'string') {
    errors.push('Entrance record missing string id.');
  }
  if (!entrance.buildingId || typeof entrance.buildingId !== 'string') {
    errors.push('Entrance record missing buildingId.');
  }

  const provResult = validateSpatialProvenance(entrance as SpatialProvenance, {
    isProductionSeed: false,
  });
  if (!provResult.isValid) {
    errors.push(...provResult.errors);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}
