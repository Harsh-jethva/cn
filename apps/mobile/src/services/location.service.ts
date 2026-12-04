import * as Location from 'expo-location';
import { FieldGPSTelemetry, GPSAccuracyState } from '@campusnav/shared';
import { NAVIGATION_THRESHOLDS } from '../config/navigation-thresholds';

export interface LocationTelemetryResult {
  success: boolean;
  telemetry?: FieldGPSTelemetry;
  error?: string;
}

export class LocationService {
  /**
   * Requests foreground location permission from Android OS.
   */
  public async requestForegroundPermission(): Promise<boolean> {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      return status === 'granted';
    } catch {
      return false;
    }
  }

  /**
   * Classifies accuracyMeters into GPSAccuracyState.
   * - accuracy <= 15m => GOOD
   * - 15m < accuracy <= 20m => DEGRADED
   * - accuracy > 20m => LOW_ACCURACY
   */
  public classifyAccuracyState(accuracyMeters: number): GPSAccuracyState {
    if (accuracyMeters <= 15) {
      return GPSAccuracyState.GOOD;
    }
    if (accuracyMeters <= 20) {
      return GPSAccuracyState.DEGRADED;
    }
    return GPSAccuracyState.LOW_ACCURACY;
  }

  /**
   * Captures current device GPS position from location hardware.
   * Does NOT fabricate fallback coordinates if location fails or permission is denied.
   */
  public async getCurrentTelemetry(): Promise<LocationTelemetryResult> {
    const hasPermission = await this.requestForegroundPermission();
    if (!hasPermission) {
      return {
        success: false,
        error: 'Location permission denied. Please grant location access in device settings.',
      };
    }

    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const { longitude, latitude, accuracy, altitude, heading } = location.coords;
      const accuracyMeters = accuracy ?? 999;
      const accuracyState = this.classifyAccuracyState(accuracyMeters);

      const telemetry: FieldGPSTelemetry = {
        coordinates: [longitude, latitude],
        accuracyMeters,
        accuracyState,
        altitudeMeters: altitude ?? undefined,
        headingDegrees: heading ?? undefined,
        capturedAt: new Date(location.timestamp || Date.now()).toISOString(),
      };

      return {
        success: true,
        telemetry,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Location capture failed';
      return {
        success: false,
        error: `GPS Location capture error: ${message}`,
      };
    }
  }

  /**
   * Starts a foreground-only GPS position watch.
   * Coordinates stay strictly in RAM; never logged or persisted to disk.
   */
  public async watchForegroundPosition(
    onTelemetry: (telemetry: FieldGPSTelemetry) => void,
    onError: (message: string) => void,
  ): Promise<{ remove: () => void }> {
    const hasPermission = await this.requestForegroundPermission();
    if (!hasPermission) {
      onError('Location permission denied. Foreground tracking cannot start.');
      return { remove: () => {} };
    }

    try {
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: NAVIGATION_THRESHOLDS.GPS_WATCH_TIME_INTERVAL_MS,
          distanceInterval: NAVIGATION_THRESHOLDS.GPS_WATCH_DISTANCE_INTERVAL_M,
        },
        (location) => {
          const { longitude, latitude, accuracy, altitude, heading } = location.coords;
          const accuracyMeters = accuracy ?? 999;
          onTelemetry({
            coordinates: [longitude, latitude],
            accuracyMeters,
            accuracyState: this.classifyAccuracyState(accuracyMeters),
            altitudeMeters: altitude ?? undefined,
            headingDegrees: heading ?? undefined,
            capturedAt: new Date(location.timestamp || Date.now()).toISOString(),
          });
        },
      );

      return {
        remove: () => {
          subscription.remove();
        },
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Foreground GPS watch failed';
      onError(message);
      return { remove: () => {} };
    }
  }
}

export const locationService = new LocationService();
