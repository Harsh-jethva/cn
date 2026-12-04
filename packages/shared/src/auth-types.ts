import { UserRole } from './enums.js';

export enum AuthErrorCode {
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  INVALID_EMAIL_DOMAIN = 'INVALID_EMAIL_DOMAIN',
  EMAIL_NOT_VERIFIED = 'EMAIL_NOT_VERIFIED',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  INVALID_TOKEN = 'INVALID_TOKEN',
  TOKEN_REVOKED_OR_REUSED = 'TOKEN_REVOKED_OR_REUSED',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  TOO_MANY_REQUESTS = 'TOO_MANY_REQUESTS',
  NOT_FOUND = 'NOT_FOUND',
  UNVERIFIED_DATA_REJECTED = 'UNVERIFIED_DATA_REJECTED',
  INVALID_ORIGIN = 'INVALID_ORIGIN',
  INVALID_DESTINATION = 'INVALID_DESTINATION',
  NO_ROUTE_FOUND = 'NO_ROUTE_FOUND',
  NO_ACCESSIBLE_ROUTE_FOUND = 'NO_ACCESSIBLE_ROUTE_FOUND',
}

export interface UserPublicProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isEmailVerified: boolean;
  accessibilityPreference: boolean;
  createdAt: string;
}

export interface AuthResponseData {
  accessToken: string;
  refreshToken: string;
  user: UserPublicProfile;
}

export interface DecodedAccessToken {
  userId: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
  iat: number;
  exp: number;
}
