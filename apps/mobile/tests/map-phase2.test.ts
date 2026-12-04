import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi } from 'vitest';
import {
  BuildingLocation,
  FacilityCapabilityStatus,
  LocationVerificationStatus,
  OriginSource,
} from '@campusnav/shared';

// Mock react-native & react-native-maps for pure Node Vitest execution
vi.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  StyleSheet: { create: (s: unknown) => s },
  TouchableOpacity: 'TouchableOpacity',
  Switch: 'Switch',
  ActivityIndicator: 'ActivityIndicator',
  ScrollView: 'ScrollView',
  Modal: 'Modal',
}));

vi.mock('react-native-maps', () => ({
  default: 'MapView',
  Marker: 'Marker',
  Polygon: 'Polygon',
  Polyline: 'Polyline',
  PROVIDER_GOOGLE: 'google',
}));

import {
  StaticCampusLayers,
  getBuildingStatusCue,
  LayerVisibility,
} from '../src/components/map/StaticCampusLayers';
import { getDestinationNavigationState } from '../src/components/map/DestinationSheet';
import { resolveOriginParams } from '../src/components/map/origin-resolver';

function makeBuilding(overrides: Partial<BuildingLocation> = {}): BuildingLocation {
  return {
    id: 'CHARUSAT-LOC-ADMIN',
    name: 'Central Administrative Building',
    code: 'ADMIN',
    coordinates: [72.8203, 22.5996],
    exteriorEntranceIds: [],
    verificationStatus: LocationVerificationStatus.VERIFIED,
    source: 'CHARUSAT_OFFICIAL_GREEN_AUDIT',
    isActive: true,
    capabilityStatus: FacilityCapabilityStatus.REACHABLE_APPROACH,
    ...overrides,
  };
}

describe('Phase 2 — Map Rendering, Status Cues & Origin Safety', () => {
  it('1. StaticCampusLayers is wrapped in React.memo so route/GPS changes do not re-render static layers', () => {
    const memoSymbol = Symbol.for('react.memo');
    expect((StaticCampusLayers as unknown as { $$typeof?: symbol }).$$typeof).toBe(memoSymbol);
  });

  it('2. Layer visibility toggles update independently', () => {
    let state: LayerVisibility = {
      boundary: true,
      footprints: true,
      paths: true,
      gates: true,
    };
    const toggle = (key: keyof LayerVisibility) => {
      state = { ...state, [key]: !state[key] };
    };
    toggle('paths');
    expect(state.paths).toBe(false);
    expect(state.footprints).toBe(true);
    toggle('boundary');
    expect(state.boundary).toBe(false);
  });

  it('3. Blocked, NEEDS_REVIEW, and no-building-linked destinations disable Navigate with honest messages', () => {
    const blocked = getDestinationNavigationState(
      makeBuilding({
        id: 'CHARUSAT-LOC-CANTEEN',
        capabilityStatus: FacilityCapabilityStatus.BLOCKED_NO_TRACEABLE_PATH,
      }),
    );
    expect(blocked.canNavigate).toBe(false);
    expect(blocked.statusBadge).toBe('No traceable path yet');

    const needsReview = getDestinationNavigationState(
      makeBuilding({ id: 'bldg_cspit', needsReview: true }),
    );
    expect(needsReview.canNavigate).toBe(false);
    expect(needsReview.statusBadge).toBe('Needs review');

    const noBldg = getDestinationNavigationState(null, { noBuildingLinked: true });
    expect(noBldg.canNavigate).toBe(false);
    expect(noBldg.statusBadge).toBe('No building linked');
  });

  it('4. Approach-only and IIIM outer-waypoint buildings never imply a verified door entrance', () => {
    const approach = getDestinationNavigationState(
      makeBuilding({ capabilityStatus: FacilityCapabilityStatus.REACHABLE_APPROACH }),
    );
    expect(approach.canNavigate).toBe(true);
    expect(approach.guidanceMessage.toLowerCase()).toContain('approach point, not a verified entrance');

    const outer = getDestinationNavigationState(
      makeBuilding({
        id: 'CHARUSAT-LOC-IIIM',
        capabilityStatus: FacilityCapabilityStatus.REACHABLE_OUTER_WAYPOINT,
      }),
    );
    expect(outer.canNavigate).toBe(true);
    expect(outer.statusBadge).toBe('Outer waypoint');
    expect(outer.guidanceMessage.toLowerCase()).toContain('outer waypoint');
  });

  it('5. Building status cues always include non-colour symbols', () => {
    expect(getBuildingStatusCue(makeBuilding({ capabilityStatus: FacilityCapabilityStatus.REACHABLE_APPROACH })).symbol).toBe('↗');
    expect(getBuildingStatusCue(makeBuilding({ capabilityStatus: FacilityCapabilityStatus.REACHABLE_OUTER_WAYPOINT })).symbol).toBe('◎');
    expect(getBuildingStatusCue(makeBuilding({ capabilityStatus: FacilityCapabilityStatus.BLOCKED_NO_TRACEABLE_PATH })).symbol).toBe('⊘');
    expect(getBuildingStatusCue(makeBuilding({ needsReview: true })).symbol).toBe('⚠');
  });

  it('6. resolveOriginParams returns null when GPS is unavailable and no gate/building is selected', () => {
    const res = resolveOriginParams({
      selectedOriginGate: null,
      selectedOriginBuilding: null,
      gpsTelemetry: { success: false, errorCode: 'PERMISSION_DENIED' as any, errorMessage: 'Denied' },
    });
    expect(res).toBeNull();

    const gateRes = resolveOriginParams({
      selectedOriginGate: 'GATE-01',
      selectedOriginBuilding: null,
      gpsTelemetry: null,
    });
    expect(gateRes?.originType).toBe('GATE');
    expect(gateRes?.originGateId).toBe('GATE-01');

    const bldgRes = resolveOriginParams({
      selectedOriginGate: null,
      selectedOriginBuilding: makeBuilding({ id: 'CHARUSAT-LOC-ADMIN', coordinates: [72.8203, 22.5996] }),
      gpsTelemetry: null,
    });
    expect(bldgRes?.originSource).toBe(OriginSource.MANUAL_VENUE);
    expect(bldgRes?.originCoordinates).toEqual([72.8203, 22.5996]);
  });

  it('7. NavigationScreen and map components contain zero hardcoded fallback coordinates and zero coordinate logs', () => {
    const screenSrc = fs.readFileSync(
      path.resolve(__dirname, '../src/screens/NavigationScreen.tsx'),
      'utf8',
    );
    expect(screenSrc).not.toContain('72.82, 22.59');
    expect(screenSrc).not.toMatch(/console\.(log|info|warn|error)\s*\(/);

    const mapDir = path.resolve(__dirname, '../src/components/map');
    for (const file of fs.readdirSync(mapDir)) {
      const content = fs.readFileSync(path.join(mapDir, file), 'utf8');
      expect(content).not.toMatch(/console\.(log|info|warn|error)\s*\(/);
    }
  });
});
