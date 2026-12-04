import { apiFetch } from './api.client';
import {
  RegisterUserDto,
  LoginUserDto,
  AuthResponseData,
  UserPublicProfile,
} from '@campusnav/shared';

export interface ApiResponseEnvelope<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export const AuthApi = {
  async register(dto: RegisterUserDto): Promise<{ message: string }> {
    const res = await apiFetch<ApiResponseEnvelope<{ message: string }>>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
    return res.data;
  },

  async login(dto: LoginUserDto): Promise<AuthResponseData> {
    const res = await apiFetch<ApiResponseEnvelope<AuthResponseData>>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
    return res.data;
  },

  async refresh(refreshToken: string): Promise<AuthResponseData> {
    const res = await apiFetch<ApiResponseEnvelope<AuthResponseData>>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
    return res.data;
  },

  async logout(refreshToken: string, authToken?: string): Promise<{ message: string }> {
    const res = await apiFetch<ApiResponseEnvelope<{ message: string }>>('/auth/logout', {
      method: 'POST',
      authToken,
      body: JSON.stringify({ refreshToken }),
    });
    return res.data;
  },

  async getMe(authToken: string): Promise<UserPublicProfile> {
    const res = await apiFetch<ApiResponseEnvelope<UserPublicProfile>>('/auth/me', {
      method: 'GET',
      authToken,
    });
    return res.data;
  },

  async updatePreferences(
    authToken: string,
    accessibilityPreference: boolean,
  ): Promise<UserPublicProfile> {
    const res = await apiFetch<ApiResponseEnvelope<UserPublicProfile>>('/auth/me', {
      method: 'PATCH',
      authToken,
      body: JSON.stringify({ accessibilityPreference }),
    });
    return res.data;
  },
};
