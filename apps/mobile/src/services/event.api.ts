import { apiFetch } from './api.client';
import { CampusEvent, ListEventsQueryDto } from '@campusnav/shared';
import { ApiResponseEnvelope } from './auth.api';

export const EventApi = {
  async listEvents(
    params: Partial<ListEventsQueryDto> = {},
    authToken?: string,
  ): Promise<CampusEvent[]> {
    const searchParams = new URLSearchParams();

    if (params.search) searchParams.append('search', params.search);
    if (params.status) searchParams.append('status', params.status);
    if (params.visibility) searchParams.append('visibility', params.visibility);
    if (params.locationId) searchParams.append('locationId', params.locationId);
    if (params.upcoming !== undefined) searchParams.append('upcoming', String(params.upcoming));
    if (params.limit) searchParams.append('limit', String(params.limit));

    const qs = searchParams.toString();
    const endpoint = `/events${qs ? `?${qs}` : ''}`;

    const res = await apiFetch<ApiResponseEnvelope<CampusEvent[]>>(endpoint, {
      method: 'GET',
      authToken,
    });

    return res.data;
  },

  async getEventById(id: string, authToken?: string): Promise<CampusEvent> {
    const res = await apiFetch<ApiResponseEnvelope<CampusEvent>>(`/events/${id}`, {
      method: 'GET',
      authToken,
    });

    return res.data;
  },
};
