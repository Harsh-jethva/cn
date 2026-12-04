import type { AuthResponseData } from '@campusnav/shared';

const DEFAULT_TIMEOUT_MS = 15000;

interface AdminSessionHandlers {
  refreshSession: () => Promise<AuthResponseData>;
  onSessionRefreshed?: (authData: AuthResponseData) => void;
  onSessionExpired?: () => void;
}

let handlers: AdminSessionHandlers | null = null;
let inFlightRefresh: Promise<AuthResponseData> | null = null;

export function registerAdminSessionHandlers(nextHandlers: AdminSessionHandlers | null): void {
  handlers = nextHandlers;
}

async function getFreshSessionSingleFlight(): Promise<AuthResponseData> {
  if (!handlers) {
    throw new Error('Admin session refresh handler is not configured.');
  }
  if (!inFlightRefresh) {
    inFlightRefresh = handlers.refreshSession().finally(() => {
      inFlightRefresh = null;
    });
  }
  return inFlightRefresh;
}

function getBearerToken(headers?: HeadersInit): string | null {
  if (!headers) return null;
  if (headers instanceof Headers) {
    const val = headers.get('Authorization') || headers.get('authorization');
    return val && val.startsWith('Bearer ') ? val.slice(7) : null;
  }
  if (Array.isArray(headers)) {
    const entry = headers.find(([k]) => k.toLowerCase() === 'authorization');
    return entry && entry[1].startsWith('Bearer ') ? entry[1].slice(7) : null;
  }
  const authVal = headers['Authorization'] ?? headers['authorization'];
  return typeof authVal === 'string' && authVal.startsWith('Bearer ') ? authVal.slice(7) : null;
}

function withUpdatedBearerToken(headers: HeadersInit | undefined, token: string): HeadersInit {
  if (headers instanceof Headers) {
    const cloned = new Headers(headers);
    cloned.set('Authorization', `Bearer ${token}`);
    return cloned;
  }
  if (Array.isArray(headers)) {
    const filtered = headers.filter(([k]) => k.toLowerCase() !== 'authorization');
    return [...filtered, ['Authorization', `Bearer ${token}`]];
  }
  const next: Record<string, string> = { ...(headers as Record<string, string>) };
  delete next['authorization'];
  next['Authorization'] = `Bearer ${token}`;
  return next;
}

async function fetchWithTimeout(
  url: string,
  init?: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  if (!init) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        fetch(url),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('Request timed out. Please try again.')), timeoutMs);
        }),
      ]);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }

  if (init.signal) {
    return fetch(url, init);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function adminFetchWithRefresh(
  url: string,
  init?: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const response = await fetchWithTimeout(url, init, timeoutMs);
  if (response.status !== 401 || !handlers || !getBearerToken(init?.headers)) {
    return response;
  }

  try {
    const refreshed = await getFreshSessionSingleFlight();
    handlers.onSessionRefreshed?.(refreshed);
    const retryInit: RequestInit = {
      ...init,
      headers: withUpdatedBearerToken(init?.headers, refreshed.accessToken),
    };
    return await fetchWithTimeout(url, retryInit, timeoutMs);
  } catch (refreshError) {
    handlers.onSessionExpired?.();
    throw refreshError;
  }
}
