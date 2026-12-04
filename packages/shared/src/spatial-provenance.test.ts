import { describe, it, expect } from 'vitest';
import {
  validateSpatialProvenance,
  validateBuildingRecord,
  validateEntranceRecord,
} from './spatial-provenance.js';
import { LocationVerificationStatus } from './enums.js';
import { SpatialProvenance, BuildingLocation, ExteriorEntrance } from './spatial-types.js';

describe('Phase 3.5 Spatial Provenance & Data Gate Tests', () => {
  it('1. should validate correct source metadata', () => {
    const valid: SpatialProvenance = {
      source: 'SRC_CHARUSAT_CAMPUS_MAP',
      sourceReference: 'CHARUSAT_CAMPUS_MAP_2026_ENTRY_CSPIT',
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
    };
    const res = validateSpatialProvenance(valid);
    expect(res.isValid).toBe(true);
    expect(res.errors).toHaveLength(0);
  });

  it('2. should reject missing provenance source', () => {
    const invalid: Partial<SpatialProvenance> = {
      sourceReference: 'REF_01',
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
    };
    const res = validateSpatialProvenance(invalid as SpatialProvenance);
    expect(res.isValid).toBe(false);
    expect(res.errors[0]).toContain('missing mandatory "source"');
  });

  it('3. should reject missing provenance sourceReference', () => {
    const invalid: Partial<SpatialProvenance> = {
      source: 'SRC_CHARUSAT_CAMPUS_MAP',
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
    };
    const res = validateSpatialProvenance(invalid as SpatialProvenance);
    expect(res.isValid).toBe(false);
    expect(res.errors[0]).toContain('missing mandatory "sourceReference"');
  });

  it('4. should reject VERIFIED status when source is SYNTHETIC_TEST_FIXTURE', () => {
    const syntheticVerified: SpatialProvenance = {
      source: 'SYNTHETIC_TEST_FIXTURE',
      sourceReference: 'UNIT_TEST_REF',
      verificationStatus: LocationVerificationStatus.VERIFIED,
    };
    const res = validateSpatialProvenance(syntheticVerified, { isProductionSeed: false });
    expect(res.isValid).toBe(false);
    expect(res.errors[0]).toContain(
      'cannot be marked VERIFIED when source is SYNTHETIC_TEST_FIXTURE',
    );
  });

  it('5. should enforce synthetic fixture isolation from production seeds', () => {
    const syntheticSeed: SpatialProvenance = {
      source: 'SYNTHETIC_TEST_FIXTURE',
      sourceReference: 'UNIT_TEST_REF',
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
    };
    const res = validateSpatialProvenance(syntheticSeed, { isProductionSeed: true });
    expect(res.isValid).toBe(false);
    expect(res.errors[0]).toContain('Synthetic test fixture detected in production seed dataset');
  });

  it('6. should validate a valid building record', () => {
    const bldg: Partial<BuildingLocation> = {
      id: 'bldg_cspit',
      code: 'CSPIT',
      name: 'Chandubhai S. Patel Institute of Technology',
      source: 'SRC_CHARUSAT_CAMPUS_MAP',
      sourceReference: 'MAP_REF_01',
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
    };
    const res = validateBuildingRecord(bldg);
    expect(res.isValid).toBe(true);
  });

  it('7. should validate a valid entrance provenance record', () => {
    const ent: Partial<ExteriorEntrance> = {
      id: 'ent_cspit_main',
      buildingId: 'bldg_cspit',
      name: 'CSPIT Main Entrance',
      source: 'SRC_CHARUSAT_ACCESS_AUDIT_CSPIT',
      sourceReference: 'AUDIT_REF_01',
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
    };
    const res = validateEntranceRecord(ent);
    expect(res.isValid).toBe(true);
  });

  it('8. should handle geographic gaps (absent/null footprint geometry) gracefully', () => {
    const gapBuilding: BuildingLocation = {
      id: 'bldg_depstar',
      code: 'DEPSTAR',
      name: 'Devang Patel Institute of Advance Technology and Research',
      coordinates: [72.8198, 22.5998],
      footprintGeometry: undefined, // Geometry absent due to gap
      exteriorEntranceIds: ['ent_depstar_main'],
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
      source: 'SRC_CHARUSAT_CAMPUS_MAP',
      sourceReference: 'DEPSTAR_MAP_ENTRY',
      isActive: true,
    };

    expect(gapBuilding.footprintGeometry).toBeUndefined();
    expect(gapBuilding.verificationStatus).toBe(LocationVerificationStatus.UNVERIFIED);
    const res = validateBuildingRecord(gapBuilding);
    expect(res.isValid).toBe(true);
  });
});
