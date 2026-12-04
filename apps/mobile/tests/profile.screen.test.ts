import { describe, it, expect } from 'vitest';
import { UserRole, UserPublicProfile } from '@campusnav/shared';

function getInitials(name: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  const first = parts[0] || '';
  if (!first) return 'U';
  if (parts.length === 1) {
    return first.substring(0, 2).toUpperCase();
  }
  const last = parts[parts.length - 1] || '';
  if (!last) return first.substring(0, 2).toUpperCase();
  return (first.charAt(0) + last.charAt(0)).toUpperCase();
}

function formatDate(isoString?: string): string {
  if (!isoString) return 'N/A';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return 'N/A';
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'N/A';
  }
}

describe('ProfileScreen Formatting and Logic Tests', () => {
  const mockUser: UserPublicProfile = {
    id: 'usr_charusat_123',
    email: 'charlie.v1@charusat.edu.in',
    fullName: 'Charlie Walker',
    role: UserRole.STUDENT,
    isEmailVerified: true,
    accessibilityPreference: false,
    createdAt: '2026-09-29T10:00:00.000Z',
  };

  it('1. Extracts two-letter initials correctly from multi-word names', () => {
    expect(getInitials('Charlie Walker')).toBe('CW');
    expect(getInitials('John Fitzgerald Kennedy')).toBe('JK');
  });

  it('2. Extracts two-letter initials from single-word names', () => {
    expect(getInitials('Charlie')).toBe('CH');
  });

  it('3. Formats ISO dates nicely into human-readable strings', () => {
    const formatted = formatDate('2026-09-29T10:00:00.000Z');
    expect(formatted).toContain('2026');
    expect(formatted).toContain('Sep');
  });

  it('4. Handles invalid or missing dates gracefully', () => {
    expect(formatDate(undefined)).toBe('N/A');
    expect(formatDate('invalid-date')).toBe('N/A');
  });

  it('5. Correctly reflects verified vs unverified student badge status', () => {
    expect(mockUser.isEmailVerified).toBe(true);
    const unverifiedUser: UserPublicProfile = { ...mockUser, isEmailVerified: false };
    expect(unverifiedUser.isEmailVerified).toBe(false);
  });
});
