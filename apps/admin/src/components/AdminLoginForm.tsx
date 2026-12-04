import React, { useState } from 'react';
import { UserRole, AuthResponseData } from '@campusnav/shared';
import { loginAdminApi } from '../services/auth.api.js';

interface AdminLoginFormProps {
  onLoginSuccess: (authData: AuthResponseData) => void;
  sessionError?: string | null;
}

export const AdminLoginForm: React.FC<AdminLoginFormProps> = ({ onLoginSuccess, sessionError }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(sessionError || null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const authData = await loginAdminApi({
        email: email.trim(),
        password,
      });

      // Verify that the authenticated account has administrative privileges
      if (authData.user.role !== UserRole.ADMIN && authData.user.role !== UserRole.CAMPUS_MANAGER) {
        setErrorMessage(
          'Access denied. Only administrative accounts (System Admin or Campus Manager) may log into this portal.',
        );
        return;
      }

      onLoginSuccess(authData);
    } catch (err: unknown) {
      const msg = (err as Error).message || 'Invalid email or password.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        padding: '2.5rem 2rem',
        maxWidth: '420px',
        margin: '4rem auto',
        backgroundColor: '#FFFFFF',
        borderRadius: '12px',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        border: '1px solid #E2E8F0',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
        <div
          style={{
            display: 'inline-block',
            padding: '6px 14px',
            backgroundColor: '#EFF6FF',
            color: '#1E3A8A',
            fontWeight: '800',
            fontSize: '12px',
            borderRadius: '20px',
            letterSpacing: '0.5px',
            marginBottom: '10px',
            border: '1px solid #BFDBFE',
          }}
        >
          CHARUSAT
        </div>
        <h2
          style={{ margin: '0 0 6px 0', fontSize: '1.5rem', fontWeight: '800', color: '#1E3A8A' }}
        >
          CampusNav Admin
        </h2>
        <p style={{ margin: 0, fontSize: '0.875rem', color: '#64748B' }}>
          CHARUSAT Campus Administration
        </p>
      </div>

      {errorMessage && (
        <div
          style={{
            backgroundColor: '#FEF2F2',
            border: '1px solid #FCA5A5',
            color: '#991B1B',
            padding: '0.75rem 1rem',
            borderRadius: '6px',
            fontSize: '0.875rem',
            marginBottom: '1.25rem',
            lineHeight: 1.4,
          }}
          data-testid="admin-login-error"
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '1.25rem' }}>
          <label
            htmlFor="admin-email"
            style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: '600',
              color: '#334155',
              marginBottom: '0.375rem',
            }}
          >
            Email
          </label>
          <input
            id="admin-email"
            type="email"
            placeholder="admin@charusat.edu.in"
            value={email}
            onChange={(e) => {
              setErrorMessage(null);
              setEmail(e.target.value);
            }}
            style={{
              width: '100%',
              padding: '0.625rem 0.75rem',
              borderRadius: '6px',
              border: '1px solid #CBD5E1',
              fontSize: '0.9375rem',
              outline: 'none',
              boxSizing: 'border-box',
            }}
            disabled={isLoading}
            data-testid="admin-email-input"
            autoCapitalize="none"
            autoComplete="email"
            required
          />
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label
            htmlFor="admin-password"
            style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: '600',
              color: '#334155',
              marginBottom: '0.375rem',
            }}
          >
            Password
          </label>
          <input
            id="admin-password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => {
              setErrorMessage(null);
              setPassword(e.target.value);
            }}
            style={{
              width: '100%',
              padding: '0.625rem 0.75rem',
              borderRadius: '6px',
              border: '1px solid #CBD5E1',
              fontSize: '0.9375rem',
              outline: 'none',
              boxSizing: 'border-box',
            }}
            disabled={isLoading}
            data-testid="admin-password-input"
            autoComplete="current-password"
            required
          />
        </div>

        <button
          type="submit"
          style={{
            width: '100%',
            padding: '0.75rem',
            backgroundColor: isLoading ? '#94A3B8' : '#1E3A8A',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '6px',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            fontWeight: '700',
            fontSize: '0.9375rem',
            transition: 'background-color 0.15s ease',
          }}
          disabled={isLoading}
          data-testid="admin-signin-btn"
        >
          {isLoading ? 'Signing In...' : 'Sign In'}
        </button>
      </form>

      <div
        style={{
          marginTop: '1.75rem',
          paddingTop: '1rem',
          borderTop: '1px solid #F1F5F9',
          textAlign: 'center',
          fontSize: '0.75rem',
          color: '#94A3B8',
        }}
      >
        Authorized CHARUSAT administrative personnel only.
      </div>
    </div>
  );
};
