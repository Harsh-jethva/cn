import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcryptjs from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { config } from '../src/config/index.js';
import { UserModel } from '../src/models/user.model.js';
import { RefreshTokenModel } from '../src/models/refresh-token.model.js';
import { UserRole, AuthErrorCode } from '@campusnav/shared';
import { signAccessToken } from '../src/utils/jwt.utils.js';

describe('Admin Authentication & Role Authorization Acceptance Tests', { timeout: 30000 }, () => {
  let mongoServer: MongoMemoryServer;
  const app = createApp();

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await UserModel.deleteMany({});
    await RefreshTokenModel.deleteMany({});
  });

  it('1. Provisioned ADMIN account can authenticate via POST /api/v1/auth/login and receive ADMIN role', async () => {
    const passwordHash = await bcryptjs.hash('AdminSecret123!', 12);
    await UserModel.create({
      email: 'sysadmin@charusat.edu.in',
      passwordHash,
      fullName: 'CHARUSAT System Administrator',
      role: UserRole.ADMIN,
      isEmailVerified: true,
    });

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'sysadmin@charusat.edu.in',
      password: 'AdminSecret123!',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe(UserRole.ADMIN);
    expect(res.body.data.user.email).toBe('sysadmin@charusat.edu.in');
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();
  });

  it('2. ADMIN can access GET /api/v1/admin/dashboard successfully (200 OK)', async () => {
    const adminToken = signAccessToken({
      userId: 'admin-user-001',
      email: 'sysadmin@charusat.edu.in',
      role: UserRole.ADMIN,
      isEmailVerified: true,
    });

    const res = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.message).toBe('Admin authorization verified successfully.');
    expect(res.body.data.user.role).toBe(UserRole.ADMIN);
  });

  it('3. STUDENT is strictly rejected from GET /api/v1/admin/dashboard (403 Forbidden)', async () => {
    const studentToken = signAccessToken({
      userId: 'student-user-001',
      email: 'student@charusat.edu.in',
      role: UserRole.STUDENT,
      isEmailVerified: true,
    });

    const res = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe(AuthErrorCode.FORBIDDEN);
  });

  it('4. CAMPUS_MANAGER is strictly rejected from GET /api/v1/admin/dashboard (403 Forbidden)', async () => {
    const managerToken = signAccessToken({
      userId: 'manager-user-001',
      email: 'manager@charusat.edu.in',
      role: UserRole.CAMPUS_MANAGER,
      isEmailVerified: true,
    });

    const res = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe(AuthErrorCode.FORBIDDEN);
  });

  it('5. CAMPUS_SURVEYOR is strictly rejected from GET /api/v1/admin/dashboard (403 Forbidden)', async () => {
    const surveyorToken = signAccessToken({
      userId: 'surveyor-user-001',
      email: 'surveyor@charusat.edu.in',
      role: UserRole.CAMPUS_SURVEYOR,
      isEmailVerified: true,
    });

    const res = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${surveyorToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe(AuthErrorCode.FORBIDDEN);
  });

  it('6. Unauthenticated request to /admin/dashboard returns 401 Unauthorized', async () => {
    const res = await request(app).get('/api/v1/admin/dashboard');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe(AuthErrorCode.UNAUTHORIZED);
  });

  it('7. Public registration cannot create ADMIN even if role parameter is supplied', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'attacker@charusat.edu.in',
      password: 'Password123!',
      fullName: 'Role Injection Attempt',
      role: 'ADMIN',
    });

    expect(res.status).toBe(201);
    const createdUser = await UserModel.findOne({ email: 'attacker@charusat.edu.in' });
    expect(createdUser).not.toBeNull();
    expect(createdUser?.role).toBe(UserRole.STUDENT); // Role injection impossible
  });

  it('8. Invalid admin password returns 401 Unauthorized with generic message', async () => {
    const passwordHash = await bcryptjs.hash('AdminSecret123!', 12);
    await UserModel.create({
      email: 'sysadmin2@charusat.edu.in',
      passwordHash,
      fullName: 'Admin User 2',
      role: UserRole.ADMIN,
      isEmailVerified: true,
    });

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'sysadmin2@charusat.edu.in',
      password: 'WrongPassword!',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password.');
    expect(res.body.error.code).toBe(AuthErrorCode.INVALID_CREDENTIALS);
  });

  it('9. Admin session refresh and logout lifecycle', async () => {
    const passwordHash = await bcryptjs.hash('AdminSecret123!', 12);
    await UserModel.create({
      email: 'sysadmin3@charusat.edu.in',
      passwordHash,
      fullName: 'Admin User 3',
      role: UserRole.ADMIN,
      isEmailVerified: true,
    });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'sysadmin3@charusat.edu.in',
      password: 'AdminSecret123!',
    });
    expect(loginRes.status).toBe(200);
    const { accessToken, refreshToken } = loginRes.body.data;

    // Refresh token rotation
    const refreshRes = await request(app).post('/api/v1/auth/refresh').send({ refreshToken });
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.user.role).toBe(UserRole.ADMIN);
    const newRefreshToken = refreshRes.body.data.refreshToken;

    // Logout
    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ refreshToken: newRefreshToken });
    expect(logoutRes.status).toBe(200);

    // Reuse after logout fails
    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: newRefreshToken });
    expect(reuseRes.status).toBe(401);
  });
});
