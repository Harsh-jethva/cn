import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'node:path';

// Load environment variables from .env file if present
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default('0.0.0.0'),
  API_PREFIX: z.string().default('/api/v1'),
  JWT_SECRET: z.string().min(16).default('dev_jwt_secret_change_me_in_production_32bytes_min'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('dev_jwt_refresh_secret_change_me_in_production_32bytes_min'),
  JWT_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  REFRESH_TOKEN_EXPIRES_IN_DAYS: z.coerce.number().default(7),
  ALLOWED_EMAIL_DOMAINS: z.string().default('charusat.edu.in,charusat.ac.in'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000), // 15 minutes
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().default(10),
  RATE_LIMIT_LOGIN_MAX_REQUESTS: z.coerce.number().optional(),
  RATE_LIMIT_REGISTER_MAX_REQUESTS: z.coerce.number().optional(),
  RATE_LIMIT_REFRESH_MAX_REQUESTS: z.coerce.number().optional(),
  APP_BASE_URL: z.string().default('http://localhost:4000'),
  DEEP_LINK_SCHEME: z.string().default('campusnav'),
  MONGO_URI: z.string().default('mongodb://localhost:27017/campusnav_dev'),
  ALLOWED_ORIGINS: z
    .string()
    .default(
      'http://localhost:3000,http://localhost:5173,http://localhost:19006,exp://localhost:8081',
    ),
  GIS_SURVEY_MAX_GPS_ACCURACY_M: z.coerce.number().positive().default(15.0),
  GIS_SURVEY_TARGET_GPS_ACCURACY_M: z.coerce.number().positive().default(5.0),
  NAVIGATION_MAX_LIVE_GPS_ACCURACY_M: z.coerce.number().positive().default(30.0),
  NAVIGATION_MAX_ORIGIN_SNAP_DISTANCE_M: z.coerce.number().positive().default(150.0),
  NAVIGATION_WALKING_SPEED_MPS: z.coerce.number().positive().optional(),
  ROUTING_WALKING_SPEED_MPS: z.coerce.number().positive().optional().default(1.34),
  ROUTING_MAX_SNAP_DISTANCE_METERS: z.coerce.number().positive().optional().default(150.0),
  ROUTING_GRAPH_NODES_PATH: z
    .string()
    .default('tools/charusat-gis/processed/graph/planarized/planarized-nodes.geojson'),
  ROUTING_GRAPH_EDGES_PATH: z
    .string()
    .default('tools/charusat-gis/processed/graph/planarized/planarized-edges.geojson'),
  ROUTING_ENTRANCE_REGISTRY_PATH: z
    .string()
    .default('tools/charusat-gis/output/zero-survey-audit/facility-capability-registry.json'),
  ROUTING_ENABLE_DEBUG_PROFILE: z.coerce.boolean().default(false),
  SEED_DEV_FIXTURES: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
});

export type EnvConfig = z.infer<typeof envSchema>;

let parsedEnv: EnvConfig | null = null;

export function getEnvConfig(): EnvConfig {
  if (!parsedEnv) {
    const result = envSchema.safeParse(process.env);
    if (!result.success) {
      console.error('Invalid environment configuration:', result.error.format());
      throw new Error('Environment configuration validation failed');
    }
    const env = result.data;

    // Validate navigation & routing configuration
    if (env.NAVIGATION_MAX_LIVE_GPS_ACCURACY_M <= 0) {
      throw new Error(
        'Configuration rejected: NAVIGATION_MAX_LIVE_GPS_ACCURACY_M must be positive.',
      );
    }
    if (env.NAVIGATION_MAX_ORIGIN_SNAP_DISTANCE_M <= 0) {
      throw new Error(
        'Configuration rejected: NAVIGATION_MAX_ORIGIN_SNAP_DISTANCE_M must be positive.',
      );
    }
    if (env.GIS_SURVEY_MAX_GPS_ACCURACY_M <= 0) {
      throw new Error('Configuration rejected: GIS_SURVEY_MAX_GPS_ACCURACY_M must be positive.');
    }
    if (env.GIS_SURVEY_TARGET_GPS_ACCURACY_M <= 0) {
      throw new Error('Configuration rejected: GIS_SURVEY_TARGET_GPS_ACCURACY_M must be positive.');
    }

    // Production safety rule: Unverified CAD routing MUST be disabled
    if (env.NODE_ENV === 'production' && env.ROUTING_ENABLE_DEBUG_PROFILE) {
      throw new Error(
        'Production configuration rejected: ROUTING_ENABLE_DEBUG_PROFILE cannot be true in production. Unverified CAD routing is strictly prohibited in production.',
      );
    }

    parsedEnv = env;
  }
  return parsedEnv;
}
