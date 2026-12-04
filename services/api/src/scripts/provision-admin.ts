import crypto from 'node:crypto';
import readline from 'node:readline/promises';
import bcryptjs from 'bcryptjs';
import { UserRole } from '@campusnav/shared';
import { UserModel } from '../models/user.model.js';
import { RefreshTokenModel } from '../models/refresh-token.model.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

const DEPRECATED_DEFAULT_PASSWORD_SHA256 =
  '83fcd3f7129b081faeb043dc07262e63fea599da4be6869a7a1780f7084a15b4';

export interface ProvisionAdminOptions {
  email?: string;
  password?: string;
  fullName?: string;
}

export interface ProvisionAdminResult {
  status: 'created' | 'already_exists' | 'updated' | 'conflict';
  email: string;
  role: string;
  isEmailVerified: boolean;
  message: string;
}

async function promptForCredentials(missingEmail: boolean, missingPassword: boolean): Promise<{
  email?: string;
  password?: string;
}> {
  if (!process.stdin.isTTY) {
    return {};
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const out: { email?: string; password?: string } = {};
    if (missingEmail) {
      out.email = (await rl.question('Enter ADMIN_EMAIL: ')).trim();
    }
    if (missingPassword) {
      out.password = (await rl.question('Enter ADMIN_PASSWORD (min 12 chars): ')).trim();
    }
    return out;
  } finally {
    rl.close();
  }
}

/**
 * Provisions or updates an Administrator Account.
 * Security rules:
 * - Requires ADMIN_EMAIL and ADMIN_PASSWORD from env, options, or interactive TTY prompt.
 * - No default email or password.
 * - Rejects passwords shorter than 12 characters or matching the deprecated default password.
 * - Never logs or prints plaintext passwords.
 */
export async function provisionAdmin(
  options?: ProvisionAdminOptions,
): Promise<ProvisionAdminResult> {
  let rawEmail = (options?.email || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  let rawPassword = options?.password || process.env.ADMIN_PASSWORD || '';
  const fullName = (options?.fullName || process.env.ADMIN_NAME || 'CHARUSAT Admin').trim();

  if (!rawEmail || !rawPassword) {
    const prompted = await promptForCredentials(!rawEmail, !rawPassword);
    if (!rawEmail && prompted.email) {
      rawEmail = prompted.email.trim().toLowerCase();
    }
    if (!rawPassword && prompted.password) {
      rawPassword = prompted.password;
    }
  }

  if (!rawEmail) {
    throw new Error('ADMIN_EMAIL is required (set ADMIN_EMAIL env var or run interactively).');
  }
  if (!rawPassword) {
    throw new Error('ADMIN_PASSWORD is required (set ADMIN_PASSWORD env var or run interactively).');
  }
  if (rawPassword.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters long.');
  }
  const sha256 = crypto.createHash('sha256').update(rawPassword).digest('hex');
  if (sha256 === DEPRECATED_DEFAULT_PASSWORD_SHA256) {
    throw new Error('ADMIN_PASSWORD cannot use the deprecated default password.');
  }

  const email = rawEmail;
  const password = rawPassword;

  logger.info(`[Admin Provisioning] Checking existence for admin account: ${email}`);

  const existingUser = await UserModel.findOne({ email });

  if (existingUser) {
    if (existingUser.role !== UserRole.ADMIN) {
      const msg = `Account conflict: ${email} already exists with non-admin role '${existingUser.role}'. Halting to prevent unintended role escalation or data corruption.`;
      logger.error(`[Admin Provisioning] ${msg}`);
      return {
        status: 'conflict',
        email: existingUser.email,
        role: existingUser.role,
        isEmailVerified: existingUser.isEmailVerified,
        message: msg,
      };
    }

    const isCurrentPasswordValid = await bcryptjs.compare(password, existingUser.passwordHash);
    if (isCurrentPasswordValid && existingUser.isEmailVerified) {
      const msg = `Admin account ${email} already exists with role ADMIN and verified email status.`;
      logger.info(`[Admin Provisioning] ${msg}`);
      return {
        status: 'already_exists',
        email: existingUser.email,
        role: existingUser.role,
        isEmailVerified: existingUser.isEmailVerified,
        message: msg,
      };
    }

    const passwordHash = await bcryptjs.hash(password, 12);
    existingUser.passwordHash = passwordHash;
    existingUser.fullName = fullName;
    existingUser.isEmailVerified = true;
    await existingUser.save();

    await RefreshTokenModel.updateMany(
      { userId: existingUser._id, isRevoked: false },
      { $set: { isRevoked: true, revokedAt: new Date() } },
    );

    const msg = `Admin account ${email} password and verified status updated successfully.`;
    logger.info(`[Admin Provisioning] ${msg}`);
    return {
      status: 'updated',
      email: existingUser.email,
      role: existingUser.role,
      isEmailVerified: existingUser.isEmailVerified,
      message: msg,
    };
  }

  const passwordHash = await bcryptjs.hash(password, 12);
  const newUser = await UserModel.create({
    email,
    passwordHash,
    fullName,
    role: UserRole.ADMIN,
    isEmailVerified: true,
    accessibilityPreference: false,
  });

  const msg = `ADMIN account ${newUser.email} successfully provisioned with role ADMIN.`;
  logger.info(`[Admin Provisioning] ${msg}`);
  return {
    status: 'created',
    email: newUser.email,
    role: newUser.role,
    isEmailVerified: newUser.isEmailVerified,
    message: msg,
  };
}

// Direct execution entrypoint
async function run(): Promise<void> {
  try {
    await connectDatabase(config.MONGO_URI);
    const result = await provisionAdmin();
    logger.info(`[PROVISION_RESULT] ${JSON.stringify(result, null, 2)}`);
    await disconnectDatabase();
    if (result.status === 'conflict') {
      process.exit(1);
    }
    process.exit(0);
  } catch (error) {
    logger.error('[Admin Provisioning] Fatal error during provisioning:', error);
    try {
      await disconnectDatabase();
    } catch {
      // ignore
    }
    process.exit(1);
  }
}

if (
  process.argv[1]?.endsWith('provision-admin.ts') ||
  process.argv[1]?.endsWith('provision-admin.js')
) {
  run();
}
