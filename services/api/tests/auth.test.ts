import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { config } from '../src/config/index.js';
import { UserModel } from '../src/models/user.model.js';
import { RefreshTokenModel } from '../src/models/refresh-token.model.js';
import { BuildingModel } from '../src/models/building.model.js';
import { EntranceModel } from '../src/models/entrance.model.js';
import { PedestrianNodeModel } from '../src/models/pedestrian-node.model.js';
import { PedestrianEdgeModel } from '../src/models/pedestrian-edge.model.js';
import { UserRole, AuthErrorCode, LocationVerificationStatus } from '@campusnav/shared';

describe('Authentication & Instant Registration Verification Tests', { timeout: 30000 }, () => {
  let mongoServer: MongoMemoryServer;
  const app = createApp();

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await connectDatabase(uri);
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
    await BuildingModel.deleteMany({});
    await EntranceModel.deleteMany({});
    await PedestrianNodeModel.deleteMany({});
    await PedestrianEdgeModel.deleteMany({});

    // Seed test building and spatial graph
    await BuildingModel.create({
      id: 'bldg_nav_test',
      name: 'Nav Test Building',
      code: 'NTB',
      coordinates: [72.8202, 22.5902],
      exteriorEntranceIds: ['ent_nav_test'],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    await EntranceModel.create({
      id: 'ent_nav_test',
      buildingId: 'bldg_nav_test',
      name: 'Main Entrance',
      coordinates: [72.8201, 22.5901],
      isPedestrianAccessible: true,
      isAccessibilityCompatible: true,
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    await PedestrianNodeModel.create({
      id: 'node_nav_origin',
      coordinates: [72.82, 22.59],
      connectedEdgeIds: ['edge_nav_1'],
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    await PedestrianNodeModel.create({
      id: 'node_nav_target',
      coordinates: [72.8201, 22.5901],
      connectedEdgeIds: ['edge_nav_1'],
      associatedEntranceId: 'ent_nav_test',
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });

    await PedestrianEdgeModel.create({
      id: 'edge_nav_1',
      startNodeId: 'node_nav_origin',
      endNodeId: 'node_nav_target',
      geometry: [
        [72.82, 22.59],
        [72.8201, 22.5901],
      ],
      distanceMeters: 20,
      isAccessible: true,
      surfaceType: 'Paved',
      verificationStatus: LocationVerificationStatus.VERIFIED,
      source: 'SYNTHETIC_TEST_FIXTURE',
      isActive: true,
    });
  });

  async function registerStudent(
    email: string,
    password = 'Password123!',
    fullName = 'Test Student',
  ): Promise<void> {
    await request(app).post('/api/v1/auth/register').send({ email, password, fullName });
  }

  it('1. valid registration creates account immediately without sending verification email or creating token', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'student1@charusat.edu.in',
      password: 'Password123!',
      fullName: 'Test Student One',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.message).toBe(
      'Account created successfully. Your CHARUSAT student account is ready.',
    );

    const userInDb = await UserModel.findOne({ email: 'student1@charusat.edu.in' });
    expect(userInDb).toBeDefined();
    expect(userInDb?.role).toBe(UserRole.STUDENT);
    expect(userInDb?.isEmailVerified).toBe(true);
  });

  it('2. invalid CHARUSAT email domain rejection', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'outsider@gmail.com',
      password: 'Password123!',
      fullName: 'Outsider User',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe(AuthErrorCode.INVALID_EMAIL_DOMAIN);

    const userInDb = await UserModel.findOne({ email: 'outsider@gmail.com' });
    expect(userInDb).toBeNull();
  });

  it('3. duplicate registration returns generic success message without leaking account state', async () => {
    const email = 'duplicate@charusat.edu.in';
    await registerStudent(email);

    const duplicateRes = await request(app).post('/api/v1/auth/register').send({
      email,
      password: 'Password123!',
      fullName: 'Duplicate Student',
    });

    expect(duplicateRes.status).toBe(201);
    expect(duplicateRes.body.data.message).toBe(
      'Account created successfully. Your CHARUSAT student account is ready.',
    );
  });

  it('4. newly registered student can log in immediately', async () => {
    const email = 'student_immediate@charusat.edu.in';
    await registerStudent(email);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'Password123!',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.accessToken).toBeDefined();
    expect(loginRes.body.data.refreshToken).toBeDefined();
    expect(loginRes.body.data.user.email).toBe(email);
    expect(loginRes.body.data.user.isEmailVerified).toBe(true);
  });

  it('5. invalid credentials with generic error', async () => {
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'nonexistent@charusat.edu.in',
      password: 'WrongPassword!',
    });

    expect(loginRes.status).toBe(401);
    expect(loginRes.body.success).toBe(false);
  });

  it('6. valid access-token validation with profile retrieval', async () => {
    const email = 'student_token@charusat.edu.in';
    await registerStudent(email);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'Password123!',
    });
    const accessToken = loginRes.body.data.accessToken;

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe(email);
    expect(meRes.body.data.isEmailVerified).toBe(true);
  });

  it('7. expired access-token rejection', async () => {
    const expiredToken = jwt.sign(
      { sub: 'user_123', role: UserRole.STUDENT, isEmailVerified: true },
      config.JWT_SECRET,
      { expiresIn: '-1s' },
    );

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe(AuthErrorCode.TOKEN_EXPIRED);
  });

  it('8. refresh-token rotation', async () => {
    const email = 'student_refresh@charusat.edu.in';
    await registerStudent(email);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'Password123!',
    });

    const oldRefreshToken = loginRes.body.data.refreshToken;

    const refreshRes = await request(app).post('/api/v1/auth/refresh').send({
      refreshToken: oldRefreshToken,
    });

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeDefined();
    expect(refreshRes.body.data.refreshToken).toBeDefined();
    expect(refreshRes.body.data.refreshToken).not.toBe(oldRefreshToken);
  });

  it('9. old refresh-token reuse detection', async () => {
    const email = 'student_reuse_ref@charusat.edu.in';
    await registerStudent(email);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'Password123!',
    });

    const oldRefreshToken = loginRes.body.data.refreshToken;

    // First refresh succeeds
    await request(app).post('/api/v1/auth/refresh').send({ refreshToken: oldRefreshToken });

    // Reusing old refresh token triggers security revocation
    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: oldRefreshToken });

    expect(reuseRes.status).toBe(401);
    expect(reuseRes.body.error.code).toBe(AuthErrorCode.TOKEN_REVOKED_OR_REUSED);
  });

  it('10. logout revokes refresh token', async () => {
    const email = 'student_logout@charusat.edu.in';
    await registerStudent(email);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'Password123!',
    });

    const accessToken = loginRes.body.data.accessToken;
    const refreshToken = loginRes.body.data.refreshToken;

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ refreshToken });

    expect(logoutRes.status).toBe(200);

    // Refreshing after logout fails
    const refreshRes = await request(app).post('/api/v1/auth/refresh').send({ refreshToken });

    expect(refreshRes.status).toBe(401);
  });

  it('11. registered student can immediately access protected navigation endpoint', async () => {
    const email = 'student_nav_instant@charusat.edu.in';
    await registerStudent(email);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'Password123!',
    });
    const accessToken = loginRes.body.data.accessToken;

    const res = await request(app)
      .post('/api/v1/navigation/route')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        origin: {
          coordinates: [72.82, 22.59],
          source: 'MANUAL_VENUE',
          entityId: 'node_nav_origin',
        },
        destination: {
          locationId: 'bldg_nav_test',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('12. removed verification-status endpoint returns 404 NOT_FOUND', async () => {
    const email = 'status_instant@charusat.edu.in';
    await registerStudent(email);

    const res = await request(app).post('/api/v1/auth/verification-status').send({ email });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('13. removed resend-verification endpoint returns 404 NOT_FOUND', async () => {
    const email = 'resend_student@charusat.edu.in';
    await registerStudent(email);

    const res = await request(app).post('/api/v1/auth/resend-verification').send({ email });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('14. removed verify-email endpoint returns 404 NOT_FOUND', async () => {
    const res = await request(app)
      .post('/api/v1/auth/verify-email')
      .send({ email: 'any@charusat.edu.in' });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('15. PATCH /api/v1/auth/me persists accessibilityPreference across GET /auth/me', async () => {
    const email = 'pref_student@charusat.edu.in';
    await registerStudent(email);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'Password123!',
    });
    const accessToken = loginRes.body.data.accessToken;
    expect(loginRes.body.data.user.accessibilityPreference).toBe(false);

    const patchRes = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ accessibilityPreference: true });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.success).toBe(true);
    expect(patchRes.body.data.accessibilityPreference).toBe(true);

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.accessibilityPreference).toBe(true);
  });

  it('16. PATCH /api/v1/auth/me rejects invalid input with 400 and missing auth with 401', async () => {
    const email = 'pref_validation@charusat.edu.in';
    await registerStudent(email);
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email,
      password: 'Password123!',
    });
    const accessToken = loginRes.body.data.accessToken;

    const unauthRes = await request(app)
      .patch('/api/v1/auth/me')
      .send({ accessibilityPreference: true });
    expect(unauthRes.status).toBe(401);

    const badRes = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ accessibilityPreference: 'yes' });
    expect(badRes.status).toBe(400);
  });
});
