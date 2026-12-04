# CampusNav — Google OAuth Cloudflare Quick Tunnel Development Workflow

## Overview & Architecture

CampusNav integrates Google OAuth 2.0 with Gmail readonly access to automatically ingest CHARUSAT campus events. During local development, the backend runs at `http://localhost:4000` (or `http://0.0.0.0:4000`), and Cloudflare Quick Tunnels are used to expose this port to a public HTTPS endpoint (`https://<ephemeral-id>.trycloudflare.com`).

Google OAuth requires **exact, character-for-character matching** between:
1. The **Authorized redirect URIs** list in the Google Cloud Console.
2. The server-authoritative **`GOOGLE_REDIRECT_URI`** in `services/api/.env`.
3. The `redirect_uri` parameter sent in the OAuth authorization URL (`/auth`) and token exchange (`/token`).

---

## Architectural Principles

1. **Single Authoritative Source of Truth:**
   The backend exclusively reads `config.GOOGLE_REDIRECT_URI` from `services/api/.env`.
2. **Host Header Immunity:**
   The server NEVER constructs `redirect_uri` dynamically from `req.headers.host`, `X-Forwarded-Host`, or query parameters. This prevents Host Header injection, DNS cache poisoning, and Open Redirect attacks.
3. **Safe Failures on Unconfigured State:**
   If `GOOGLE_REDIRECT_URI` is missing or blank, `POST /api/v1/integrations/google/connect` returns `{ configured: false }` with a descriptive message, and the callback endpoint halts safely with HTTP 500.
4. **State Integrity:**
   Signed HMAC-SHA256 OAuth state validation binds the session to the requesting CampusNav user and rejects tampering or replays.

---

## Standard Development Lifecycle (Upon Tunnel Start or Restart)

Follow these exact steps whenever starting or restarting a Cloudflare Quick Tunnel:

### Step 1: Start the Quick Tunnel
Open a dedicated terminal window and execute:
```powershell
& "C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel --url http://localhost:4000
```
*(Or if `cloudflared` is in your PATH: `cloudflared tunnel --url http://localhost:4000`)*

### Step 2: Extract the Generated Public Hostname
In the console output of `cloudflared`, look for lines similar to:
```text
2026-10-13T... INF +--------------------------------------------------------------------------------------------+
2026-10-13T... INF |  Your quick Tunnel has been created! Visit it at:                                         |
2026-10-13T... INF |  https://alpha-beta-gamma-delta.trycloudflare.com                                          |
2026-10-13T... INF +--------------------------------------------------------------------------------------------+
```
Copy the full URL (e.g. `https://alpha-beta-gamma-delta.trycloudflare.com`).

### Step 3: Update `services/api/.env`
Open `services/api/.env` and update `GOOGLE_REDIRECT_URI` with the new hostname:
```env
GOOGLE_REDIRECT_URI=https://<your-new-tunnel-hostname>.trycloudflare.com/api/v1/integrations/google/callback
```
*Note: Do not add trailing slashes to the callback path.*

### Step 4: Update Google Cloud Console
1. Navigate to [Google Cloud Console Credentials](https://console.cloud.google.com/apis/credentials).
2. Select your CampusNav project.
3. Under **OAuth 2.0 Client IDs**, click your Web client ID.
4. Scroll down to **Authorized redirect URIs**.
5. Add the exact URI from Step 3:
   ```text
   https://<your-new-tunnel-hostname>.trycloudflare.com/api/v1/integrations/google/callback
   ```
   *(Keep previous entries or remove expired ones. Note that Google OAuth does not permit wildcards like `*.trycloudflare.com` or `http://` for public domains).*
6. Click **Save**. (Changes typically take a few seconds to propagate).

### Step 5: Start / Restart the CampusNav Backend
If the backend is not running, start it:
```powershell
pnpm run dev:api
```
If the backend was already running, restart it so the updated `.env` configuration is reloaded.

### Step 6: Verify Device Port Forwarding
Ensure ADB reverse forwarding is active for the physical Android device (`f1c6dcb5`):
```powershell
adb reverse tcp:4000 tcp:4000
adb reverse tcp:8081 tcp:8081
```

### Step 7: Test OAuth Flow on Physical Device
1. Open CampusNav on the Android device.
2. Navigate to the **Profile** tab.
3. Tap **Connect Google Account**.
4. The system browser opens Google's sign-in / consent screen.
5. Sign in with the CHARUSAT account (e.g. `24it115@charusat.edu.in`).
6. Grant read-only access to Gmail.
7. Google redirects to `https://<tunnel-hostname>.trycloudflare.com/api/v1/integrations/google/callback`.
8. The backend validates state and code, exchanges tokens, saves encrypted credentials, and serves a deep link redirect:
   ```text
   campusnav://google-integration-callback?status=success&email=24it115%40charusat.edu.in&gmailAccess=true
   ```
9. The mobile app returns to the Profile screen displaying:
   - Green badge: **Connected**
   - Linked email: `24it115@charusat.edu.in`
   - Gmail Access: **Active**

---

## Troubleshooting Guide

| Symptom | Root Cause | Solution |
| :--- | :--- | :--- |
| `DNS_PROBE_FINISHED_NXDOMAIN` | The previous Cloudflare tunnel died or was terminated. | Start a new tunnel (Step 1), copy the new hostname, and update `services/api/.env`. |
| `Error 400: redirect_uri_mismatch` | The URI in Google Cloud Console does not match `GOOGLE_REDIRECT_URI` character-for-character. | Compare both strings carefully (ensure scheme is `https://`, no typos in subdomain, exact path `/api/v1/integrations/google/callback`). |
| `Google OAuth configuration is unavailable` | `GOOGLE_REDIRECT_URI`, `GOOGLE_CLIENT_ID`, or `GOOGLE_CLIENT_SECRET` is missing or empty. | Verify `services/api/.env` has all three variables populated and restart the backend. |
| `Invalid or expired OAuth state` | OAuth callback took longer than 15 minutes or state HMAC was corrupted. | Tap **Connect Google Account** in the app again to generate a fresh state parameter. |
| `This Google account is not a supported CHARUSAT account` | The user signed in with an email not in `ALLOWED_EMAIL_DOMAINS`. | Sign in with an institutional `@charusat.edu.in` or `@charusat.ac.in` Google account. |
