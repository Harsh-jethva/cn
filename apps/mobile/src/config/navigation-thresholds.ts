/**
 * Centralized thresholds for foreground GPS tracking and live pedestrian guidance.
 * Tuned on campus; shared across the guidance state machine and UI.
 */
export interface NavigationThresholds {
  MAX_USABLE_GPS_ACCURACY_M: number;
  ARRIVAL_RADIUS_M: number;
  MANEUVER_ADVANCE_RADIUS_M: number;
  OFF_ROUTE_DISTANCE_M: number;
  OFF_ROUTE_CONFIRMATION_COUNT: number;
  REROUTE_COOLDOWN_MS: number;
  ROUTE_CACHE_TTL_MS: number;
  GPS_WATCH_TIME_INTERVAL_MS: number;
  GPS_WATCH_DISTANCE_INTERVAL_M: number;
  DEFAULT_WALKING_SPEED_MPS: number;
}

export const NAVIGATION_THRESHOLDS: NavigationThresholds = {
  MAX_USABLE_GPS_ACCURACY_M: 30,
  ARRIVAL_RADIUS_M: 15,
  MANEUVER_ADVANCE_RADIUS_M: 12,
  OFF_ROUTE_DISTANCE_M: 25,
  OFF_ROUTE_CONFIRMATION_COUNT: 3,
  REROUTE_COOLDOWN_MS: 15000,
  ROUTE_CACHE_TTL_MS: 2 * 60 * 60 * 1000,
  GPS_WATCH_TIME_INTERVAL_MS: 2000,
  GPS_WATCH_DISTANCE_INTERVAL_M: 3,
  DEFAULT_WALKING_SPEED_MPS: 1.34,
};
