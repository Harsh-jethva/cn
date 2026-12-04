import React, { useState, useEffect } from 'react';
import { UserRole, AuthResponseData, UserPublicProfile } from '@campusnav/shared';
import { Layout } from './components/Layout.js';
import { AdminLoginForm } from './components/AdminLoginForm.js';
import { DashboardPlaceholder } from './pages/DashboardPlaceholder.js';
import { EventManager } from './pages/EventManager.js';
import { DirectoryManager } from './pages/DirectoryManager.js';
import { refreshAdminSessionApi, logoutAdminApi } from './services/auth.api.js';
import { registerAdminSessionHandlers } from './services/admin-http.js';

export const App: React.FC = () => {
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [authToken, setAuthToken] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<UserPublicProfile | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'events' | 'directory'>('dashboard');
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  useEffect(() => {
    registerAdminSessionHandlers({
      refreshSession: refreshAdminSessionApi,
      onSessionRefreshed: (authData) => {
        if (
          authData.user.role === UserRole.ADMIN ||
          authData.user.role === UserRole.CAMPUS_MANAGER
        ) {
          setUserRole(authData.user.role);
          setAuthToken(authData.accessToken);
          setCurrentUser(authData.user);
        } else {
          setUserRole(null);
          setAuthToken('');
          setCurrentUser(null);
          setSessionError('Access denied. Administrator privileges required.');
        }
      },
      onSessionExpired: () => {
        setUserRole(null);
        setAuthToken('');
        setCurrentUser(null);
        setSessionError('Session expired. Please log in again.');
      },
    });
    return () => registerAdminSessionHandlers(null);
  }, []);

  // Automatic session restoration on initial mount / browser refresh
  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        const authData = await refreshAdminSessionApi();
        if (isMounted) {
          if (
            authData.user.role === UserRole.ADMIN ||
            authData.user.role === UserRole.CAMPUS_MANAGER
          ) {
            setUserRole(authData.user.role);
            setAuthToken(authData.accessToken);
            setCurrentUser(authData.user);
          } else {
            // Reject non-administrative role
            setUserRole(null);
            setAuthToken('');
            setCurrentUser(null);
            setSessionError('Access denied. Administrator privileges required.');
          }
        }
      } catch {
        // Normal state when unauthenticated or after explicit logout
        if (isMounted) {
          setUserRole(null);
          setAuthToken('');
          setCurrentUser(null);
        }
      } finally {
        if (isMounted) {
          setIsInitializing(false);
        }
      }
    }

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleLoginSuccess = (authData: AuthResponseData) => {
    setUserRole(authData.user.role);
    setAuthToken(authData.accessToken);
    setCurrentUser(authData.user);
    setSessionError(null);
    setActiveTab('dashboard');
  };

  const handleLogout = async () => {
    try {
      await logoutAdminApi(authToken || undefined);
    } catch {
      // Clean up client state regardless of server response
    } finally {
      setUserRole(null);
      setAuthToken('');
      setCurrentUser(null);
      setActiveTab('dashboard');
    }
  };

  if (isInitializing) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#F8FAFC',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}
        data-testid="admin-session-loading"
      >
        <div
          style={{
            width: '40px',
            height: '40px',
            border: '4px solid #E2E8F0',
            borderTop: '4px solid #1E3A8A',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            marginBottom: '1rem',
          }}
        />
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        <div style={{ color: '#1E3A8A', fontWeight: '700', fontSize: '1.1rem' }}>
          CampusNav Admin
        </div>
        <div style={{ color: '#64748B', fontSize: '0.875rem', marginTop: '0.25rem' }}>
          Verifying administrator session...
        </div>
      </div>
    );
  }

  return (
    <Layout
      userRole={userRole}
      activeTab={activeTab}
      onSelectTab={(tab) => setActiveTab(tab)}
      onLogout={handleLogout}
    >
      {userRole && currentUser ? (
        activeTab === 'dashboard' ? (
          <DashboardPlaceholder authToken={authToken} onSelectTab={setActiveTab} />
        ) : activeTab === 'directory' ? (
          <DirectoryManager authToken={authToken} />
        ) : (
          <EventManager authToken={authToken} />
        )
      ) : (
        <AdminLoginForm onLoginSuccess={handleLoginSuccess} sessionError={sessionError} />
      )}
    </Layout>
  );
};
