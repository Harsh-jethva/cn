import React from 'react';
import { UserRole } from '@campusnav/shared';

interface LayoutProps {
  userRole: UserRole | null;
  activeTab?: 'dashboard' | 'events' | 'directory';
  onSelectTab?: (tab: 'dashboard' | 'events' | 'directory') => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  userRole,
  activeTab = 'dashboard',
  onSelectTab,
  onLogout,
  children,
}) => {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#F8FAFC',
      }}
    >
      <header
        style={{
          backgroundColor: '#1E3A8A',
          color: '#FFFFFF',
          padding: '1rem 2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
          <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '800' }}>
            CampusNav Admin Portal (CHARUSAT)
          </h1>
          {userRole && onSelectTab && (
            <nav style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => onSelectTab('dashboard')}
                style={{
                  background: activeTab === 'dashboard' ? '#1E40AF' : 'transparent',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  fontWeight: activeTab === 'dashboard' ? '700' : '500',
                  cursor: 'pointer',
                }}
                data-testid="nav-dashboard-btn"
              >
                Governance Dashboard
              </button>
              <button
                onClick={() => onSelectTab('directory')}
                style={{
                  background: activeTab === 'directory' ? '#1E40AF' : 'transparent',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  fontWeight: activeTab === 'directory' ? '700' : '500',
                  cursor: 'pointer',
                }}
                data-testid="nav-directory-btn"
              >
                Facilities Directory
              </button>
              <button
                onClick={() => onSelectTab('events')}
                style={{
                  background: activeTab === 'events' ? '#1E40AF' : 'transparent',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  fontWeight: activeTab === 'events' ? '700' : '500',
                  cursor: 'pointer',
                }}
                data-testid="nav-events-btn"
              >
                Events Manager
              </button>
            </nav>
          )}
        </div>

        {userRole && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontSize: '0.875rem' }}>
              Role: <strong>{userRole}</strong>
            </span>
            <button
              onClick={onLogout}
              style={{
                backgroundColor: '#DC2626',
                color: '#FFF',
                border: 'none',
                padding: '0.4rem 0.8rem',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: '600',
              }}
              data-testid="admin-logout-btn"
            >
              Logout
            </button>
          </div>
        )}
      </header>
      <main
        style={{
          flex: 1,
          padding: '2rem',
          maxWidth: '1200px',
          width: '100%',
          margin: '0 auto',
          boxSizing: 'border-box',
        }}
      >
        {children}
      </main>
      <footer
        style={{
          padding: '1rem',
          textAlign: 'center',
          backgroundColor: '#E2E8F0',
          color: '#64748B',
          fontSize: '0.875rem',
          borderTop: '1px solid #CBD5E1',
        }}
      >
        CHARUSAT Campus Navigation Governance & Cartography System &copy; 2026
      </footer>
    </div>
  );
};
