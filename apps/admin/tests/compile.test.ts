import { describe, it, expect } from 'vitest';
import { UserRole, LocationVerificationStatus } from '@campusnav/shared';

describe('Admin App Compilation Test', () => {
  it('should compile and reference shared types in admin package', () => {
    expect(UserRole.ADMIN).toBe('ADMIN');
    expect(LocationVerificationStatus.VERIFIED).toBe('VERIFIED');
  });
});
