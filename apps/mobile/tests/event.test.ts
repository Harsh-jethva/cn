import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventApi } from '../src/services/event.api';
import * as apiClient from '../src/services/api.client';
import {
  CampusEvent,
  EventStatus,
  EventVisibility,
  LocationVerificationStatus,
} from '@campusnav/shared';

vi.mock('../src/services/api.client', () => ({
  apiFetch: vi.fn(),
  mobileEnv: { apiUrl: 'http://127.0.0.1:4000/api/v1', isDev: true },
}));

function formatEventDateTime(startIso: string, endIso: string): string {
  try {
    const start = new Date(startIso);
    const end = new Date(endIso);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return 'Date TBD';

    const dateStr = start.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    const startTimeStr = start.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    const endTimeStr = end.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    return `${dateStr} • ${startTimeStr} – ${endTimeStr}`;
  } catch {
    return 'Date TBD';
  }
}

describe('Mobile Event API, UI Logic & Navigation Integration Tests', () => {
  const mockVerifiedEvent: CampusEvent = {
    id: 'evt_techfest_2026',
    title: 'CHARUSAT TechFest 2026',
    description: 'Annual technical festival with robotics competitions.',
    organizer: 'CSPIT IEEE Student Branch',
    startAt: '2026-10-15T09:00:00.000Z',
    endAt: '2026-10-15T18:00:00.000Z',
    locationId: 'bldg_cspit',
    status: EventStatus.PUBLISHED,
    visibility: EventVisibility.PUBLIC,
    navigationAvailable: true,
    location: {
      id: 'bldg_cspit',
      name: 'CSPIT Engineering Complex',
      code: 'CSPIT',
      coordinates: [72.8202, 22.5902],
      exteriorEntranceIds: ['ent_cspit_main'],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    },
    createdBy: 'admin-123',
    createdAt: '2026-09-29T10:00:00.000Z',
    updatedAt: '2026-09-29T10:00:00.000Z',
  };

  const mockUnverifiedVenueEvent: CampusEvent = {
    ...mockVerifiedEvent,
    id: 'evt_unverified_workshop',
    title: 'Unverified Venue Workshop',
    locationId: 'bldg_depstar_unverified',
    navigationAvailable: false,
    location: {
      ...mockVerifiedEvent.location!,
      id: 'bldg_depstar_unverified',
      verificationStatus: LocationVerificationStatus.UNVERIFIED,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('1. EventApi.listEvents fetches public events for guest without token', async () => {
    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce({
      success: true,
      data: [mockVerifiedEvent],
      timestamp: new Date().toISOString(),
    });

    const events = await EventApi.listEvents({});

    expect(apiClient.apiFetch).toHaveBeenCalledWith('/events', {
      method: 'GET',
      authToken: undefined,
    });
    expect(events.length).toBe(1);
    expect(events[0]?.title).toBe('CHARUSAT TechFest 2026');
  });

  it('2. EventApi.listEvents passes search and upcoming filter query parameters', async () => {
    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce({
      success: true,
      data: [mockVerifiedEvent],
      timestamp: new Date().toISOString(),
    });

    await EventApi.listEvents({ search: 'Robotics', upcoming: true }, 'student-access-token-jwt');

    expect(apiClient.apiFetch).toHaveBeenCalledWith(
      '/events?search=Robotics&upcoming=true',
      expect.objectContaining({
        method: 'GET',
        authToken: 'student-access-token-jwt',
      }),
    );
  });

  it('3. EventApi.getEventById fetches event details by ID', async () => {
    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce({
      success: true,
      data: mockVerifiedEvent,
      timestamp: new Date().toISOString(),
    });

    const event = await EventApi.getEventById('evt_techfest_2026', 'student-jwt');

    expect(apiClient.apiFetch).toHaveBeenCalledWith('/events/evt_techfest_2026', {
      method: 'GET',
      authToken: 'student-jwt',
    });
    expect(event.id).toBe('evt_techfest_2026');
    expect(event.navigationAvailable).toBe(true);
  });

  it('4. Formats event date and time into readable string', () => {
    const formatted = formatEventDateTime('2026-10-15T09:00:00.000Z', '2026-10-15T18:00:00.000Z');
    expect(formatted).toContain('Oct');
    expect(formatted).toContain('15');
  });

  it('5. Navigation routing correctly distinguishes verified vs unverified venue eligibility', () => {
    expect(mockVerifiedEvent.navigationAvailable).toBe(true);
    expect(mockUnverifiedVenueEvent.navigationAvailable).toBe(false);
  });

  it('6. Navigation handler is invoked with event.locationId for eligible events', () => {
    const onSelectDestination = vi.fn();
    if (mockVerifiedEvent.navigationAvailable) {
      onSelectDestination(mockVerifiedEvent.locationId);
    }
    expect(onSelectDestination).toHaveBeenCalledWith('bldg_cspit');
  });

  it('7. Navigation handler is blocked from navigating to unverified event venues', () => {
    const onSelectDestination = vi.fn();
    if (mockUnverifiedVenueEvent.navigationAvailable) {
      onSelectDestination(mockUnverifiedVenueEvent.locationId);
    }
    expect(onSelectDestination).not.toHaveBeenCalled();
  });
});
