/**
 * CampusNav Mobile Client Environment Configuration
 *
 * Configurable via Expo environment variable: EXPO_PUBLIC_API_URL
 * (Expo environment variables are embedded into JavaScript bundles at build time)
 *
 * Target Environment URL Behaviors:
 *
 * 1. Physical Android Device Development (DEFAULT when EXPO_PUBLIC_API_URL is unset):
 *    - Uses: http://127.0.0.1:4000/api/v1
 *    - Requires ADB port forwarding on host PC:
 *        adb reverse tcp:4000 tcp:4000
 *
 * 2. Android Emulator Development (QEMU Virtual Network):
 *    - Uses: http://10.0.2.2:4000/api/v1
 *    - Configured by setting EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/api/v1
 *
 * 3. Production Deployment:
 *    - Configured by setting EXPO_PUBLIC_API_URL=https://<your-domain>/api/v1
 */

export const DEFAULT_PHYSICAL_DEV_API_URL = 'http://127.0.0.1:4000/api/v1';
export const DEFAULT_EMULATOR_DEV_API_URL = 'http://10.0.2.2:4000/api/v1';

const getApiUrl = (): string => {
  const configuredUrl = process.env['EXPO_PUBLIC_API_URL'];
  if (configuredUrl && configuredUrl.trim().length > 0) {
    return configuredUrl.trim().replace(/\/+$/, '');
  }
  // Default fallback for physical Android device development via `adb reverse tcp:4000 tcp:4000`
  return DEFAULT_PHYSICAL_DEV_API_URL.replace(/\/+$/, '');
};

export const mobileEnv = {
  apiUrl: getApiUrl(),
  googleMapsApiKey: process.env['EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY'] || '',
  targetCampus: 'CHARUSAT Campus, Changa',
  isDev: process.env.NODE_ENV !== 'production',
};
