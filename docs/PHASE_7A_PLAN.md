# CampusNav — Phase 7A Production Email Verification Provider Plan

**Date:** 2026-09-30  
**Repository:** `C:\Users\DELL\OneDrive\Desktop\cmpv`  
**Phase:** 7A — Production Email Verification Provider Integration  
**Status:** PLANNING & ARCHITECTURE ALIGNMENT

---

## 1. Current Email Architecture

CampusNav currently implements a single-use email-link verification architecture designed around zero-trust cryptographic security:

```
[Student Registration / Resend]
               │
               ▼
   Node.js crypto CSPRNG
   (crypto.randomBytes(32) -> 256-bit token)
               │
               ├─────────────────────────────────────────┐
               ▼                                         ▼
   Compute SHA-256(token)                       Construct Server-Side URL:
               │                                ${PUBLIC_API_URL}/api/v1/auth/verify-email?token=${rawToken}
               ▼                                         │
   Persist in MongoDB:                                   ▼
   - userId                                     Pass to IEmailService.sendVerificationLink()
   - tokenHash                                           │
   - expiresAt (24h TTL)                                 ▼
   - isUsed: false                              [Configured Email Provider]
                                                (Dev Sink / Test Sink / Real Provider)
```

Key invariants already enforced:

1. **Zero Plaintext Token Persistence:** MongoDB stores only the SHA-256 hash.
2. **Single-Use Replay Protection:** Verification atomically marks `isUsed: true` and sets `usedAt: new Date()`.
3. **Resend Invalidation:** Pre-existing unverified tokens are invalidated when a new verification link is requested.
4. **Resend Cooldown:** 60-second cooldown enforced per student email.
5. **Brute-Force Rate Limiting:** 10 requests / 15 minutes window on verification and registration endpoints.

---

## 2. Current Provider Abstraction

The email subsystem is isolated behind an extensible provider abstraction:

- **Interface:** [`IEmailService`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/src/services/email/email.interface.ts) defines `sendVerificationLink(options: SendVerificationLinkOptions): Promise<void>`.
- **Factory:** [`getEmailService()`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/src/services/email/email.factory.ts) resolves the concrete implementation based on `config.EMAIL_PROVIDER`.
- **Authentication Service Decoupling:** [`AuthService`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/src/services/auth.service.ts) calls `getEmailService().sendVerificationLink(...)` and has zero knowledge of the underlying email transport.

---

## 3. Current Development Sink

- **Implementation:** [`DevEmailService`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/src/services/email/dev-email.service.ts)
- **Sink Log File:** `services/api/data/dev_email_sink.log` (gitignored).
- **In-Memory Store:** Maintains array of `CapturedEmail` objects for local test inspection.
- **Safety Guard:** Throws an unrecoverable exception if invoked with `NODE_ENV=production`.

---

## 4. Exact Integration Point

Production integration requires implementing a robust, resilient provider client that fulfills `IEmailService`:

1. **HTTP/REST or SMTP Transport:** Integrate with the designated production service (e.g. Resend REST API, AWS SES, or University SMTP).
2. **Bounded Network Timeouts:** Enforce explicit request timeouts (default: 8000ms) with AbortController to prevent API thread starvation.
3. **HTML & Plaintext MIME Templates:** Deliver a branded, accessible email template containing:
   - Official CHARUSAT CampusNav branding
   - Clear "Verify Email" call-to-action button
   - Plaintext fallback URL
   - 24-hour expiration notice
   - Fraud / accidental registration disclaimer
4. **Safe Error Handling:** Catch and sanitize transport errors so provider API keys and raw URLs are never leaked in server logs or client HTTP responses.

---

## 5. Environment Variables Required

| Variable                      | Type      | Description                                                                     | Production Requirement           |
| :---------------------------- | :-------- | :------------------------------------------------------------------------------ | :------------------------------- |
| `EMAIL_PROVIDER`              | `enum`    | `'dev' \| 'smtp' \| 'resend' \| 'test'`                                         | Required (`smtp` or `resend`)    |
| `EMAIL_FROM`                  | `string`  | Verified sender identity (e.g., `CHARUSAT CampusNav <noreply@charusat.edu.in>`) | Required                         |
| `EMAIL_REPLY_TO`              | `string`  | Support / Helpdesk reply address                                                | Optional                         |
| `EMAIL_VERIFICATION_BASE_URL` | `string`  | Publicly reachable HTTPS API base URL                                           | Required (HTTPS only)            |
| `RESEND_API_KEY`              | `string`  | API Secret Key (if `EMAIL_PROVIDER=resend`)                                     | Required for Resend              |
| `SMTP_HOST`                   | `string`  | Hostname (if `EMAIL_PROVIDER=smtp`)                                             | Required for SMTP                |
| `SMTP_PORT`                   | `number`  | Port 587 (STARTTLS) or 465 (SSL)                                                | Required for SMTP                |
| `SMTP_USER`                   | `string`  | Authenticated mailbox user                                                      | Required for SMTP                |
| `SMTP_PASSWORD`               | `string`  | Mailbox password / App password                                                 | Required for SMTP                |
| `SMTP_SECURE`                 | `boolean` | TLS/SSL enforcement flag                                                        | Optional (Default: true for 465) |

---

## 6. Production Verification URL Requirements

- **HTTPS Enforcement:** Production URLs must strictly use `https://` protocol.
- **Prohibited Hostnames:** `127.0.0.1`, `localhost`, `10.0.2.2`, and RFC 1918 private subnets are strictly rejected by production startup assertions.
- **Server-Side Construction:** The URL is constructed solely on the backend inside `AuthService.register()` and `AuthService.resendVerification()`.

---

## 7. Existing Tests Inventory

- `services/api/tests/auth.test.ts` (16 tests covering valid registration, invalid domain, link verification, replay rejection, expired token, resend cooldown, browser HTML verification, login, rotation, logout).
- `services/api/tests/security.test.ts` (5 tests verifying zero plaintext storage of tokens and production mode non-exposure).

---

## 8. Tests to be Added

1. **Provider Configuration Tests:**
   - Startup failure when `EMAIL_PROVIDER=production` / `smtp` / `resend` has missing credentials.
   - Rejection of non-HTTPS `EMAIL_VERIFICATION_BASE_URL` in production mode.
2. **Provider Client Error Handling Tests:**
   - Simulated HTTP 4xx (Unauthorized / Invalid API Key) returns controlled safe error.
   - Simulated HTTP 5xx / Network Timeout returns controlled error without verifying user.
3. **Template Content Tests:**
   - Confirms generated email contains expiration, disclaimer, and proper verification URL without leaking password or JWTs.
4. **Live Provider Delivery Test:**
   - Real email dispatch test to an authorized CHARUSAT mailbox.

---

## 9. Deployment Requirements

1. **DNS & Domain Authentication:**
   - Verified SPF record (`v=spf1 include:... ~all`)
   - Verified DKIM public key in DNS
   - Verified DMARC policy (`v=DMARC1; p=none/quarantine; ...`)
2. **Secrets Provisioning:**
   - Store API keys in deployment secrets manager (never in Git or client bundle).

---

## 10. Rollback Strategy

- If the production email service experiences an outage, setting `EMAIL_PROVIDER=dev` (in staging) or switching to secondary SMTP credentials restores immediate operational capacity without altering MongoDB schemas or client application builds.
