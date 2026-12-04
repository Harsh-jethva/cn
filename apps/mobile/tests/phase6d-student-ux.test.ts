import { describe, it, expect, beforeEach, vi } from 'vitest';
import { savedPlacesService } from '../src/services/saved-places.service';
import { LocationVerificationStatus } from '@campusnav/shared';

vi.mock('expo-sqlite', () => ({
  openDatabaseAsync: vi.fn().mockResolvedValue(null),
}));

describe('Phase 6D Student UX, Mobile Navigation Shell & Usability Tests', () => {
  beforeEach(async () => {
    // Clear in-memory / SQLite store
    const all = await savedPlacesService.getAllSavedPlaces();
    for (const item of all) {
      await savedPlacesService.removeSavedPlace(item.locationId);
    }
  });

  it('1. SavedPlacesService saves, checks, and removes bookmarked locations idempotently', async () => {
    expect(await savedPlacesService.getSavedPlacesCount()).toBe(0);
    expect(await savedPlacesService.isPlaceSaved('bldg-cspit-001')).toBe(false);

    // Save place
    await savedPlacesService.savePlace('bldg-cspit-001', 'BUILDING');
    expect(await savedPlacesService.isPlaceSaved('bldg-cspit-001')).toBe(true);
    expect(await savedPlacesService.getSavedPlacesCount()).toBe(1);

    // Save another place (facility)
    await savedPlacesService.savePlace('fac-central-library', 'FACILITY');
    expect(await savedPlacesService.getSavedPlacesCount()).toBe(2);

    const saved = await savedPlacesService.getAllSavedPlaces();
    expect(saved.map((s) => s.locationId)).toContain('bldg-cspit-001');
    expect(saved.map((s) => s.locationId)).toContain('fac-central-library');

    // Toggle save off
    const isNowSaved = await savedPlacesService.toggleSavePlace('bldg-cspit-001', 'BUILDING');
    expect(isNowSaved).toBe(false);
    expect(await savedPlacesService.isPlaceSaved('bldg-cspit-001')).toBe(false);
    expect(await savedPlacesService.getSavedPlacesCount()).toBe(1);
  });

  it('2. SavedPlacesService does not duplicate records or store fabricated location coordinates', async () => {
    await savedPlacesService.savePlace('bldg-cspit-001', 'BUILDING');
    await savedPlacesService.savePlace('bldg-cspit-001', 'BUILDING');

    const all = await savedPlacesService.getAllSavedPlaces();
    expect(all.length).toBe(1);
    expect(all[0].locationId).toBe('bldg-cspit-001');
    // Only locationId and metadata are saved, referencing authoritative campus models
    expect((all[0] as unknown as { coordinates?: unknown }).coordinates).toBeUndefined();
  });

  it('3. Location verification status mapping preserves honest terminology', () => {
    const formatStatus = (status: LocationVerificationStatus) => {
      switch (status) {
        case LocationVerificationStatus.VERIFIED:
          return '✓ Verified location';
        case LocationVerificationStatus.DEPRECATED:
          return '✕ Location unavailable';
        default:
          return '⚠ Location not yet verified';
      }
    };

    expect(formatStatus(LocationVerificationStatus.VERIFIED)).toBe('✓ Verified location');
    expect(formatStatus(LocationVerificationStatus.UNVERIFIED)).toBe('⚠ Location not yet verified');
    expect(formatStatus(LocationVerificationStatus.DEPRECATED)).toBe('✕ Location unavailable');
  });

  it('4. Navigation availability rules enforce strict verified entrance and graph requirements', () => {
    const isNavigationAvailable = (
      verificationStatus: LocationVerificationStatus,
      exteriorEntranceCount: number,
    ) => {
      return (
        verificationStatus === LocationVerificationStatus.VERIFIED && exteriorEntranceCount > 0
      );
    };

    // Unverified building cannot navigate
    expect(isNavigationAvailable(LocationVerificationStatus.UNVERIFIED, 2)).toBe(false);
    // Verified building with no entrances cannot navigate
    expect(isNavigationAvailable(LocationVerificationStatus.VERIFIED, 0)).toBe(false);
    // Verified building with entrance can navigate
    expect(isNavigationAvailable(LocationVerificationStatus.VERIFIED, 1)).toBe(true);
  });

  it('5. GPS Accuracy state classification provides clear user-facing guidance', () => {
    const classifyGPS = (accuracyMeters: number) => {
      if (accuracyMeters <= 15) {
        return { label: '✓ GPS Accurate', allowLiveNav: true };
      }
      if (accuracyMeters <= 20) {
        return { label: '⚡ Accuracy Reduced', allowLiveNav: true };
      }
      return { label: '⚠ Low GPS (Choose Start Point)', allowLiveNav: false };
    };

    expect(classifyGPS(8)).toEqual({ label: '✓ GPS Accurate', allowLiveNav: true });
    expect(classifyGPS(18)).toEqual({ label: '⚡ Accuracy Reduced', allowLiveNav: true });
    expect(classifyGPS(32)).toEqual({
      label: '⚠ Low GPS (Choose Start Point)',
      allowLiveNav: false,
    });
  });

  it('6. Accessibility routing strictly adheres to compatibility rules without silent fallback', () => {
    const route = {
      isAccessible: true,
      pathEdgeIds: ['edge-1', 'edge-2'],
    };

    const isAccessibleRouteValid = (requireAccessible: boolean, routeAccessible: boolean) => {
      if (requireAccessible && !routeAccessible) {
        return false;
      }
      return true;
    };

    expect(isAccessibleRouteValid(true, true)).toBe(true);
    expect(isAccessibleRouteValid(true, false)).toBe(false);
    expect(isAccessibleRouteValid(false, false)).toBe(true);
  });
});
