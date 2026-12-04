# CampusNav — Phase 7A Production Email Setup & DNS Guide

**Date:** 2026-09-30  
**Repository:** `C:\Users\DELL\OneDrive\Desktop\cmpv`  
**Purpose:** Step-by-step instructions for provisioning and authenticating production transactional email delivery for CHARUSAT CampusNav.

---

## 1. Prerequisites

1. An active account at [Resend](https://resend.com) (or institutional SMTP access).
2. Access to DNS management for the sending domain (`charusat.edu.in` or `charusat.ac.in`).
3. A publicly reachable HTTPS endpoint configured for `EMAIL_VERIFICATION_BASE_URL`.

---

## 2. Setting Up Resend for Production

### Step 1: Generate API Key

1. Navigate to **Resend Dashboard** $\rightarrow$ **API Keys**.
2. Click **Create API Key**.
3. Name the key: `CampusNav Production API`.
4. Permissions: `Sending access`.
5. Copy the generated API key (e.g. `re_123456789...`).

### Step 2: Add and Verify Domain

1. In Resend, navigate to **Domains** $\rightarrow$ **Add Domain**.
2. Enter your domain: `charusat.edu.in` (or subdomain `mail.campusnav.charusat.edu.in`).
3. Add the provided DNS records to your DNS provider:
   - **DKIM:** TXT record with selector provided by Resend.
   - **SPF:** TXT record `v=spf1 include:resend.com ~all`.
   - **DMARC:** TXT record `v=DMARC1; p=none; rua=mailto:dmarc-reports@charusat.edu.in`.
4. Click **Verify Records** in the dashboard.

---

## 3. Server Configuration

Add the following environment variables to your production secret manager or `.env` file:

```env
# Enable production Resend provider
EMAIL_PROVIDER=resend

# Verified sender address
EMAIL_FROM="CHARUSAT CampusNav <noreply@charusat.edu.in>"
EMAIL_REPLY_TO="support@charusat.edu.in"

# Resend API Secret Key
RESEND_API_KEY=re_your_actual_resend_api_key_here
RESEND_TIMEOUT_MS=8000

# Public HTTPS verification URL base (Strictly required in production)
EMAIL_VERIFICATION_BASE_URL=https://api.campusnav.charusat.ac.in
```

---

## 4. Deliverability Checklist

- [ ] `RESEND_API_KEY` is present in server environment.
- [ ] `EMAIL_FROM` matches a verified domain in Resend.
- [ ] `EMAIL_VERIFICATION_BASE_URL` uses `https://` (not `http://` and not `localhost`).
- [ ] SPF, DKIM, and DMARC DNS records report **Verified** status.
- [ ] Test verification email successfully delivers to an `@charusat.edu.in` student inbox.
- [ ] Test verification link successfully loads the web confirmation page and activates student login.
