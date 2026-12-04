import { mobileEnv } from '../config/env';

export const DEFAULT_API_TIMEOUT_MS = 12000;

export function buildApiUrl(endpoint: string): string {
  const baseUrl = mobileEnv.apiUrl.replace(/\/+$/, '');
  let sanitizedEndpoint = endpoint;
  if (!sanitizedEndpoint.startsWith('/')) {
    sanitizedEndpoint = `/${sanitizedEndpoint}`;
  }
  if (baseUrl.endsWith('/api/v1') && sanitizedEndpoint.startsWith('/api/v1/')) {
    sanitizedEndpoint = sanitizedEndpoint.substring(7);
  }
  return `${baseUrl}${sanitizedEndpoint}`;
}

export async function parseApiErrorMessage(response: Response): Promise<string> {
  const errorBody = await response
    .json()
    .catch(() => ({ message: 'Network response was not ok' }));
  return (
    errorBody?.error?.message || errorBody?.message || `HTTP ${response.status}: Request failed`
  );
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = DEFAULT_API_TIMEOUT_MS,
): Promise<Response> {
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
      throw new Error('Request timed out. Please check your campus network connection.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
