import {
  DirectoryFacility,
  CreateDirectoryFacilityDto,
  UpdateDirectoryFacilityDto,
  DirectoryFacilityListResponse,
  BuildingLocation,
} from '@campusnav/shared';

import { adminFetchWithRefresh } from './admin-http.js';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

export const AdminDirectoryApi = {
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

  async listFacilities(
    search?: string,
    category?: string,
    authToken?: string,
  ): Promise<DirectoryFacilityListResponse> {
    const params = new URLSearchParams();
    if (search) params.append('q', search);
    if (category && category !== 'ALL') params.append('category', category);
    params.append('limit', '100');

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    const res = await adminFetchWithRefresh(`${API_BASE_URL}/directory?${params.toString()}`, { headers });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson?.error?.message || 'Failed to fetch directory facilities');
    }
    const json = await res.json();
    return json.data;
  },

  async createFacility(
    dto: CreateDirectoryFacilityDto,
    authToken: string,
  ): Promise<DirectoryFacility> {
    const res = await adminFetchWithRefresh(`${API_BASE_URL}/directory`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(dto),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson?.error?.message || 'Failed to create directory facility');
    }
    const json = await res.json();
    return json.data;
  },

  async updateFacility(
    id: string,
    dto: UpdateDirectoryFacilityDto,
    authToken: string,
  ): Promise<DirectoryFacility> {
    const res = await adminFetchWithRefresh(`${API_BASE_URL}/directory/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(dto),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson?.error?.message || 'Failed to update directory facility');
    }
    const json = await res.json();
    return json.data;
  },

  async deleteFacility(id: string, authToken: string): Promise<{ message: string }> {
    const res = await adminFetchWithRefresh(`${API_BASE_URL}/directory/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson?.error?.message || 'Failed to delete directory facility');
    }
    const json = await res.json();
    return json.data;
  },
};
