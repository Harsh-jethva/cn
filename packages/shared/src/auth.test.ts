import { describe, it, expect } from 'vitest';
import { AuthErrorCode, UserRole } from './index.js';

describe('Shared Auth Types and Errors Test', () => {
  it('should compile and assert AuthErrorCode values', () => {
    expect(AuthErrorCode.INVALID_CREDENTIALS).toBe('INVALID_CREDENTIALS');
    expect(AuthErrorCode.INVALID_EMAIL_DOMAIN).toBe('INVALID_EMAIL_DOMAIN');
    expect(AuthErrorCode.EMAIL_NOT_VERIFIED).toBe('EMAIL_NOT_VERIFIED');
    expect(AuthErrorCode.TOKEN_EXPIRED).toBe('TOKEN_EXPIRED');
    expect(AuthErrorCode.TOKEN_REVOKED_OR_REUSED).toBe('TOKEN_REVOKED_OR_REUSED');
    expect(UserRole.STUDENT).toBe('STUDENT');
  });
});
