# CampusNav — Phase 6B Expo SDK 57 Migration Baseline

**Date:** 2026-09-30  
**Repository:** `C:\Users\DELL\OneDrive\Desktop\cmpv`  
**Purpose:** Pre-migration baseline audit before upgrading `@campusnav/mobile` from Expo SDK 52 to Expo SDK 57.

---

## 1. Environment & Runtime Baseline

| Component                 | Baseline Version / Status                              |
| :------------------------ | :----------------------------------------------------- |
| **Node.js**               | `v24.16.0` (Engine requirement: `>=20.0.0`)            |
| **pnpm**                  | `11.24.0` (Engine requirement: `>=9.0.0`)              |
| **Monorepo Architecture** | pnpm workspaces (`packages/*`, `services/*`, `apps/*`) |
| **Build Status**          | **PASS** (6/6 workspace projects compiling cleanly)    |
| **Lint Status**           | **PASS** (0 ESLint errors across all packages)         |
| **Format Status**         | **PASS** (100% Prettier compliant)                     |
| **Total Automated Tests** | **180 / 180 passing** (100% pass rate)                 |

---

## 2. Pre-Migration Dependency Inventory (SDK 52 Baseline)

### `@campusnav/mobile` Core & Native Modules

| Package                              | Baseline Version in `package.json` | Installed Version |
| :----------------------------------- | :--------------------------------- | :---------------- |
| **`expo`**                           | `~52.0.0`                          | `52.0.49`         |
| **`react-native`**                   | `0.76.9`                           | `0.76.9`          |
| **`react`**                          | `18.3.1`                           | `18.3.1`          |
| **`@types/react`**                   | `~18.3.12`                         | `18.3.12`         |
| **`react-native-maps`**              | `1.18.0`                           | `1.18.0`          |
| **`react-native-safe-area-context`** | `4.12.0`                           | `4.12.0`          |
| **`expo-location`**                  | `~18.0.10`                         | `18.0.10`         |
| **`expo-sqlite`**                    | `~15.1.4`                          | `15.1.4`          |
| **`expo-file-system`**               | `~18.0.12`                         | `18.0.12`         |
| **`expo-secure-store`**              | `~14.0.1`                          | `14.0.1`          |
| **`expo-status-bar`**                | `~2.0.0`                           | `2.0.0`           |
| **`babel-preset-expo`**              | `~12.0.12`                         | `12.0.12`         |
| **`@babel/runtime`**                 | `^7.25.0`                          | `7.26.9`          |

---

## 3. Pre-Migration Physical Android Verification

| Item                          | Value / Status                                                   |
| :---------------------------- | :--------------------------------------------------------------- |
| **Device Model**              | OnePlus Nord CE4 (`CPH2613`)                                     |
| **Android OS**                | Android 16 (API Level 36)                                        |
| **ADB Identifier**            | `f1c6dcb5`                                                       |
| **ADB Reverse Ports**         | `tcp:4000` (Fastify API) & `tcp:8081` (Metro) active             |
| **Expo Go Version on Device** | Expo Go SDK 57 (Caused SDK mismatch warning with SDK 52 project) |
| **API Health**                | HTTP 200 `{"status":"UP","service":"CampusNav API"}`             |
| **App Execution**             | App launches and runs; full flow verified in Phase 6A acceptance |

---

## 4. Subsystem Baseline Pass Status

- **Guest Access:** PASS
- **Authentication & Registration:** PASS
- **Single-Use Email Verification:** PASS
- **Profile & Keystore Persistence:** PASS
- **Campus Facilities Directory:** PASS
- **Campus Events Subsystem:** PASS
- **Outdoor A\* Navigation Engine:** PASS
- **GPS Location Service:** PASS
- **Field Survey & Offline SQLite:** PASS
- **Admin Governance:** PASS
- **Application Security & OWASP:** PASS
- **Data Trust & Synthetic Tagging:** PASS

---

## 5. Target Migration Specification (SDK 57)

- **Target Expo SDK:** `~57.0.26`
- **Target React Native:** `0.86.3`
- **Target React:** `19.2.3`
- **Target React Native Maps:** `1.27.2`
- **Target Safe Area Context:** `~5.7.0`
- **Target Expo Modules:** `~57.0.x` official bundled versions
