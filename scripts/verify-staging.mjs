#!/usr/bin/env node
/**
 * ==============================================================================
 * CampusNav — Staging Environment End-to-End Verification Suite
 * ==============================================================================
 * Usage:
 *   node scripts/verify-staging.mjs [baseUrl]
 *
 * Example:
 *   node scripts/verify-staging.mjs http://127.0.0.1:4000
 *   node scripts/verify-staging.mjs https://staging-api.campusnav.charusat.edu.in
 * ==============================================================================
 */

import crypto from 'node:crypto';

const TARGET_URL = (process.argv[2] || process.env.TARGET_URL || 'http://127.0.0.1:4000').replace(/\/+$/, '');
const API_PREFIX = '/api/v1';

console.log('='.repeat(80));
console.log(`CampusNav Staging End-to-End Verification`);
console.log(`Target Base URL: ${TARGET_URL}`);
console.log(`Timestamp:       ${new Date().toISOString()}`);
console.log('='.repeat(80));

let passed = 0;
let failed = 0;

function report(step, description, success, details = '') {
  if (success) {
    passed++;
    console.log(`[PASS] ${step}: ${description}`);
  } else {
    failed++;
    console.error(`[FAIL] ${step}: ${description}`);
    if (details) console.error(`       Details: ${details}`);
  }
}

async function request(endpoint, options = {}) {
  const url = `${TARGET_URL}${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...options.headers,
    },
  });
  let body = null;
  const text = await res.text();
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, headers: res.headers, body };
}

async function runVerification() {
  const runId = crypto.randomBytes(4).toString('hex');
  const studentEmail = `staging.student.${runId}@charusat.edu.in`;
  const invalidEmail = `attacker.${runId}@gmail.com`;
  const password = `SecureP@ss${runId}!`;

  let accessToken = null;
  let refreshToken = null;

  // --------------------------------------------------------------------------
  // Check 1: Healthcheck endpoint
  // --------------------------------------------------------------------------
  try {
    const res = await request('/health');
    const ok = res.status === 200 && res.body?.data?.status === 'UP';
    report(
      'CHK-01',
      'API Health Endpoint (/health) returns 200 OK with UP status',
      ok,
      `Status: ${res.status}, body: ${JSON.stringify(res.body)}`
    );
  } catch (err) {
    report('CHK-01', 'API Health Endpoint reachable', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 2: Versioned API prefix health
  // --------------------------------------------------------------------------
  try {
    const res = await request(`${API_PREFIX}/health`);
    const ok = res.status === 200 && res.body?.data?.status === 'UP';
    report('CHK-02', `Versioned Health Endpoint (${API_PREFIX}/health) returns 200 OK`, ok);
  } catch (err) {
    report('CHK-02', 'Versioned Health Endpoint reachable', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 3: Domain Authorization Policy Enforcement (Rejection of Non-CHARUSAT)
  // --------------------------------------------------------------------------
  try {
    const res = await request(`${API_PREFIX}/auth/register`, {
      method: 'POST',
      body: JSON.stringify({
        email: invalidEmail,
        password,
        fullName: 'Unauthorized External User',
      }),
    });
    const ok = res.status === 400 && res.body?.error?.code === 'INVALID_EMAIL_DOMAIN';
    report(
      'CHK-03',
      'Domain Policy Rejection: Non-CHARUSAT email domain (@gmail.com) rejected with 400',
      ok,
      `Status: ${res.status}, Error: ${JSON.stringify(res.body)}`
    );
  } catch (err) {
    report('CHK-03', 'Domain Policy Rejection check', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 4: Instant Registration with Valid CHARUSAT Domain
  // --------------------------------------------------------------------------
  try {
    const res = await request(`${API_PREFIX}/auth/register`, {
      method: 'POST',
      body: JSON.stringify({
        email: studentEmail,
        password,
        fullName: 'Staging Test Student',
      }),
    });
    const ok =
      res.status === 201 &&
      res.body?.success === true &&
      res.body?.data?.message?.includes('Account created successfully');
    report(
      'CHK-04',
      'Student Registration: @charusat.edu.in account created with instant readiness',
      ok,
      `Status: ${res.status}, Message: ${res.body?.data?.message}`
    );
  } catch (err) {
    report('CHK-04', 'Student Registration check', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 5: Student Login & JWT Token Issuance
  // --------------------------------------------------------------------------
  try {
    const res = await request(`${API_PREFIX}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email: studentEmail, password }),
    });
    const ok =
      res.status === 200 &&
      Boolean(res.body?.data?.accessToken) &&
      Boolean(res.body?.data?.refreshToken) &&
      res.body?.data?.user?.isEmailVerified === true;
    if (ok) {
      accessToken = res.body.data.accessToken;
      refreshToken = res.body.data.refreshToken;
    }
    report(
      'CHK-05',
      'Student Authentication: Login succeeds with JWT Access & Refresh Token pair',
      ok,
      `Status: ${res.status}`
    );
  } catch (err) {
    report('CHK-05', 'Student Authentication check', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 6: Refresh Token Rotation
  // --------------------------------------------------------------------------
  try {
    const res = await request(`${API_PREFIX}/auth/refresh`, {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
    const ok =
      res.status === 200 &&
      Boolean(res.body?.data?.accessToken) &&
      Boolean(res.body?.data?.refreshToken) &&
      res.body?.data?.refreshToken !== refreshToken;
    if (ok) {
      accessToken = res.body.data.accessToken;
      refreshToken = res.body.data.refreshToken;
    }
    report('CHK-06', 'Session Security: Refresh token rotation issues new cryptographic token', ok);
  } catch (err) {
    report('CHK-06', 'Refresh Token Rotation check', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 7: Map Spatial Discovery
  // --------------------------------------------------------------------------
  try {
    const res = await request(`${API_PREFIX}/navigation/features`);
    const ok =
      res.status === 200 &&
      Array.isArray(res.body?.data?.buildings) &&
      Array.isArray(res.body?.data?.entrances) &&
      Array.isArray(res.body?.data?.paths);
    report(
      'CHK-07',
      'Spatial Discovery (/navigation/features) returns active campus spatial structures',
      ok,
      `Buildings: ${res.body?.data?.buildings?.length || 0}, Paths: ${res.body?.data?.paths?.length || 0}`
    );
  } catch (err) {
    report('CHK-07', 'Spatial Discovery check', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 8: Reachable Outdoor Approach Navigation (CHARUSAT-LOC-CSPIT-BLDG1)
  // --------------------------------------------------------------------------
  try {
    const res = await request(`${API_PREFIX}/navigation/routes`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({
        origin: { type: 'GATE', gateId: 'GATE-01' },
        destination: { type: 'FACILITY', facilityId: 'CHARUSAT-LOC-CSPIT-BLDG1' },
        accessibilityMode: false,
      }),
    });
    const route = res.body?.route;
    const ok =
      res.status === 200 &&
      res.body?.success === true &&
      res.body?.status === 'ROUTE_FOUND' &&
      res.body?.navigationAvailable === true &&
      route?.distanceMeters > 0 &&
      route?.verification?.destinationVerified === false &&
      route?.warnings?.some((w) => w.includes('OUTDOOR APPROACH GUIDANCE ONLY'));
    report(
      'CHK-08',
      'Zero-Survey Safe Routing: Outdoor approach to CSPIT calculated with proper approach warning',
      ok,
      `Status: ${res.status}, Distance: ${route?.distanceMeters}m, Warnings: ${route?.warnings?.length}`
    );
  } catch (err) {
    report('CHK-08', 'Reachable Outdoor Approach Navigation check', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 9: IIIM Outer Promenade Zonal Waypoint Navigation
  // --------------------------------------------------------------------------
  try {
    const res = await request(`${API_PREFIX}/navigation/routes`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({
        origin: { type: 'GATE', gateId: 'GATE-01' },
        destination: { type: 'FACILITY', facilityId: 'CHARUSAT-LOC-IIIM' },
        accessibilityMode: false,
      }),
    });
    const route = res.body?.route;
    const ok =
      res.status === 200 &&
      res.body?.status === 'ROUTE_FOUND' &&
      route?.warnings?.some((w) => w.includes('ZONAL PROMENADE WAYPOINT ONLY')) &&
      route?.verification?.destinationVerified === false;
    report(
      'CHK-09',
      'IIIM Waypoint Safety: Terminates at Central Vista promenade waypoint (118.8m from IIIM) with safety warning',
      ok,
      `Warnings: ${JSON.stringify(route?.warnings)}`
    );
  } catch (err) {
    report('CHK-09', 'IIIM Promenade Waypoint check', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 10: Blocked Facility Destination Rejection
  // --------------------------------------------------------------------------
  try {
    const res = await request(`${API_PREFIX}/navigation/routes`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({
        origin: { type: 'GATE', gateId: 'GATE-01' },
        destination: { type: 'FACILITY', facilityId: 'CHARUSAT-LOC-CANTEEN' },
        accessibilityMode: false,
      }),
    });
    const ok =
      res.status === 400 &&
      res.body?.navigationAvailable === false &&
      (res.body?.status === 'NO_ROUTE' || res.body?.status === 'BLOCKED_NO_TRACEABLE_PATH');
    report(
      'CHK-10',
      'Blocked Facility Safety: Unreachable facility (CANTEEN) rejected with 400 NO_ROUTE and navigationAvailable: false',
      ok,
      `Status: ${res.status}, NavigationAvailable: ${res.body?.navigationAvailable}, RouteStatus: ${res.body?.status}`
    );
  } catch (err) {
    report('CHK-10', 'Blocked Facility check', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 11: Gate Authorization Policy (Reject Student Ingress at Internal GATE-02)
  // --------------------------------------------------------------------------
  try {
    const res = await request(`${API_PREFIX}/navigation/routes`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({
        origin: { type: 'GATE', gateId: 'GATE-02' },
        destination: { type: 'FACILITY', facilityId: 'CHARUSAT-LOC-ADMIN' },
        accessibilityMode: false,
      }),
    });
    const ok =
      res.status === 400 &&
      res.body?.navigationAvailable === false &&
      res.body?.message?.includes('GATE-02 is an internal service gate');
    report(
      'CHK-11',
      'Gate Policy Enforcement: Student ingress at internal GATE-02 rejected with explicit policy message',
      ok,
      `Status: ${res.status}, Message: ${res.body?.message}`
    );
  } catch (err) {
    report('CHK-11', 'Gate Authorization Policy check', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 12: Wheelchair Accessibility Safety Rejection
  // --------------------------------------------------------------------------
  try {
    const res = await request(`${API_PREFIX}/navigation/routes`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({
        origin: { type: 'GATE', gateId: 'GATE-01' },
        destination: { type: 'FACILITY', facilityId: 'CHARUSAT-LOC-ADMIN' },
        accessibilityMode: true,
      }),
    });
    const ok =
      res.status === 200 &&
      res.body?.navigationAvailable === false &&
      res.body?.status === 'NO_VERIFIED_ACCESSIBLE_ROUTE';
    report(
      'CHK-12',
      'Accessibility Safety: Wheelchair navigation rejected with NO_VERIFIED_ACCESSIBLE_ROUTE',
      ok,
      `Status: ${res.status}, StatusText: ${res.body?.status}`
    );
  } catch (err) {
    report('CHK-12', 'Wheelchair Accessibility check', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 13: Obsolete Verification Endpoints Return 404
  // --------------------------------------------------------------------------
  try {
    const [res1, res2, res3] = await Promise.all([
      request(`${API_PREFIX}/auth/verify-email`, { method: 'POST', body: '{}' }),
      request(`${API_PREFIX}/auth/resend-verification`, { method: 'POST', body: '{}' }),
      request(`${API_PREFIX}/auth/verification-status`, { method: 'POST', body: '{}' }),
    ]);
    const ok = res1.status === 404 && res2.status === 404 && res3.status === 404;
    report(
      'CHK-13',
      'Clean Interface: Removed verification endpoints (/verify-email, /resend-verification, /verification-status) return 404',
      ok,
      `Statuses: ${res1.status}, ${res2.status}, ${res3.status}`
    );
  } catch (err) {
    report('CHK-13', 'Obsolete Endpoints 404 check', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 14: Student Logout & Token Invalidation
  // --------------------------------------------------------------------------
  try {
    const logoutRes = await request(`${API_PREFIX}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ refreshToken }),
    });
    const reuseRes = await request(`${API_PREFIX}/auth/refresh`, {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
    const ok = logoutRes.status === 200 && reuseRes.status === 401;
    report('CHK-14', 'Session Termination: Logout invalidates refresh token and rejects reuse', ok);
  } catch (err) {
    report('CHK-14', 'Student Logout check', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 15: Phase 1 Removed Endpoints Return 404
  // --------------------------------------------------------------------------
  try {
    const [resGoogle, resDrafts, resIngestion, resSurveys] = await Promise.all([
      request(`${API_PREFIX}/integrations/google`),
      request(`${API_PREFIX}/admin/event-drafts`),
      request(`${API_PREFIX}/admin/event-ingestion/sync`, { method: 'POST', body: '{}' }),
      request(`${API_PREFIX}/admin/field-surveys/observations`),
    ]);
    const ok =
      resGoogle.status === 404 &&
      resDrafts.status === 404 &&
      resIngestion.status === 404 &&
      resSurveys.status === 404;
    report(
      'CHK-15',
      'Streamlined API Surface: Removed OAuth, Gmail drafts, and Field Survey endpoints return 404',
      ok,
      `Statuses: google=${resGoogle.status}, drafts=${resDrafts.status}, sync=${resIngestion.status}, surveys=${resSurveys.status}`
    );
  } catch (err) {
    report('CHK-15', 'Removed Phase 1 Endpoints 404 check', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Check 16: Admin Vite Origin CORS + API Gzip Compression Support
  // --------------------------------------------------------------------------
  try {
    const corsRes = await fetch(`${TARGET_URL}${API_PREFIX}/navigation/features`, {
      method: 'GET',
      headers: {
        Origin: 'http://localhost:5173',
        Accept: 'application/json',
        'Accept-Encoding': 'gzip',
      },
    });
    const allowOrigin = corsRes.headers.get('access-control-allow-origin');
    const bodyText = await corsRes.text();
    const contentEncoding = corsRes.headers.get('content-encoding');
    const uncompressedThreshold = Buffer.byteLength(bodyText, 'utf8') < 1024;
    const ok =
      corsRes.status === 200 &&
      allowOrigin === 'http://localhost:5173' &&
      (contentEncoding === 'gzip' || uncompressedThreshold);
    report(
      'CHK-16',
      'CORS & Compression: Admin origin (localhost:5173) allowed and gzip handled cleanly',
      ok,
      `Origin: ${allowOrigin}, Encoding: ${contentEncoding || 'none'}, Bytes: ${Buffer.byteLength(bodyText, 'utf8')}`
    );
  } catch (err) {
    report('CHK-16', 'Admin CORS & Compression check', false, err.message);
  }

  // --------------------------------------------------------------------------
  // Final Summary
  // --------------------------------------------------------------------------
  console.log('='.repeat(80));
  console.log(`Verification Complete: ${passed} passed, ${failed} failed (Total: ${passed + failed})`);
  console.log('='.repeat(80));

  if (failed > 0) {
    process.exit(1);
  }
}

runVerification().catch((err) => {
  console.error('Fatal verification error:', err);
  process.exit(1);
});
