import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

describe('Auth Screens Source Code Audit & Instant Registration Verification', () => {
  const registerPath = path.resolve(__dirname, '../src/screens/RegisterScreen.tsx');
  const verifyPath = path.resolve(__dirname, '../src/screens/VerifyEmailScreen.tsx');
  const profilePath = path.resolve(__dirname, '../src/screens/ProfileScreen.tsx');
  const authApiPath = path.resolve(__dirname, '../src/services/auth.api.ts');
  const authContextPath = path.resolve(__dirname, '../src/state/auth.context.tsx');

  const registerContent = readFileSync(registerPath, 'utf-8');
  const profileContent = readFileSync(profilePath, 'utf-8');
  const authApiContent = readFileSync(authApiPath, 'utf-8');
  const authContextContent = readFileSync(authContextPath, 'utf-8');

  it('1. RegisterScreen has no email verification requirements and shows instant readiness', () => {
    expect(registerContent).not.toMatch(/6-digit/i);
    expect(registerContent).not.toMatch(/\bOTP\b/i);
    expect(registerContent).not.toMatch(/verification code/i);
    expect(registerContent).not.toContain('Check your email to verify your account');
    expect(registerContent).not.toContain('Check Email Verification');
    expect(registerContent).toContain('Account created successfully.');
    expect(registerContent).toContain('Your CHARUSAT student account is ready.');
    expect(registerContent).toContain('Log In');
  });

  it('2. VerifyEmailScreen has been completely removed from the project', () => {
    expect(existsSync(verifyPath)).toBe(false);
  });

  it('3. ProfileScreen does not display Email Not Verified badge', () => {
    expect(profileContent).not.toContain('Email Not Verified');
    expect(profileContent).not.toContain('profile-verification-badge');
  });

  it('4. AuthApi does not export obsolete email verification methods', () => {
    expect(authApiContent).not.toContain('verifyEmail');
    expect(authApiContent).not.toContain('checkVerificationStatus');
    expect(authApiContent).not.toContain('resendVerification');
  });

  it('5. AuthContext does not export obsolete email verification methods', () => {
    expect(authContextContent).not.toContain('verifyEmail');
    expect(authContextContent).not.toContain('checkVerificationStatus');
    expect(authContextContent).not.toContain('resendVerification');
  });
});
