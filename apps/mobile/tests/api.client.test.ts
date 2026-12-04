import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiFetch, checkApiHealth } from '../src/services/api.client';
import { registerMobileAuthSessionHandlers } from '../src/services/auth-session';
import { mobileEnv, DEFAULT_PHYSICAL_DEV_API_URL } from '../src/config/env';

global.fetch = vi.fn();

describe('Mobile API Client & Environment URL Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('1. mobileEnv defaults to 127.0.0.1:4000/api/v1 for physical device ADB reverse', () => {
    expect(DEFAULT_PHYSICAL_DEV_API_URL).toBe('http://127.0.0.1:4000/api/v1');
    expect(mobileEnv.apiUrl).toBe('http://127.0.0.1:4000/api/v1');
  });

  it('2. apiFetch constructs clean URL for registration endpoint without duplicate /api/v1', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { message: 'Registered' } }),
    } as any);

    await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@charusat.edu.in' }),
    });

    expect(fetch).toHaveBeenCalledWith(
      'http://127.0.0.1:4000/api/v1/auth/register',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
      }),
    );
  });

  it('3. apiFetch handles endpoints with or without leading slash and prevents /api/v1 duplication', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { status: 'UP' } }),
    } as any);

    await apiFetch('/api/v1/health');

    expect(fetch).toHaveBeenCalledWith('http://127.0.0.1:4000/api/v1/health', expect.anything());
  });

  it('4. checkApiHealth returns true when health check endpoint responds HTTP 200', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { status: 'UP' } }),
    } as any);

    const isHealthy = await checkApiHealth();
    expect(isHealthy).toBe(true);
    expect(fetch).toHaveBeenCalledWith('http://127.0.0.1:4000/api/v1/health', expect.anything());
  });

  it('5. apiFetch rejects with descriptive timeout message when aborted past timeoutMs', async () => {
    vi.mocked(fetch).mockImplementationOnce((_url, init) => {
      return new Promise((_resolve, reject) => {
        const signal = (init as RequestInit | undefined)?.signal;
        signal?.addEventListener('abort', () => {
          const abortErr = new Error('Aborted');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      });
    });

    await expect(apiFetch('/navigation/locations', { timeoutMs: 10 })).rejects.toThrow(
      'Request timed out',
    );
  });

  it('6. apiFetch deduplicates concurrent 401 token refreshes and retries with fresh Bearer token', async () => {
    const refreshSpy = vi.fn().mockResolvedValue('fresh-mobile-jwt');
    registerMobileAuthSessionHandlers({
      refreshAccessToken: refreshSpy,
    });

    vi.mocked(fetch).mockImplementation(async (_url, init) => {
      const headers = (init as RequestInit | undefined)?.headers as Record<string, string>;
      if (headers?.['Authorization'] === 'Bearer fresh-mobile-jwt') {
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

    const [r1, r2] = await Promise.all([
      apiFetch<{ success: boolean }>('/auth/me', { authToken: 'expired-jwt' }),
      apiFetch<{ success: boolean }>('/navigation/routes', {
        method: 'POST',
        authToken: 'expired-jwt',
      }),
    ]);

    expect(r1.success).toBe(true);
    expect(r2.success).toBe(true);
    expect(refreshSpy).toHaveBeenCalledTimes(1);
    registerMobileAuthSessionHandlers(null);
  });
});
