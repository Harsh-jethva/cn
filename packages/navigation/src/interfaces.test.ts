import { describe, it, expect } from 'vitest';
import { NavigationOrigin, NavigationDestination, Route } from './interfaces.js';
import { OriginSource, LocationVerificationStatus } from '@campusnav/shared';

describe('Navigation Package Skeleton Interfaces', () => {
  it('should compile and construct valid NavigationOrigin and NavigationDestination objects', () => {
    const origin: NavigationOrigin = {
      coordinates: [72.8205, 22.5995], // CHARUSAT Campus sample lng, lat
      source: OriginSource.LIVE_GPS,
      label: 'Student Live GPS Location',
    };

    const destination: NavigationDestination = {
      locationId: 'loc_cspit_eng',
      entranceId: 'ent_cspit_west_ramp',
      entranceCoordinates: [72.8212, 22.6001],
      locationName: 'CSPIT Engineering Building',
      entranceName: 'West Wheelchair Accessible Ramp Entrance',
      roomNumberText: 'Lab 102',
      floorText: 'First Floor',
      verificationStatus: LocationVerificationStatus.VERIFIED,
    };

    expect(origin.source).toBe(OriginSource.LIVE_GPS);
    expect(destination.verificationStatus).toBe(LocationVerificationStatus.VERIFIED);
    expect(destination.roomNumberText).toBe('Lab 102');
  });

  it('should allow building a mock Route matching the Route interface contract', () => {
    const mockRoute: Partial<Route> = {
      id: 'route_12345',
      totalDistanceMeters: 250,
      estimatedDurationSeconds: 180,
      isAccessible: true,
    };

    expect(mockRoute.totalDistanceMeters).toBe(250);
    expect(mockRoute.isAccessible).toBe(true);
  });
});
