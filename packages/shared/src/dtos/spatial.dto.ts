import { z } from 'zod';
import { LocationVerificationStatus, OriginSource } from '../enums.js';

export const geoJSONPointSchema = z
  .tuple([
    z.number().min(-180).max(180), // Longitude
    z.number().min(-90).max(90), // Latitude
  ])
  .describe('2D GeoJSON Point coordinate tuple [longitude, latitude]');

export const navigationOriginDtoSchema = z.object({
  coordinates: geoJSONPointSchema,
  source: z.nativeEnum(OriginSource),
  entityId: z.string().optional(),
  label: z.string().optional(),
});

export type NavigationOriginDto = z.infer<typeof navigationOriginDtoSchema>;

export const navigationDestinationDtoSchema = z.object({
  locationId: z.string().min(1, 'Target location ID is required'),
  entranceId: z.string().optional(), // Optional: if omitted, engine selects best reachable entrance based on route cost
  roomNumberText: z.string().optional(),
  floorText: z.string().optional(),
});

export type NavigationDestinationDto = z.infer<typeof navigationDestinationDtoSchema>;

export const calculateRouteRequestDtoSchema = z.object({
  origin: navigationOriginDtoSchema,
  destination: navigationDestinationDtoSchema,
  options: z
    .object({
      requireAccessible: z.boolean().optional().default(false),
      allowUnverified: z.boolean().optional().default(false),
    })
    .optional(),
});

export type CalculateRouteRequestDto = z.infer<typeof calculateRouteRequestDtoSchema>;

export const searchLocationsQuerySchema = z.object({
  query: z.string().optional(),
  verificationStatus: z.nativeEnum(LocationVerificationStatus).optional(),
  limit: z.coerce.number().min(1).max(100).optional().default(20),
});

export type SearchLocationsQueryDto = z.infer<typeof searchLocationsQuerySchema>;

/**
 * Phase 3E Production Route Origin Types
 */
export const RouteOriginTypeEnum = z.enum([
  'GPS',
  'MANUAL_VERIFIED_LOCATION',
  'GATE',
  'GRAPH_NODE',
]);
export type RouteOriginType = z.infer<typeof RouteOriginTypeEnum>;

/**
 * Phase 3E Production Route Destination Types
 */
export const RouteDestinationTypeEnum = z.enum([
  'FACILITY',
  'ENTRANCE',
  'GRAPH_NODE',
]);
export type RouteDestinationType = z.infer<typeof RouteDestinationTypeEnum>;

/**
 * Phase 3E Campus Navigation Origin Schema
 */
export const campusRouteOriginSchema = z.object({
  type: RouteOriginTypeEnum,
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  accuracyMeters: z.number().positive().optional(),
  nodeId: z.string().optional(),
  gateId: z.string().optional(),
  facilityId: z.string().optional(),
});
export type CampusRouteOriginDto = z.infer<typeof campusRouteOriginSchema>;

/**
 * Phase 3E Campus Navigation Destination Schema
 */
export const campusRouteDestinationSchema = z.object({
  type: RouteDestinationTypeEnum,
  facilityId: z.string().optional(),
  entranceId: z.string().optional(),
  nodeId: z.string().optional(),
});
export type CampusRouteDestinationDto = z.infer<typeof campusRouteDestinationSchema>;

/**
 * Phase 3E Production Campus Navigation Request Schema
 */
export const campusRouteRequestSchema = z.object({
  origin: campusRouteOriginSchema,
  destination: campusRouteDestinationSchema,
  accessibilityMode: z.boolean().optional().default(false),
  routingMode: z.enum(['VERIFIED_ONLY', 'DEFAULT', 'ACCESSIBLE']).optional().default('VERIFIED_ONLY'),
});
export type CampusRouteRequestDto = z.infer<typeof campusRouteRequestSchema>;

