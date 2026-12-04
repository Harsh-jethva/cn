# CampusNav — Phase 7A Email Provider Architecture & Integration Guide

**Date:** 2026-09-30  
**Repository:** `C:\Users\DELL\OneDrive\Desktop\cmpv`  
**System:** CHARUSAT CampusNav Authentication Subsystem

---

## 1. Architectural Overview

CampusNav uses a provider-agnostic, zero-trust architecture for single-use transactional email verification. The email subsystem is isolated behind an extensible interface to ensure that changing email delivery infrastructure never impacts core authentication business logic or cryptographic invariants.

```
                  ┌─────────────────────────────────────────┐
                  │          AuthService (Backend)          │
                  │ - Generates 256-bit CSPRNG raw token    │
                  │ - Computes SHA-256(rawToken) for DB     │
                  │ - Constructs Server-Side HTTPS link     │
                  └────────────────────┬────────────────────┘
                                       │
                                       ▼
                       ┌──────────────────────────────┐
                       │   IEmailService Interface    │
                       └───────────────┬──────────────┘
                                       │
                    ┌──────────────────┴──────────────────┐
                    ▼                                     ▼
        ┌───────────────────────┐             ┌───────────────────────┐
        │    DevEmailService    │             │   ResendEmailService  │
        │ - Local file sink     │             │ - Production REST API │
        │ - data/dev_email_sink │             │ - HTTPS Bearer Auth   │
        │ - Non-production only │             │ - AbortController TTL │
        └───────────────────────┘             └───────────────────────┘
```

---

## 2. Cryptographic & Security Invariants

1. **Zero Plaintext Persistence:** Plaintext verification tokens are never written to MongoDB. Only `SHA-256(token)` is stored.
2. **Single-Use Verification:** When a verification token is redeemed, it is marked `isUsed: true` with a timestamp. Any replay attempts are rejected immediately.
3. **No Secret Leaks in Logs:** Error and access loggers sanitize payloads, stripping tokens, URLs, authorization headers, and API keys.
4. **No Plaintext in HTTP Responses:** User registration responses return generic acknowledgments without leaking verification links or raw tokens.
5. **Fail-Fast Production Safeguard:** `NODE_ENV=production` strictly rejects `EMAIL_PROVIDER=dev` or `EMAIL_PROVIDER=test` during server startup.

---

## 3. Supported Email Providers

### A. Resend REST API (`EMAIL_PROVIDER=resend`)

- **Transport:** HTTPS POST `https://api.resend.com/emails`
- **Authentication:** Bearer token (`RESEND_API_KEY`)
- **Timeout Policy:** 8000ms bounded request timeout via `AbortController`
- **Retry Policy:** 1 bounded retry for transient HTTP 5xx responses
- **Templates:** Multi-part MIME supporting accessible HTML and Plaintext

### B. Development Sink (`EMAIL_PROVIDER=dev`)

- **Target:** Local file sink at `services/api/data/dev_email_sink.log` (gitignored)
- **Use Case:** Local offline developer sandbox without internet access or external credentials

### C. Test Mock (`EMAIL_PROVIDER=test`)

- **Target:** In-memory queue (`TestEmailService`)
- **Use Case:** High-speed automated Vitest runs

---

## 4. Error Handling & Deliverability Matrix

| Failure Mode                   | Provider Behavior                    | API Response        | Account State           |
| :----------------------------- | :----------------------------------- | :------------------ | :---------------------- |
| **Invalid API Key (401)**      | Log sanitized error; do not leak key | HTTP 500 Safe Error | Unverified (Can Resend) |
| **Domain Unverified (422)**    | Log sanitized error                  | HTTP 500 Safe Error | Unverified (Can Resend) |
| **Upstream Outage (500/503)**  | Automatic 1x retry after 500ms       | HTTP 500 Safe Error | Unverified (Can Resend) |
| **Network Timeout (>8s)**      | AbortController triggers timeout     | HTTP 500 Safe Error | Unverified (Can Resend) |
| **Client Aborts Registration** | Transaction discarded                | N/A                 | No account created      |

---

## 5. Testing & Verification Commands

```bash
# Run unit & integration tests for Resend provider
pnpm --filter @campusnav/api test tests/email-provider.test.ts

# Run complete authentication and security test suite
pnpm --filter @campusnav/api test tests/auth.test.ts tests/security.test.ts
```
