import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdminEventApi } from '../src/services/event.api.js';
import { EventStatus, EventVisibility, LocationVerificationStatus } from '@campusnav/shared';

global.fetch = vi.fn();

describe('Admin Event API & Management Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('1. listLocations fetches verified and campus locations from /navigation/locations', async () => {
    const mockLocations = [
      {
        id: 'bldg_cspit',
        name: 'CSPIT',
        code: 'CSPIT',
        verificationStatus: LocationVerificationStatus.VERIFIED,
      },
    ];

    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockLocations }),
    } as any);

    const locations = await AdminEventApi.listLocations();
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/navigation/locations?'));
    expect(locations.length).toBe(1);
    expect(locations[0]?.code).toBe('CSPIT');
  });

  it('2. listEvents fetches all events with admin Bearer token', async () => {
    const mockEvents = [
      {
        id: 'evt_1',
        title: 'Tech Expo',
        status: EventStatus.DRAFT,
        visibility: EventVisibility.PUBLIC,
      },
    ];

    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: mockEvents }),
    } as any);

    const events = await AdminEventApi.listEvents('admin-jwt-token');
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/events'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer admin-jwt-token',
        }),
      }),
    );
    expect(events.length).toBe(1);
  });

  it('3. createEvent calls POST /api/v1/events with DTO and auth header', async () => {
    const newEvent = {
      title: 'Robotics Workshop',
      description: 'Hands on robotics workshop for students.',
      organizer: 'Robotics Club',
      startAt: '2026-10-20T10:00:00.000Z',
      endAt: '2026-10-20T15:00:00.000Z',
      locationId: 'bldg_cspit',
      visibility: EventVisibility.PUBLIC,
      status: EventStatus.DRAFT,
    };

    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { id: 'evt_new', ...newEvent } }),
    } as any);

    const created = await AdminEventApi.createEvent(newEvent, 'admin-jwt-token');
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/events'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer admin-jwt-token',
        }),
        body: JSON.stringify(newEvent),
      }),
    );
    expect(created.id).toBe('evt_new');
  });

  it('4. publishEvent calls POST /api/v1/events/:id/publish', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { id: 'evt_1', status: EventStatus.PUBLISHED } }),
    } as any);

    const result = await AdminEventApi.publishEvent('evt_1', 'admin-jwt-token');
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/events/evt_1/publish'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer admin-jwt-token',
        }),
      }),
    );
    expect(result.status).toBe(EventStatus.PUBLISHED);
  });

  it('5. unpublishEvent calls POST /api/v1/events/:id/unpublish', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { id: 'evt_1', status: EventStatus.DRAFT } }),
    } as any);

    const result = await AdminEventApi.unpublishEvent('evt_1', 'admin-jwt-token');
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/events/evt_1/unpublish'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer admin-jwt-token',
        }),
      }),
    );
    expect(result.status).toBe(EventStatus.DRAFT);
  });

  it('6. cancelEvent calls POST /api/v1/events/:id/cancel', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { id: 'evt_1', status: EventStatus.CANCELLED } }),
    } as any);

    const result = await AdminEventApi.cancelEvent('evt_1', 'admin-jwt-token');
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/events/evt_1/cancel'),
      expect.objectContaining({
        method: 'POST',
      }),
    );
    expect(result.status).toBe(EventStatus.CANCELLED);
  });

  it('7. deleteEvent calls DELETE /api/v1/events/:id', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { message: 'Deleted' } }),
    } as any);

    const result = await AdminEventApi.deleteEvent('evt_1', 'admin-jwt-token');
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/events/evt_1'),
      expect.objectContaining({
        method: 'DELETE',
      }),
    );
    expect(result.message).toBe('Deleted');
  });
});
