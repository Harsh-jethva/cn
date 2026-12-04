import { LoginUserDto, AuthResponseData, UserPublicProfile } from '@campusnav/shared';
import { adminFetchWithRefresh } from './admin-http.js';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

export async function loginAdminApi(dto: LoginUserDto): Promise<AuthResponseData> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dto),
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body?.error?.message || 'Invalid email or password.');
  }

  return body.data;
}

export async function refreshAdminSessionApi(): Promise<AuthResponseData> {
  const response = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body?.error?.message || 'Session expired. Please log in.');
  }

  return body.data;
}

export async function logoutAdminApi(authToken?: string): Promise<{ message: string }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_URL}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify({}),
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body?.error?.message || 'Logout failed on server.');
  }

  return body.data || { message: 'Logged out successfully.' };
}

export async function getAdminProfileApi(authToken: string): Promise<UserPublicProfile> {
  const response = await adminFetchWithRefresh(`${API_URL}/auth/me`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body?.error?.message || 'Failed to fetch administrator profile.');
  }

  return body.data;
}

export async function verifyAdminDashboardApi(
  authToken: string,
): Promise<{ message: string; user: unknown }> {
  const response = await adminFetchWithRefresh(`${API_URL}/admin/dashboard`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body?.error?.message || 'Unauthorized: Admin access required.');
  }

  return body.data;
}
