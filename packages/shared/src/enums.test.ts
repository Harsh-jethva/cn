import { describe, it, expect } from 'vitest';
import {
  UserRole,
  LocationVerificationStatus,
  EventStatus,
  EventVisibility,
  NavigationState,
  GPSAccuracyState,
  OriginSource,
} from './enums.js';

describe('Shared Enums Compilation & Value Assertions', () => {
  it('should define UserRole correctly', () => {
    expect(UserRole.STUDENT).toBe('STUDENT');
    expect(UserRole.CAMPUS_MANAGER).toBe('CAMPUS_MANAGER');
    expect(UserRole.ADMIN).toBe('ADMIN');
  });

  it('should define LocationVerificationStatus correctly', () => {
    expect(LocationVerificationStatus.VERIFIED).toBe('VERIFIED');
    expect(LocationVerificationStatus.PENDING).toBe('PENDING');
    expect(LocationVerificationStatus.UNVERIFIED).toBe('UNVERIFIED');
    expect(LocationVerificationStatus.DEPRECATED).toBe('DEPRECATED');
  });

  it('should define EventStatus and EventVisibility correctly', () => {
    expect(EventStatus.DRAFT).toBe('DRAFT');
    expect(EventStatus.PUBLISHED).toBe('PUBLISHED');
    expect(EventStatus.CANCELLED).toBe('CANCELLED');
    expect(EventStatus.COMPLETED).toBe('COMPLETED');
    expect(EventVisibility.PUBLIC).toBe('PUBLIC');
    expect(EventVisibility.STUDENTS_ONLY).toBe('STUDENTS_ONLY');
  });

  it('should define NavigationState correctly', () => {
    expect(NavigationState.IDLE).toBe('IDLE');
    expect(NavigationState.OFF_ROUTE_WAITING).toBe('OFF_ROUTE_WAITING');
    expect(NavigationState.ARRIVED).toBe('ARRIVED');
  });

  it('should define GPSAccuracyState correctly', () => {
    expect(GPSAccuracyState.GOOD).toBe('GOOD');
    expect(GPSAccuracyState.DEGRADED).toBe('DEGRADED');
    expect(GPSAccuracyState.LOW_ACCURACY).toBe('LOW_ACCURACY');
    expect(GPSAccuracyState.PERMISSION_DENIED).toBe('PERMISSION_DENIED');
  });

  it('should define OriginSource correctly', () => {
    expect(OriginSource.LIVE_GPS).toBe('LIVE_GPS');
    expect(OriginSource.MANUAL_VENUE).toBe('MANUAL_VENUE');
    expect(OriginSource.MANUAL_ENTRANCE).toBe('MANUAL_ENTRANCE');
    expect(OriginSource.MANUAL_NETWORK_NODE).toBe('MANUAL_NETWORK_NODE');
  });
});
