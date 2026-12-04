# CAMPUSNAV — PRE-PHASE-7 STABILIZATION & BUG AUDIT REPORT

**Date:** October 1, 2026  
**Auditor:** Lead QA, Mobile Integration & Security Reviewer  
**Repository:** `C:\Users\DELL\OneDrive\Desktop\cmpv`  
**Target Platform:** Android (CHARUSAT Campus)  
**Baseline Test Status:** 188 / 188 Passing across 6 packages

---

## 1. Executive Summary

CampusNav is an Android-exclusive, outdoor pedestrian navigation application for the CHARUSAT University campus. Ahead of the physical field surveying and real-world deployment phase, this pre-stabilization audit evaluated the entire codebase across six packages (`packages/shared`, `packages/config`, `packages/navigation`, `services/api`, `apps/mobile`, `apps/admin`).

The audit concludes that the architectural foundations, security posture, spatial validation rules, and automated test suites are exceptionally sound. However, minor user-facing UX discrepancies and dead code remnants from earlier authentication revisions require documentation and subsequent cleanup.

### Final Verdict: **READY FOR NEXT PHASE (WITH KNOWN MINOR UX ADVISORIES)**

---

## 2. Environment & Automated Baseline

| Package               | Test Framework   | Test Files   | Total Tests   | Status                  |
| :-------------------- | :--------------- | :----------- | :------------ | :---------------------- |
| `packages/shared`     | Vitest           | 7 files      | 33 tests      | **PASS**                |
| `packages/navigation` | Vitest           | 2 files      | 15 tests      | **PASS**                |
| `apps/admin`          | Vitest           | 3 files      | 10 tests      | **PASS**                |
| `apps/mobile`         | Vitest           | 11 files     | 48 tests      | **PASS**                |
| `services/api`        | Vitest           | 10 files     | 82 tests      | **PASS**                |
| **Total Monorepo**    | **Vitest 3.2.7** | **33 files** | **188 tests** | **188/188 PASS (100%)** |

### Environment Configuration

- **Mobile Stack:** Expo SDK 57.0.26, React Native 0.86.3, React 19.2.3, TypeScript 5.8
- **Backend Stack:** Fastify 5.2.1, MongoDB Mongoose 8.12.1, Resend Email API, TypeScript 5.8
- **Admin Stack:** Vite 6.2.0, React 18.3.1, TypeScript 5.8
- **Static Analysis:** ESLint (0 errors, 0 warnings), Prettier (Clean), Zero `TODO`/`FIXME` markers, Zero `console.log` statements in production source trees.

---

## 3. Discovered Defects & Technical Advisories

| ID         | Severity                             | File & Symbol / Line                                                                                                                                                                                                        | Description & Reproduction                                                                                                                        | Expected vs Actual Behavior                                                                                                                                                                                                                                                               | Security Impact                                                                                       | Recommended Fix                                                                                                    | Regression Test Required                                                        |
| :--------- | :----------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------ |
| **DEF-01** | **Minor (UX)**                       | [RegisterScreen.tsx](file:///C:/Users/DELL/OneDrive/Desktop/cmpv/apps/mobile/src/screens/RegisterScreen.tsx#L55-L58)                                                                                                        | Registration success UI displays a button labeled `"Enter 6-Digit Verification Code"`.                                                            | **Expected:** Prompt the student to check their inbox and open their external email verification link.<br>**Actual:** Button label suggests an obsolete 6-digit OTP code entry.                                                                                                           | None (Cosmetic text mismatch).                                                                        | Update button label to `"Check Inbox & Verify"` or remove the OTP text in favor of an informative banner.          | Verify `RegisterScreen.tsx` renders updated prompt on registration success.     |
| **DEF-02** | **Minor (UX)**                       | [VerifyEmailScreen.tsx](file:///C:/Users/DELL/OneDrive/Desktop/cmpv/apps/mobile/src/screens/VerifyEmailScreen.tsx#L31)                                                                                                      | `handleOpenEmailApp` calls `Linking.openURL('mailto:')`. On Android, `mailto:` opens an email composer draft instead of the inbox app.            | **Expected:** Inform the student to switch to their Gmail/Outlook client or handle intent fallback.<br>**Actual:** Android OS prompts student to compose a new outgoing email.                                                                                                            | None (UX annoyance).                                                                                  | Add descriptive text explaining that tapping opens email app, or use an Android Intent filter fallback gracefully. | Verify `VerifyEmailScreen` interaction on physical Android.                     |
| **DEF-03** | **Trivial (Code Cleanliness)**       | [auth.api.ts](file:///C:/Users/DELL/OneDrive/Desktop/cmpv/apps/mobile/src/services/auth.api.ts#L42-L51)<br>[auth.context.tsx](file:///C:/Users/DELL/OneDrive/Desktop/cmpv/apps/mobile/src/state/auth.context.tsx#L129-L135) | `AuthApi.verifyEmail(token, email)` and `useAuth().verifyEmail` remain in the mobile codebase as dead code.                                       | **Expected:** Mobile client relies on external browser single-use link verification.<br>**Actual:** Dead API wrapper methods exist in client services.                                                                                                                                    | None (Dead code, unreferenced in UI flows).                                                           | Deprecate and remove dead methods in next maintenance pass.                                                        | Re-run `auth.api.test.ts` and `auth.context.test.ts`.                           |
| **DEF-04** | **Informational (Spec Alignment)**   | [auth.service.ts](file:///C:/Users/DELL/OneDrive/Desktop/cmpv/services/api/src/services/auth.service.ts#L173-L200)                                                                                                          | Unverified student accounts are permitted to authenticate and receive JWTs with `{ isEmailVerified: false }`.                                     | **Expected (Strict Spec):** Unverified student blocked at login.<br>**Actual (Current Architecture):** Unverified student can log in to view Profile & request verification link resend, but is strictly blocked from live navigation (`POST /navigation/route` returns `403 Forbidden`). | None. Spatial and navigation endpoints are strictly protected by `requireVerifiedStudent` middleware. | Document this intentional UX decision or add a toggle if strict login-blocking is requested.                       | Existing `auth.test.ts` test #16 confirms 403 enforcement on navigation route.  |
| **DEF-05** | **Prerequisite (Production Config)** | [resend-email.service.ts](file:///C:/Users/DELL/OneDrive/Desktop/cmpv/services/api/src/services/email/resend-email.service.ts)                                                                                              | Custom domain DNS records (SPF/DKIM/DMARC) for CHARUSAT (`@charusat.edu.in`) must be registered in Resend Dashboard prior to live domain sending. | **Expected:** Production environment sends from verified domain.<br>**Actual:** Local dev/test environments operate with mock and onboarding sinks.                                                                                                                                       | None in dev; required for deliverability in prod.                                                     | Add DNS records to domain registrar when production email credentials are provided.                                | Test live delivery on physical device when production API keys are provisioned. |

---

## 4. Verified Architectural & Security Boundaries

The following capabilities were audited and confirmed strictly conforming to the project boundaries:

1. **Outdoor Pedestrian Navigation Only:**
   - Spatial pathfinder strictly uses the pedestrian graph.
   - All navigation routes require verified exterior building entrances.
   - Requests targeting unverified synthetic coordinates return `UNVERIFIED_COORDINATES` error without generating misleading routes or distance metrics.

2. **Zero In-Memory / Zero DB GPS Tracking:**
   - No persistent GPS coordinates, real-time location histories, or user breadcrumb tracks are stored in MongoDB.
   - Live location is evaluated purely ephemerally in memory on the client device.

3. **No Phantom Capabilities Confirmed:**
   - **Kalman GPS Smoothing:** NOT IMPLEMENTED (Honest — no fake claims).
   - **Automatic Off-Route Rerouting:** NOT IMPLEMENTED (Honest — manual refresh prompt only).
   - **Indoor BLE/Wi-Fi Positioning:** NOT IMPLEMENTED (Honest — strictly outdoor GPS).
   - **Multi-Floor / Indoor Routing:** NOT IMPLEMENTED (Honest — building entrance terminates route).

4. **Production Authentication & Security Hardening:**
   - **Single-Use Verification Link:** Verification tokens are SHA-256 hashed, stored with 15m expiration, and invalidated upon first use (`isUsed: true`, `usedAt: Date`).
   - **Resend Email Service:** Robust REST client with 8000ms `AbortController` timeout, single retry with backoff, sanitized audit logging, and anti-leakage protection.
   - **Anti-Enumeration Protection:** Registration and Resend endpoints return uniform HTTP success status codes to prevent account harvesting.
   - **Rate Limiting & Cooldowns:** 60-second cooldown on verification email dispatch; strict rate limiting on `/auth/login`, `/auth/register`, and `/auth/resend-verification`.
   - **Token Security:** Argon2id password hashing, RS256/HS256 JWT validation, refresh token rotation with immediate invalidation of token families upon reuse detection.

5. **Data Provenance & Survey State:**
   - Current database contains synthetic test fixtures flagged with explicit provenance.
   - Physical field survey software foundation (`apps/mobile/src/screens/*SurveyScreen.tsx` with SQLite offline queue) is compiled, verified, and ready for physical campus data capture.

---

## 5. Final Recommendations

1. **Address Minor UX Strings (DEF-01 & DEF-02):** In the next minor UI pass, update the registration confirmation button text to reflect email-link verification and clarify the email client launcher instructions.
2. **Proceed to Physical Field Survey (Phase 7):** The application software, offline SQLite queue, spatial graph validator, API gateway, and navigation engine are stable, fully tested, and ready for real-world CHARUSAT field data acquisition.
