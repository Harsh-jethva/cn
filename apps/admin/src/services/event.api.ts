import {
  CampusEvent,
  CreateEventDto,
  UpdateEventDto,
  BuildingLocation,
} from '@campusnav/shared';

import { adminFetchWithRefresh } from './admin-http.js';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

export const AdminEventApi = {
  async listLocations(query?: string): Promise<BuildingLocation[]> {
    const params = new URLSearchParams();
    if (query) params.append('query', query);
    const res = await adminFetchWithRefresh(`${API_BASE_URL}/navigation/locations?${params.toString()}`);
    if (!res.ok) {
      throw new Error('Failed to load campus locations');
    }
    const json = await res.json();
    return json.data;
  },

  async listEvents(authToken?: string): Promise<CampusEvent[]> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    const res = await adminFetchWithRefresh(`${API_BASE_URL}/events`, { headers });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson?.error?.message || 'Failed to fetch events');
    }
    const json = await res.json();
    return json.data;
  },

  async createEvent(dto: CreateEventDto, authToken: string): Promise<CampusEvent> {
    const res = await adminFetchWithRefresh(`${API_BASE_URL}/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(dto),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson?.error?.message || 'Failed to create event');
    }
    const json = await res.json();
    return json.data;
  },

  async updateEvent(id: string, dto: UpdateEventDto, authToken: string): Promise<CampusEvent> {
    const res = await adminFetchWithRefresh(`${API_BASE_URL}/events/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(dto),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson?.error?.message || 'Failed to update event');
    }
    const json = await res.json();
    return json.data;
  },

  async publishEvent(id: string, authToken: string): Promise<CampusEvent> {
    const res = await adminFetchWithRefresh(`${API_BASE_URL}/events/${id}/publish`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson?.error?.message || 'Failed to publish event');
    }
    const json = await res.json();
    return json.data;
  },

  async unpublishEvent(id: string, authToken: string): Promise<CampusEvent> {
    const res = await adminFetchWithRefresh(`${API_BASE_URL}/events/${id}/unpublish`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson?.error?.message || 'Failed to unpublish event');
    }
    const json = await res.json();
    return json.data;
  },

  async cancelEvent(id: string, authToken: string): Promise<CampusEvent> {
    const res = await adminFetchWithRefresh(`${API_BASE_URL}/events/${id}/cancel`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson?.error?.message || 'Failed to cancel event');
    }
    const json = await res.json();
    return json.data;
  },

  async deleteEvent(id: string, authToken: string): Promise<{ message: string }> {
    const res = await adminFetchWithRefresh(`${API_BASE_URL}/events/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson?.error?.message || 'Failed to delete event');
    }
    const json = await res.json();
    return json.data;
  },
};
