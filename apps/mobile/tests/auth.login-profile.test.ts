import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthApi } from '../src/services/auth.api';
import * as apiClient from '../src/services/api.client';
import { UserRole } from '@campusnav/shared';

vi.mock('../src/services/api.client', () => ({
  apiFetch: vi.fn(),
  mobileEnv: { apiUrl: 'http://127.0.0.1:4000/api/v1', isDev: true },
}));

describe('Mobile Auth, Login & Profile API Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('1. AuthApi.login calls /auth/login with credentials and returns tokens and user profile', async () => {
    const mockAuthResponse = {
      success: true,
      data: {
        accessToken: 'mock-access-token-jwt',
        refreshToken: 'mock-refresh-token-uuid',
        user: {
          id: 'user-123',
          email: 'charlie.v1@charusat.edu.in',
          fullName: 'Charlie Walker',
          role: UserRole.STUDENT,
          isEmailVerified: true,
          accessibilityPreference: false,
          createdAt: '2026-09-29T10:00:00.000Z',
        },
      },
      timestamp: new Date().toISOString(),
    };

    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce(mockAuthResponse);

    const result = await AuthApi.login({
      email: 'charlie.v1@charusat.edu.in',
      password: 'Password123!',
    });

    expect(apiClient.apiFetch).toHaveBeenCalledWith(
      '/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          email: 'charlie.v1@charusat.edu.in',
          password: 'Password123!',
        }),
      }),
    );

    expect(result.accessToken).toBe('mock-access-token-jwt');
    expect(result.refreshToken).toBe('mock-refresh-token-uuid');
    expect(result.user.fullName).toBe('Charlie Walker');
    expect(result.user.isEmailVerified).toBe(true);
    expect(result.user.role).toBe(UserRole.STUDENT);
  });

  it('2. AuthApi.getMe calls /auth/me with Bearer auth token and returns profile', async () => {
    const mockProfileResponse = {
      success: true,
      data: {
        id: 'user-123',
        email: 'charlie.v1@charusat.edu.in',
        fullName: 'Charlie Walker',
        role: UserRole.STUDENT,
        isEmailVerified: true,
        accessibilityPreference: false,
        createdAt: '2026-09-29T10:00:00.000Z',
      },
      timestamp: new Date().toISOString(),
    };

    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce(mockProfileResponse);

    const profile = await AuthApi.getMe('mock-access-token-jwt');

    expect(apiClient.apiFetch).toHaveBeenCalledWith('/auth/me', {
      method: 'GET',
      authToken: 'mock-access-token-jwt',
    });

    expect(profile.id).toBe('user-123');
    expect(profile.email).toBe('charlie.v1@charusat.edu.in');
    expect(profile.fullName).toBe('Charlie Walker');
    expect(profile.isEmailVerified).toBe(true);
  });

  it('3. AuthApi.refresh calls /auth/refresh with refresh token and returns new session', async () => {
    const mockRefreshResponse = {
      success: true,
      data: {
        accessToken: 'new-access-token-jwt',
        refreshToken: 'new-refresh-token-uuid',
        user: {
          id: 'user-123',
          email: 'charlie.v1@charusat.edu.in',
          fullName: 'Charlie Walker',
          role: UserRole.STUDENT,
          isEmailVerified: true,
          accessibilityPreference: false,
          createdAt: '2026-09-29T10:00:00.000Z',
        },
      },
      timestamp: new Date().toISOString(),
    };

    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce(mockRefreshResponse);

    const result = await AuthApi.refresh('old-refresh-token');

    expect(apiClient.apiFetch).toHaveBeenCalledWith(
      '/auth/refresh',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ refreshToken: 'old-refresh-token' }),
      }),
    );

    expect(result.accessToken).toBe('new-access-token-jwt');
    expect(result.refreshToken).toBe('new-refresh-token-uuid');
  });

  it('4. AuthApi.logout calls /auth/logout with refreshToken and optional authToken', async () => {
    const mockLogoutResponse = {
      success: true,
      data: {
        message: 'Successfully logged out.',
      },
      timestamp: new Date().toISOString(),
    };

    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce(mockLogoutResponse);

    const result = await AuthApi.logout('active-refresh-token', 'active-access-token');

    expect(apiClient.apiFetch).toHaveBeenCalledWith(
      '/auth/logout',
      expect.objectContaining({
        method: 'POST',
        authToken: 'active-access-token',
        body: JSON.stringify({ refreshToken: 'active-refresh-token' }),
      }),
    );

    expect(result.message).toBe('Successfully logged out.');
  });

  it('5. Login throws descriptive error when backend responds with 401 Invalid credentials', async () => {
    vi.mocked(apiClient.apiFetch).mockRejectedValueOnce(new Error('Invalid email or password.'));

    await expect(
      AuthApi.login({
        email: 'wrong@charusat.edu.in',
        password: 'WrongPassword!',
      }),
    ).rejects.toThrow('Invalid email or password.');
  });
});
