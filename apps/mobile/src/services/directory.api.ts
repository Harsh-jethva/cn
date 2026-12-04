import { apiFetch } from './api.client';
import {
  DirectoryFacility,
  ListDirectoryFacilitiesQueryDto,
  DirectoryFacilityListResponse,
} from '@campusnav/shared';
import { ApiResponseEnvelope } from './auth.api';

export const DirectoryApi = {
  async searchDirectory(
    params: Partial<ListDirectoryFacilitiesQueryDto> = {},
    authToken?: string,
  ): Promise<DirectoryFacilityListResponse> {
    const searchParams = new URLSearchParams();

    if (params.q) searchParams.append('q', params.q);
    if (params.category) searchParams.append('category', params.category);
    if (params.buildingId) searchParams.append('buildingId', params.buildingId);
    if (params.verificationStatus) {
      searchParams.append('verificationStatus', params.verificationStatus);
    }
    if (params.limit) searchParams.append('limit', String(params.limit));
    if (params.page) searchParams.append('page', String(params.page));

    const qs = searchParams.toString();
    const endpoint = `/directory${qs ? `?${qs}` : ''}`;

    const res = await apiFetch<ApiResponseEnvelope<DirectoryFacilityListResponse>>(endpoint, {
      method: 'GET',
      authToken,
    });

    return res.data;
  },

  async getFacilityById(id: string, authToken?: string): Promise<DirectoryFacility> {
    const res = await apiFetch<ApiResponseEnvelope<DirectoryFacility>>(`/directory/${id}`, {
      method: 'GET',
      authToken,
    });

    return res.data;
  },
};
