import {
  DEFAULT_API_TIMEOUT_MS,
  buildApiUrl,
  fetchWithTimeout,
  parseApiErrorMessage,
} from './http-timeout';
import {
  hasMobileAuthSessionHandlers,
  refreshMobileAccessTokenSingleFlight,
} from './auth-session';

export interface FetchOptions extends RequestInit {
  authToken?: string;
  timeoutMs?: number;
  skipAuthRefresh?: boolean;
}

export async function apiFetch<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  const {
    authToken,
    headers,
    timeoutMs = DEFAULT_API_TIMEOUT_MS,
    skipAuthRefresh = false,
    ...customConfig
  } = options;

  const makeHeaders = (token?: string): Record<string, string> => {
    const baseHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    if (token) {
      baseHeaders['Authorization'] = `Bearer ${token}`;
    }
    return {
      ...baseHeaders,
      ...(headers as Record<string, string> | undefined),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const url = buildApiUrl(endpoint);
  let response = await fetchWithTimeout(
    url,
    {
      ...customConfig,
      headers: makeHeaders(authToken),
    },
    timeoutMs,
  );

  const isAuthEndpoint = endpoint.includes('/auth/login') || endpoint.includes('/auth/refresh');
  if (
    response.status === 401 &&
    authToken &&
    !skipAuthRefresh &&
    !isAuthEndpoint &&
    hasMobileAuthSessionHandlers()
  ) {
    const freshToken = await refreshMobileAccessTokenSingleFlight();
    if (freshToken) {
      response = await fetchWithTimeout(
        url,
        {
          ...customConfig,
          headers: makeHeaders(freshToken),
        },
        timeoutMs,
      );
    }
  }

  if (!response.ok) {
    const errorMessage = await parseApiErrorMessage(response);
    throw new Error(errorMessage);
  }

  return response.json() as Promise<T>;
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    const res = await apiFetch<{ success: boolean; data: { status: string } }>('/health', {
      timeoutMs: 5000,
    });
    return res.success && res.data.status === 'UP';
  } catch {
    return false;
  }
}
