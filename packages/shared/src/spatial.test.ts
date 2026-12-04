import { describe, it, expect } from 'vitest';
import {
  calculateRouteRequestDtoSchema,
  navigationOriginDtoSchema,
  navigationDestinationDtoSchema,
} from './dtos/spatial.dto.js';
import { OriginSource } from './enums.js';

describe('Shared Spatial DTO Schemas', () => {
  it('should validate valid calculate route request payload', () => {
    const validPayload = {
      origin: {
        coordinates: [72.82, 22.59],
        source: OriginSource.MANUAL_VENUE,
        entityId: 'node_1',
      },
      destination: {
        locationId: 'bldg_cspit',
        roomNumberText: '201',
      },
      options: {
        requireAccessible: true,
      },
    };

    const parsed = calculateRouteRequestDtoSchema.parse(validPayload);
    expect(parsed.origin.coordinates).toEqual([72.82, 22.59]);
    expect(parsed.destination.locationId).toBe('bldg_cspit');
    expect(parsed.options?.requireAccessible).toBe(true);
  });

  it('should reject invalid coordinates out of lat/long bounds', () => {
    const invalidOrigin = {
      coordinates: [195, 22.59], // Invalid longitude > 180
      source: OriginSource.LIVE_GPS,
    };

    expect(() => navigationOriginDtoSchema.parse(invalidOrigin)).toThrow();
  });

  it('should reject route request missing destination locationId', () => {
    const invalidDestination = {
      roomNumberText: '101',
    };

    expect(() => navigationDestinationDtoSchema.parse(invalidDestination)).toThrow();
  });
});
