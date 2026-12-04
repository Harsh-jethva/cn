import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserPublicProfile, LoginUserDto, RegisterUserDto } from '@campusnav/shared';
import { AuthApi } from '../services/auth.api';
import { SecureStoreService } from '../services/secure-store.service';
import { navigationCacheService } from '../services/navigation-cache.service';
import { preferencesStoreService } from '../services/preferences-store.service';
import { registerMobileAuthSessionHandlers } from '../services/auth-session';

export type AuthStatus =
  'INITIALIZING' | 'UNAUTHENTICATED' | 'AUTHENTICATED' | 'AUTHENTICATION_ERROR';

export interface AuthContextType {
  status: AuthStatus;
  isInitializing: boolean;
  isAuthenticated: boolean;
  user: UserPublicProfile | null;
  accessToken: string | null;
  accessibilityPreference: boolean;
  isLoading: boolean;
  error: string | null;
  login: (dto: LoginUserDto) => Promise<void>;
  register: (dto: RegisterUserDto) => Promise<{ message: string }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<UserPublicProfile | null>;
  setAccessibilityPreference: (enabled: boolean) => Promise<UserPublicProfile | null>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Revokes server refresh session (best-effort) and wipes local credentials plus cached routes.
 */
export async function performLogoutCleanup(accessToken?: string | null): Promise<void> {
  try {
    const refreshToken = await SecureStoreService.getRefreshToken();
    if (refreshToken) {
      await AuthApi.logout(refreshToken, accessToken || undefined).catch(() => {});
    }
  } finally {
    await SecureStoreService.clearAllAuthTokens();
    await navigationCacheService.clearCachedRoutes().catch(() => {});
  }
}

/**
 * Persists accessibility preference in local SQLite and synchronizes with backend when signed in.
 */
export async function persistAccessibilityPreference(
  enabled: boolean,
  accessToken?: string | null,
): Promise<UserPublicProfile | null> {
  await preferencesStoreService.setAccessibilityPreference(enabled);
  if (accessToken) {
    return await AuthApi.updatePreferences(accessToken, enabled);
  }
  return null;
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [status, setStatus] = useState<AuthStatus>('INITIALIZING');
  const [user, setUser] = useState<UserPublicProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [accessibilityPreferenceState, setAccessibilityPreferenceState] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Deterministic session & preference restoration on app boot
  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        const localPref = await preferencesStoreService
          .getAccessibilityPreference()
          .catch(() => false);
        if (isMounted) {
          setAccessibilityPreferenceState(localPref);
        }

        const storedRefreshToken = await SecureStoreService.getRefreshToken();
        if (storedRefreshToken) {
          const authData = await AuthApi.refresh(storedRefreshToken);
          const resolvedPref = Boolean(authData.user.accessibilityPreference);
          await preferencesStoreService.setAccessibilityPreference(resolvedPref).catch(() => {});
          if (isMounted) {
            setUser(authData.user);
            setAccessToken(authData.accessToken);
            setAccessibilityPreferenceState(resolvedPref);
            setStatus('AUTHENTICATED');
          }
          await SecureStoreService.setRefreshToken(authData.refreshToken);
        } else {
          if (isMounted) {
            setStatus('UNAUTHENTICATED');
          }
        }
      } catch {
        // Clear stale credentials if refresh failed (revoked or expired)
        await SecureStoreService.clearAllAuthTokens();
        if (isMounted) {
          setUser(null);
          setAccessToken(null);
          setStatus('UNAUTHENTICATED');
        }
      }
    }

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    registerMobileAuthSessionHandlers({
      refreshAccessToken: async () => {
        const storedRefreshToken = await SecureStoreService.getRefreshToken();
        if (!storedRefreshToken) {
          return null;
        }
        const authData = await AuthApi.refresh(storedRefreshToken);
        const resolvedPref = Boolean(authData.user.accessibilityPreference);
        await preferencesStoreService.setAccessibilityPreference(resolvedPref).catch(() => {});
        setUser(authData.user);
        setAccessToken(authData.accessToken);
        setAccessibilityPreferenceState(resolvedPref);
        setStatus('AUTHENTICATED');
        await SecureStoreService.setRefreshToken(authData.refreshToken);
        return authData.accessToken;
      },
      onAuthExpired: () => {
        SecureStoreService.clearAllAuthTokens().catch(() => {});
        setUser(null);
        setAccessToken(null);
        setStatus('UNAUTHENTICATED');
      },
    });

    return () => {
      registerMobileAuthSessionHandlers(null);
    };
  }, []);

  const login = async (dto: LoginUserDto): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const authData = await AuthApi.login(dto);
      const pref = Boolean(authData.user.accessibilityPreference);
      await preferencesStoreService.setAccessibilityPreference(pref).catch(() => {});
      setUser(authData.user);
      setAccessToken(authData.accessToken);
      setAccessibilityPreferenceState(pref);
      setStatus('AUTHENTICATED');
      await SecureStoreService.setRefreshToken(authData.refreshToken);
    } catch (err: unknown) {
      const msg = (err as Error).message || 'Login failed';
      setError(msg);
      setStatus('AUTHENTICATION_ERROR');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (dto: RegisterUserDto) => {
    setIsLoading(true);
    setError(null);
    try {
      return await AuthApi.register(dto);
    } catch (err: unknown) {
      const msg = (err as Error).message || 'Registration failed';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setIsLoading(true);
    try {
      await performLogoutCleanup(accessToken);
    } finally {
      setUser(null);
      setAccessToken(null);
      setStatus('UNAUTHENTICATED');
      setIsLoading(false);
    }
  };

  const refreshProfile = async (): Promise<UserPublicProfile | null> => {
    if (!accessToken) return null;
    setIsLoading(true);
    setError(null);
    try {
      const freshUser = await AuthApi.getMe(accessToken);
      const pref = Boolean(freshUser.accessibilityPreference);
      await preferencesStoreService.setAccessibilityPreference(pref).catch(() => {});
      setUser(freshUser);
      setAccessibilityPreferenceState(pref);
      setStatus('AUTHENTICATED');
      return freshUser;
    } catch (err: unknown) {
      const msg = (err as Error).message || 'Failed to refresh profile';
      setError(msg);
      // If access token expired during getMe, try silent refresh
      try {
        const storedRefreshToken = await SecureStoreService.getRefreshToken();
        if (storedRefreshToken) {
          const authData = await AuthApi.refresh(storedRefreshToken);
          setUser(authData.user);
          setAccessToken(authData.accessToken);
          setStatus('AUTHENTICATED');
          await SecureStoreService.setRefreshToken(authData.refreshToken);
          return authData.user;
        }
      } catch {
        // If silent refresh also fails, clean logout
        await logout();
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const setAccessibilityPreference = async (
    enabled: boolean,
  ): Promise<UserPublicProfile | null> => {
    setAccessibilityPreferenceState(enabled);
    if (user) {
      setUser({ ...user, accessibilityPreference: enabled });
    }
    try {
      const updatedUser = await persistAccessibilityPreference(enabled, accessToken);
      if (updatedUser) {
        setUser(updatedUser);
      }
      return updatedUser;
    } catch {
      return null;
    }
  };

  const clearError = () => setError(null);

  const isInitializing = status === 'INITIALIZING';
  const isAuthenticated = status === 'AUTHENTICATED' && user !== null;

  return (
    <AuthContext.Provider
      value={{
        status,
        isInitializing,
        isAuthenticated,
        user,
        accessToken,
        accessibilityPreference: accessibilityPreferenceState,
        isLoading,
        error,
        login,
        register,
        logout,
        refreshProfile,
        setAccessibilityPreference,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
