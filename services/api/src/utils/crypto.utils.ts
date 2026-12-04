import crypto from 'node:crypto';

/**
 * Computes a deterministic SHA-256 hash of a string (e.g., raw verification token or refresh token).
 * Plaintext tokens are never stored in the database.
 */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Generates a cryptographically secure random token string using CSPRNG bytes.
 */
export function generateRandomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Generates a unique family ID string for refresh token rotation chains.
 */
export function generateFamilyId(): string {
  return crypto.randomUUID();
}

/**
 * Performs constant-time string comparison to prevent timing attacks.
 */
export function timingSafeEqualStrings(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

/**
 * Encrypts a sensitive string (e.g., OAuth refresh token) using AES-256-GCM.
 * Output format: iv:authTag:ciphertext (in hex).
 */
export function encryptToken(token: string, secret: string): string {
  const key = crypto.createHash('sha256').update(secret).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypts a sensitive string (e.g., OAuth refresh token) previously encrypted with AES-256-GCM.
 */
export function decryptToken(encryptedText: string, secret: string): string {
  const parts = encryptedText.split(':');
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    throw new Error('Invalid encrypted token format');
  }
  const ivHex = parts[0];
  const tagHex = parts[1];
  const cipherHex = parts[2];
  const key = crypto.createHash('sha256').update(secret).digest();
  const iv = Buffer.from(ivHex, 'hex');
  const tag = Buffer.from(tagHex, 'hex');
  const ciphertext = Buffer.from(cipherHex, 'hex');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

export interface OAuthStatePayload {
  userId: string;
  nonce: string;
  issuedAt: number;
}

/**
 * Generates an HMAC-SHA256 signed, expiring OAuth state token to protect against CSRF.
 */
export function createOAuthState(userId: string, secret: string): string {
  const payload: OAuthStatePayload = {
    userId,
    nonce: generateRandomToken(16),
    issuedAt: Date.now(),
  };
  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(payloadBase64).digest('hex');
  return `${payloadBase64}.${signature}`;
}

export interface OAuthStateVerificationResult {
  valid: boolean;
  payload?: OAuthStatePayload;
  reason?: string;
}

/**
 * Verifies an HMAC-SHA256 signed OAuth state token and checks expiration with detailed sanitized reason.
 */
export function verifyOAuthStateWithReason(
  state: string,
  secret: string,
  maxAgeMs = 10 * 60 * 1000,
): OAuthStateVerificationResult {
  if (!state || typeof state !== 'string') {
    return { valid: false, reason: 'missing_or_not_string' };
  }
  const dotIndex = state.indexOf('.');
  if (dotIndex === -1) {
    return { valid: false, reason: 'missing_dot_delimiter' };
  }

  const payloadBase64 = state.slice(0, dotIndex);
  const signature = state.slice(dotIndex + 1);

  const expectedSignature = crypto.createHmac('sha256', secret).update(payloadBase64).digest('hex');
  if (!timingSafeEqualStrings(signature, expectedSignature)) {
    return { valid: false, reason: 'hmac_signature_mismatch' };
  }

  try {
    const jsonStr = Buffer.from(payloadBase64, 'base64url').toString('utf8');
    const payload = JSON.parse(jsonStr) as OAuthStatePayload;
    if (!payload.userId || !payload.issuedAt) {
      return { valid: false, reason: 'missing_userId_or_issuedAt_in_payload' };
    }
    const now = Date.now();
    if (now - payload.issuedAt > maxAgeMs) {
      return {
        valid: false,
        reason: `state_expired (age: ${Math.round((now - payload.issuedAt) / 1000)}s, max: ${Math.round(maxAgeMs / 1000)}s)`,
      };
    }
    if (now < payload.issuedAt - 60000) {
      return { valid: false, reason: 'state_from_future' };
    }
    return { valid: true, payload };
  } catch (err: unknown) {
    return {
      valid: false,
      reason: `payload_parse_error: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

/**
 * Verifies an HMAC-SHA256 signed OAuth state token and checks expiration.
 */
export function verifyOAuthState(
  state: string,
  secret: string,
  maxAgeMs = 10 * 60 * 1000,
): OAuthStatePayload | null {
  return verifyOAuthStateWithReason(state, secret, maxAgeMs).payload ?? null;
}

