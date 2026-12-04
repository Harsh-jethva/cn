import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  loginAdminApi,
  refreshAdminSessionApi,
  logoutAdminApi,
  getAdminProfileApi,
  verifyAdminDashboardApi,
} from '../src/services/auth.api.js';
import {
  adminFetchWithRefresh,
  registerAdminSessionHandlers,
} from '../src/services/admin-http.js';
import { UserRole } from '@campusnav/shared';

describe('Admin Web Portal Auth Services Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('1. loginAdminApi calls /auth/login with credentials: include and returns auth data', async () => {
    const mockAuthData = {
      accessToken: 'jwt-access-token-admin',
      refreshToken: 'raw-refresh-token',
      user: {
        id: 'usr_admin_01',
        email: 'sysadmin@charusat.edu.in',
        fullName: 'CHARUSAT Admin',
        role: UserRole.ADMIN,
        isEmailVerified: true,
        accessibilityPreference: false,
        createdAt: '2026-09-29T10:00:00.000Z',
      },
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: mockAuthData }),
    } as any);

    const result = await loginAdminApi({
      email: 'sysadmin@charusat.edu.in',
      password: 'FakeTestPassword_DoNotUse_000',
    });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/login'),
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'sysadmin@charusat.edu.in',
          password: 'FakeTestPassword_DoNotUse_000',
        }),
      }),
    );

    expect(result.user.role).toBe(UserRole.ADMIN);
    expect(result.accessToken).toBe('jwt-access-token-admin');
  });

  it('2. refreshAdminSessionApi sends credentials: include to restore session via httpOnly cookie', async () => {
    const mockRefreshData = {
      accessToken: 'jwt-new-access-token',
      refreshToken: 'new-refresh-token',
      user: {
        id: 'usr_admin_01',
        email: 'sysadmin@charusat.edu.in',
        fullName: 'CHARUSAT Admin',
        role: UserRole.ADMIN,
        isEmailVerified: true,
        accessibilityPreference: false,
        createdAt: '2026-09-29T10:00:00.000Z',
      },
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: mockRefreshData }),
    } as any);

    const result = await refreshAdminSessionApi();

    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/refresh'),
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      }),
    );

    expect(result.accessToken).toBe('jwt-new-access-token');
    expect(result.user.role).toBe(UserRole.ADMIN);
  });

  it('3. refreshAdminSessionApi throws descriptive error on expired session', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: { message: 'Refresh token revoked or compromised.' } }),
    } as any);

    await expect(refreshAdminSessionApi()).rejects.toThrow('Refresh token revoked or compromised.');
  });

  it('4. logoutAdminApi calls /auth/logout with credentials: include and Bearer token', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { message: 'Logged out successfully.' } }),
    } as any);

    const result = await logoutAdminApi('jwt-access-token');

    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/logout'),
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-access-token',
        }),
      }),
    );

    expect(result.message).toBe('Logged out successfully.');
  });

  it('5. getAdminProfileApi fetches /auth/me with Bearer token', async () => {
    const mockProfile = {
      id: 'usr_admin_01',
      email: 'sysadmin@charusat.edu.in',
      fullName: 'CHARUSAT Admin',
      role: UserRole.ADMIN,
      isEmailVerified: true,
      accessibilityPreference: false,
      createdAt: '2026-09-29T10:00:00.000Z',
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: mockProfile }),
    } as any);

    const profile = await getAdminProfileApi('jwt-access-token');

    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/me'),
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-access-token',
        }),
      }),
    );

    expect(profile.role).toBe(UserRole.ADMIN);
  });

  it('6. verifyAdminDashboardApi verifies GET /admin/dashboard with Bearer token', async () => {
    const mockDashboard = {
      message: 'Admin authorization verified successfully.',
      user: { role: UserRole.ADMIN },
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: mockDashboard }),
    } as any);

    const data = await verifyAdminDashboardApi('jwt-access-token');

    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/admin/dashboard'),
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-access-token',
        }),
      }),
    );

    expect(data.message).toContain('Admin authorization verified successfully');
  });

  it('7. Security check: Zero refresh tokens in browser localStorage or sessionStorage', () => {
    expect(
      typeof window !== 'undefined' ? window.localStorage.getItem('refreshToken') : null,
    ).toBeNull();
    expect(
      typeof window !== 'undefined' ? window.sessionStorage.getItem('refreshToken') : null,
    ).toBeNull();
  });

  it('8. adminFetchWithRefresh deduplicates concurrent 401 refreshes and retries with updated Bearer token', async () => {
    const refreshedAuth = {
      accessToken: 'fresh-admin-jwt',
      refreshToken: 'fresh-refresh-token',
      user: {
        id: 'usr_admin_01',
        email: 'sysadmin@charusat.edu.in',
        fullName: 'CHARUSAT Admin',
        role: UserRole.ADMIN,
        isEmailVerified: true,
        accessibilityPreference: false,
        createdAt: '2026-09-29T10:00:00.000Z',
      },
    };

    const refreshSpy = vi.fn().mockResolvedValue(refreshedAuth);
    const onRefreshedSpy = vi.fn();
    registerAdminSessionHandlers({
      refreshSession: refreshSpy,
      onSessionRefreshed: onRefreshedSpy,
    });

    globalThis.fetch = vi.fn().mockImplementation(async (_url: string, init?: RequestInit) => {
      const auth = (init?.headers as Record<string, string>)?.['Authorization'];
      if (auth === 'Bearer fresh-admin-jwt') {
        return {
          ok: true,
          status: 200,
          json: async () => ({ success: true, data: { ok: true } }),
        } as Response;
      }
      return {
        ok: false,
        status: 401,
        json: async () => ({ error: { message: 'Token expired' } }),
      } as Response;
    });

    const [res1, res2] = await Promise.all([
      adminFetchWithRefresh('/api/v1/events', {
        headers: { Authorization: 'Bearer stale-jwt' },
      }),
      adminFetchWithRefresh('/api/v1/directory', {
        headers: { Authorization: 'Bearer stale-jwt' },
      }),
    ]);

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    expect(refreshSpy).toHaveBeenCalledTimes(1);
    expect(onRefreshedSpy).toHaveBeenCalledWith(refreshedAuth);
    registerAdminSessionHandlers(null);
  });
});
