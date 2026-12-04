import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthApi } from '../src/services/auth.api';
import * as apiClient from '../src/services/api.client';

vi.mock('../src/services/api.client', () => ({
  apiFetch: vi.fn(),
  mobileEnv: { apiUrl: 'http://127.0.0.1:4000/api/v1', isDev: true },
}));

describe('Mobile Instant Registration Flow Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('1. AuthApi.register returns instant account ready message', async () => {
    const mockResponse = {
      success: true,
      data: {
        message: 'Account created successfully. Your CHARUSAT student account is ready.',
      },
      timestamp: new Date().toISOString(),
    };

    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce(mockResponse);

    const result = await AuthApi.register({
      email: 'student@charusat.edu.in',
      password: 'Password123!',
      fullName: 'Link Test Student',
    });

    expect(apiClient.apiFetch).toHaveBeenCalledWith(
      '/auth/register',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          email: 'student@charusat.edu.in',
          password: 'Password123!',
          fullName: 'Link Test Student',
        }),
      }),
    );

    expect(result.message).toContain('Account created successfully');
    expect(result.message).toContain('Your CHARUSAT student account is ready');
    expect((result as any).rawVerificationToken).toBeUndefined();
    expect((result as any).verificationUrl).toBeUndefined();
  });

  it('2. AuthApi does not expose checkVerificationStatus or resendVerification methods', () => {
    expect((AuthApi as any).checkVerificationStatus).toBeUndefined();
    expect((AuthApi as any).resendVerification).toBeUndefined();
    expect((AuthApi as any).verifyEmail).toBeUndefined();
  });

  it('3. Registered account is immediately ready for login without intermediate verification state', async () => {
    const mockLoginResponse = {
      success: true,
      data: {
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
        user: {
          id: 'user-123',
          email: 'student@charusat.edu.in',
          fullName: 'Link Test Student',
          role: 'STUDENT',
          isEmailVerified: true,
        },
      },
      timestamp: new Date().toISOString(),
    };

    vi.mocked(apiClient.apiFetch).mockResolvedValueOnce(mockLoginResponse);

    const loginResult = await AuthApi.login({
      email: 'student@charusat.edu.in',
      password: 'Password123!',
    });

    expect(apiClient.apiFetch).toHaveBeenCalledWith(
      '/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          email: 'student@charusat.edu.in',
          password: 'Password123!',
        }),
      }),
    );

    expect(loginResult.accessToken).toBe('mock-access-token');
    expect(loginResult.user.isEmailVerified).toBe(true);
  });
});
