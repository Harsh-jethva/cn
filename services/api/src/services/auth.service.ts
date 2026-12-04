import bcryptjs from 'bcryptjs';
import { config } from '../config/index.js';
import { UserModel, IUser } from '../models/user.model.js';
import { RefreshTokenModel } from '../models/refresh-token.model.js';
import { generateFamilyId, generateRandomToken, hashToken } from '../utils/crypto.utils.js';
import { signAccessToken } from '../utils/jwt.utils.js';
import {
  RegisterUserDto,
  LoginUserDto,
  UserPublicProfile,
  AuthResponseData,
  UserRole,
  AuthErrorCode,
} from '@campusnav/shared';
import { CustomError } from '../middlewares/error.middleware.js';

export function toUserPublicProfile(user: IUser): UserPublicProfile {
  return {
    id: user._id.toString(),
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    accessibilityPreference: user.accessibilityPreference,
    createdAt: user.createdAt.toISOString(),
  };
}

export class AuthService {
  /**
   * Register a new CHARUSAT student account and send a verification link email.
   * Public registration creates STUDENT accounts only.
   */
  public static async register(dto: RegisterUserDto): Promise<{ message: string }> {
    const email = dto.email.trim().toLowerCase();
    const domain = email.split('@')[1];

    // Validate email domain against configuration-driven ALLOWED_EMAIL_DOMAINS
    const allowedDomains = config.ALLOWED_EMAIL_DOMAINS.split(',').map((d) =>
      d.trim().toLowerCase(),
    );
    if (!domain || !allowedDomains.includes(domain)) {
      const err: CustomError = new Error(
        'Email domain is not authorized for student registration.',
      );
      err.statusCode = 400;
      err.code = AuthErrorCode.INVALID_EMAIL_DOMAIN;
      throw err;
    }

    // Check if user already exists
    const existingUser = await UserModel.findOne({ email });
    if (existingUser) {
      // Prevent account enumeration by returning generic response
      return {
        message: 'Account created successfully. Your CHARUSAT student account is ready.',
      };
    }

    // Hash password with bcryptjs
    const passwordHash = await bcryptjs.hash(dto.password, 12);

    // Create User record strictly as STUDENT role with instant verification
    await UserModel.create({
      email,
      passwordHash,
      fullName: dto.fullName.trim(),
      role: UserRole.STUDENT,
      isEmailVerified: true,
      accessibilityPreference: dto.accessibilityPreference ?? false,
    });

    return {
      message: 'Account created successfully. Your CHARUSAT student account is ready.',
    };
  }

  /**
   * Authenticate user credentials and return Access Token + Refresh Token.
   */
  public static async login(dto: LoginUserDto): Promise<AuthResponseData> {
    const email = dto.email.trim().toLowerCase();

    // Find user by email
    const user = await UserModel.findOne({ email });
    if (!user) {
      const err: CustomError = new Error('Invalid email or password.');
      err.statusCode = 401;
      err.code = AuthErrorCode.INVALID_CREDENTIALS;
      throw err;
    }

    // Verify password hash
    const isPasswordValid = await bcryptjs.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      const err: CustomError = new Error('Invalid email or password.');
      err.statusCode = 401;
      err.code = AuthErrorCode.INVALID_CREDENTIALS;
      throw err;
    }

    // Issue short-lived Access Token (JWT 15m)
    const accessToken = signAccessToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    });

    // Issue cryptographically random Refresh Token (7 days) with familyId
    const rawRefreshToken = generateRandomToken(32);
    const refreshTokenHash = hashToken(rawRefreshToken);
    const familyId = generateFamilyId();
    const refreshDays = config.REFRESH_TOKEN_EXPIRES_IN_DAYS || 7;
    const expiresAt = new Date(Date.now() + refreshDays * 24 * 3600 * 1000);

    await RefreshTokenModel.create({
      userId: user._id,
      familyId,
      tokenHash: refreshTokenHash,
      isRevoked: false,
      expiresAt,
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      user: toUserPublicProfile(user),
    };
  }

  /**
   * Rotate a Refresh Token and issue a new Access/Refresh token pair.
   * Includes Reuse Detection & Token Family Compromise Revocation.
   */
  public static async refresh(rawRefreshToken: string): Promise<AuthResponseData> {
    const inputTokenHash = hashToken(rawRefreshToken);

    const tokenRecord = await RefreshTokenModel.findOne({ tokenHash: inputTokenHash });

    if (!tokenRecord) {
      const err: CustomError = new Error('Invalid refresh token.');
      err.statusCode = 401;
      err.code = AuthErrorCode.INVALID_TOKEN;
      throw err;
    }

    // REUSE DETECTION: If token is revoked or expired, revoke ALL tokens in family!
    if (tokenRecord.isRevoked || tokenRecord.expiresAt < new Date()) {
      await RefreshTokenModel.updateMany(
        { familyId: tokenRecord.familyId },
        { isRevoked: true, revokedAt: new Date() },
      );

      const err: CustomError = new Error('Refresh token revoked or compromised.');
      err.statusCode = 401;
      err.code = AuthErrorCode.TOKEN_REVOKED_OR_REUSED;
      throw err;
    }

    // Revoke current token (Rotation)
    const newRawRefreshToken = generateRandomToken(32);
    const newTokenHash = hashToken(newRawRefreshToken);

    tokenRecord.isRevoked = true;
    tokenRecord.revokedAt = new Date();
    tokenRecord.replacedByTokenHash = newTokenHash;
    await tokenRecord.save();

    // Issue new Refresh Token in same familyId
    const refreshDays = config.REFRESH_TOKEN_EXPIRES_IN_DAYS || 7;
    const expiresAt = new Date(Date.now() + refreshDays * 24 * 3600 * 1000);
    await RefreshTokenModel.create({
      userId: tokenRecord.userId,
      familyId: tokenRecord.familyId,
      tokenHash: newTokenHash,
      isRevoked: false,
      expiresAt,
    });

    // Fetch user
    const user = await UserModel.findById(tokenRecord.userId);
    if (!user) {
      const err: CustomError = new Error('User not found.');
      err.statusCode = 401;
      err.code = AuthErrorCode.UNAUTHORIZED;
      throw err;
    }

    // Sign new Access Token
    const accessToken = signAccessToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    });

    return {
      accessToken,
      refreshToken: newRawRefreshToken,
      user: toUserPublicProfile(user),
    };
  }

  /**
   * Logout user session by revoking the specified refresh token.
   */
  public static async logout(rawRefreshToken: string): Promise<{ message: string }> {
    const tokenHash = hashToken(rawRefreshToken);
    await RefreshTokenModel.findOneAndUpdate(
      { tokenHash },
      { isRevoked: true, revokedAt: new Date() },
    );
    return { message: 'Logged out successfully.' };
  }

  /**
   * Fetches full public profile for an authenticated user ID.
   */
  public static async getProfile(userId: string): Promise<UserPublicProfile | null> {
    const user = await UserModel.findById(userId);
    return user ? toUserPublicProfile(user) : null;
  }

  /**
   * Persists user accessibility routing preference.
   */
  public static async updatePreferences(
    userId: string,
    accessibilityPreference: boolean,
  ): Promise<UserPublicProfile> {
    const user = await UserModel.findByIdAndUpdate(
      userId,
      { accessibilityPreference },
      { new: true },
    );
    if (!user) {
      const err: CustomError = new Error('User not found.');
      err.statusCode = 404;
      err.code = AuthErrorCode.NOT_FOUND;
      throw err;
    }
    return toUserPublicProfile(user);
  }
}
