import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  BuildingLocation,
  FacilityCapabilityStatus,
  LocationVerificationStatus,
} from '@campusnav/shared';

const { prefRows, mockDb, openDbMock } = vi.hoisted(() => {
  const prefRows = new Map<string, string>();

  const mockDb = {
    execAsync: vi.fn(async () => {}),
    runAsync: vi.fn(async (sql: string, params: unknown[] = []) => {
      if (sql.includes('INSERT INTO user_preferences')) {
        prefRows.set(String(params[0]), String(params[1]));
      } else if (sql.includes('DELETE FROM user_preferences')) {
        prefRows.clear();
      }
      return { changes: 1 };
    }),
    getFirstAsync: vi.fn(async (sql: string, params: unknown[] = []) => {
      if (sql.includes('FROM user_preferences')) {
        const val = prefRows.get(String(params[0]));
        return val !== undefined ? { prefValue: val } : null;
      }
      return null;
    }),
    getAllAsync: vi.fn(async () => []),
  };

  return {
    prefRows,
    mockDb,
    openDbMock: vi.fn(async () => mockDb),
  };
});

vi.mock('expo-sqlite', () => ({
  openDatabaseAsync: openDbMock,
}));

vi.mock('expo-secure-store', () => ({
  setItemAsync: vi.fn().mockResolvedValue(undefined),
  getItemAsync: vi.fn().mockResolvedValue(null),
  deleteItemAsync: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../src/services/api.client', () => ({
  apiFetch: vi.fn(),
  mobileEnv: { apiUrl: 'http://127.0.0.1:4000/api/v1' },
}));

import { isBuildingNavigable } from '../src/utils/navigation-eligibility';
import { PreferencesStoreService, preferencesStoreService } from '../src/services/preferences-store.service';
import { persistAccessibilityPreference } from '../src/state/auth.context';
import * as apiClient from '../src/services/api.client';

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
    ...overrides,
  };
}

describe('Phase 4 — Scoped Student Flow, Survey Auth Sync & Preferences Persistence', () => {
  beforeEach(() => {
    prefRows.clear();
    preferencesStoreService.resetConnectionForTesting();
    vi.clearAllMocks();
  });

  it('1. isBuildingNavigable allows REACHABLE_APPROACH & REACHABLE_OUTER_WAYPOINT with 0 verified doors, blocks BLOCKED/needsReview', () => {
    expect(
      isBuildingNavigable(
        makeBuilding({
          exteriorEntranceIds: [],
          capabilityStatus: FacilityCapabilityStatus.REACHABLE_APPROACH,
        }),
      ),
    ).toBe(true);

    expect(
      isBuildingNavigable(
        makeBuilding({
          id: 'CHARUSAT-LOC-IIIM',
          exteriorEntranceIds: [],
          capabilityStatus: FacilityCapabilityStatus.REACHABLE_OUTER_WAYPOINT,
        }),
      ),
    ).toBe(true);

    expect(
      isBuildingNavigable(
        makeBuilding({
          id: 'CHARUSAT-LOC-CANTEEN',
          capabilityStatus: FacilityCapabilityStatus.BLOCKED_NO_TRACEABLE_PATH,
        }),
      ),
    ).toBe(false);

    expect(
      isBuildingNavigable(
        makeBuilding({
          needsReview: true,
          capabilityStatus: FacilityCapabilityStatus.REACHABLE_APPROACH,
        }),
      ),
    ).toBe(false);
  });

  it('4. Accessibility preference persists in SQLite across restarts and syncs via PATCH /auth/me when signed in', async () => {
    // Guest / offline persistence in SQLite
    await persistAccessibilityPreference(true, null);
    expect(apiClient.apiFetch).not.toHaveBeenCalled();

    const freshInstance = new PreferencesStoreService();
    expect(await freshInstance.getAccessibilityPreference()).toBe(true);

    // Authenticated sync via PATCH /auth/me
    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce({
      success: true,
      data: {
        id: 'usr-1',
        email: 's@charusat.edu.in',
        fullName: 'Student',
        role: 'STUDENT',
        isEmailVerified: true,
        accessibilityPreference: false,
        createdAt: '2026-12-03T00:00:00.000Z',
      },
      timestamp: '2026-12-03T00:00:00.000Z',
    });

    const updated = await persistAccessibilityPreference(false, 'jwt-student-token');
    expect(updated?.accessibilityPreference).toBe(false);
    expect(apiClient.apiFetch).toHaveBeenCalledWith(
      '/auth/me',
      expect.objectContaining({
        method: 'PATCH',
        authToken: 'jwt-student-token',
        body: JSON.stringify({ accessibilityPreference: false }),
      }),
    );
    expect(await new PreferencesStoreService().getAccessibilityPreference()).toBe(false);
  });
});
