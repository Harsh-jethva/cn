# CampusNav Mobile Client (`@campusnav/mobile`)

The mobile client is an Expo React Native application built with TypeScript, targeting physical Android devices and Android emulators.

---

## 1. Development API Environment Configuration

The API base URL is resolved in [`src/config/env.ts`](./src/config/env.ts) via the Expo environment variable `EXPO_PUBLIC_API_URL`.

> **Note**: Expo environment variables prefixed with `EXPO_PUBLIC_` are bundled into JavaScript at build time. When changing `EXPO_PUBLIC_API_URL`, restart Metro (`pnpm --filter @campusnav/mobile android` or `npx expo start --clear`).

### A. Physical Android Device Development (Default)

When `EXPO_PUBLIC_API_URL` is **not specified**, the app defaults to:

```
http://127.0.0.1:4000/api/v1
```

To allow the physical Android device to reach the backend running on your host PC over USB:

```bash
adb reverse tcp:4000 tcp:4000
```

Verify connectivity from the physical Android device via ADB shell:

```bash
adb shell curl http://127.0.0.1:4000/health
```

### B. Android Emulator Development

When developing on an Android Emulator (QEMU virtual network):

1. Create or edit `.env` in `apps/mobile/`:
   ```ini
   EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/api/v1
   ```
2. Restart Metro bundler. QEMU forwards `10.0.2.2` to `localhost` on the host PC.

### C. Production Deployment

Set `EXPO_PUBLIC_API_URL` to the production domain:

```ini
EXPO_PUBLIC_API_URL=https://api.campusnav.charusat.ac.in/api/v1
```

---

## 2. Launching Mobile App

### Start with ADB Reverse (Physical Device):

```bash
adb reverse tcp:4000 tcp:4000
pnpm --filter @campusnav/mobile android
```

---

## 3. Automated Tests & Type Checking

```bash
# Typecheck
pnpm --filter @campusnav/mobile typecheck

# Unit & Integration Tests
pnpm --filter @campusnav/mobile test
```
