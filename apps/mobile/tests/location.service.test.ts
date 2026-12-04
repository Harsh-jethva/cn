import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as Location from 'expo-location';
import { LocationService } from '../src/services/location.service';
import { GPSAccuracyState } from '@campusnav/shared';

vi.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: vi.fn(),
  getCurrentPositionAsync: vi.fn(),
  Accuracy: { High: 5 },
}));

describe('LocationService — Real Android GPS Capture Tests', () => {
  let locationService: LocationService;

  beforeEach(() => {
    locationService = new LocationService();
    vi.clearAllMocks();
  });

  it('1. should return permission true when foreground permission is granted', async () => {
    vi.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce({
      status: 'granted' as any,
      expires: 'never',
      granted: true,
      canAskAgain: true,
    });

    const granted = await locationService.requestForegroundPermission();
    expect(granted).toBe(true);
  });

  it('2. should return permission false when foreground permission is denied', async () => {
    vi.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce({
      status: 'denied' as any,
      expires: 'never',
      granted: false,
      canAskAgain: true,
    });

    const granted = await locationService.requestForegroundPermission();
    expect(granted).toBe(false);
  });

  it('3. should handle denied location permission gracefully without fake coordinates', async () => {
    vi.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce({
      status: 'denied' as any,
      expires: 'never',
      granted: false,
      canAskAgain: true,
    });

    const result = await locationService.getCurrentTelemetry();
    expect(result.success).toBe(false);
    expect(result.telemetry).toBeUndefined();
    expect(result.error).toContain('Location permission denied');
  });

  it('4. should handle location hardware unavailability without creating fake coordinates', async () => {
    vi.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce({
      status: 'granted' as any,
      expires: 'never',
      granted: true,
      canAskAgain: true,
    });
    vi.mocked(Location.getCurrentPositionAsync).mockRejectedValueOnce(
      new Error('Location service disabled on device'),
    );

    const result = await locationService.getCurrentTelemetry();
    expect(result.success).toBe(false);
    expect(result.telemetry).toBeUndefined();
    expect(result.error).toContain('Location service disabled on device');
  });

  it('5. should classify accuracy <= 15m as GOOD', () => {
    expect(locationService.classifyAccuracyState(5.0)).toBe(GPSAccuracyState.GOOD);
    expect(locationService.classifyAccuracyState(15.0)).toBe(GPSAccuracyState.GOOD);
  });

  it('6. should classify 15m < accuracy <= 20m as DEGRADED', () => {
    expect(locationService.classifyAccuracyState(15.1)).toBe(GPSAccuracyState.DEGRADED);
    expect(locationService.classifyAccuracyState(20.0)).toBe(GPSAccuracyState.DEGRADED);
  });

  it('7. should classify accuracy > 20m as LOW_ACCURACY', () => {
    expect(locationService.classifyAccuracyState(20.1)).toBe(GPSAccuracyState.LOW_ACCURACY);
    expect(locationService.classifyAccuracyState(50.0)).toBe(GPSAccuracyState.LOW_ACCURACY);
  });

  it('8. should capture real device GPS telemetry when hardware returns valid position', async () => {
    vi.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce({
      status: 'granted' as any,
      expires: 'never',
      granted: true,
      canAskAgain: true,
    });
    vi.mocked(Location.getCurrentPositionAsync).mockResolvedValueOnce({
      coords: {
        latitude: 22.59951,
        longitude: 72.81942,
        accuracy: 8.5,
        altitude: 35.0,
        heading: 180.0,
        altitudeAccuracy: 1.0,
        speed: 0.0,
      },
      timestamp: 1774735200000,
    });

    const result = await locationService.getCurrentTelemetry();
    expect(result.success).toBe(true);
    expect(result.telemetry).toBeDefined();
    expect(result.telemetry?.coordinates).toEqual([72.81942, 22.59951]);
    expect(result.telemetry?.accuracyMeters).toBe(8.5);
    expect(result.telemetry?.accuracyState).toBe(GPSAccuracyState.GOOD);
  });
});
