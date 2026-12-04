# CampNav — Memory / Session Log

**Purpose:** This file is how one AI session hands off to the next. If you are an AI agent starting work on this project, **read this file first**, top entry down, before touching any code. It tells you what was already done, what decisions are locked in, and exactly where to pick up.

---

## HOW TO USE THIS FILE (read this part every time)

1. **Before starting work:** read the most recent entry at the top. Check `phase.md` for current task statuses to confirm nothing has changed outside this log.
2. **While working:** if you make a decision that affects `prd.md`, `architecture.md`, `design.md`, or `rules.md`, update that file directly — don't just log it here. This file logs *what happened*, the other files hold *current truth*.
3. **Before ending your session (always, even if the task felt small):** add a new entry at the **top** of the log below, using the template. Be specific — "worked on events" is useless to the next session; "implemented POST /events/:id/register endpoint, tested happy path, did not yet add duplicate-registration check" is useful.
4. **Never delete old entries.** This is a running history, not a status board — `phase.md` is the status board.

### Entry Template

```
## [YYYY-MM-DD] — Session Summary

**Worked on:** (which module/file/feature)
**Completed:**
- (specific, checkable items)
**In progress / left unfinished:**
- (exactly where you stopped, and why — e.g. blocked, ran out of time, needs a decision)
**Decisions made this session:**
- (anything you decided that isn't already in prd.md/architecture.md — then also add it there)
**Next step (be specific):**
- (the exact next action the next session should take — file, function, or task)
**Model(s) used:** (which AI model(s), per rules.md priority list)
```

---

## [2026-12-03] — Phase 5: Cross-Package Verification & Honest Status Report

**Worked on:** Verification runs across all 6 monorepo workspaces, read-only GIS/routing checks, `adb` check, `map_files/phase.md`, `map_files/memory.md`.
**Completed:**
- Verified all 6 packages after final edits:
  - `@campusnav/config`: `build`, `typecheck`, `lint` all exit `0`.
  - `@campusnav/shared`: `build`, `typecheck`, `lint` exit `0`; `vitest`: `7 passed (7)` files, `33 passed (33)` tests.
  - `@campusnav/navigation`: `build`, `typecheck`, `lint` exit `0`; `vitest`: `3 passed (3)` files, `33 passed (33)` tests.
  - `@campusnav/admin`: `build`, `typecheck`, `lint` exit `0`; `vitest`: `4 passed (4)` files, `17 passed (17)` tests.
  - `@campusnav/api`: `build` & `typecheck` exit `0`; `lint` exited `1` (`20 problems: 8 errors, 12 warnings` solely in scripts `migrate-canonical-ids.ts`, `seed-charusat-gis.ts`, `staging-simulation.ts`); full `vitest --fileParallelism=false --pool=threads`: `1 failed | 15 passed (16)` files, `1 failed | 210 passed (211)` tests (sole failure: pre-existing `tests/event-ingestion.test.ts` test #2 `Expected: "NON_EVENT"`, `Received: "UNCERTAIN"`).
  - `@campusnav/mobile`: `typecheck` & `lint` exit `0`; `vitest`: `19 passed (19)` files, `100 passed (100)` tests (including `live-guidance`, `map-phase2`, `phase3b-reroute-offline`, `zero-trace`, `phase4-polish-and-fixes`).
- Read-only `node scripts/validate-phase0-gis.mjs` (`strict=false`) exit `0`: `22` buildings, `88` nodes (expected missing provenance until field survey), `108` edges, `3` gates, `2` components, `9` reachable / `13` blocked facilities.
- Verified 5 candidate field-walk routes against the planarized graph (`GATE-01 -> ADMIN` `240m`/`7` steps, `GATE-01 -> MTIN` `828m`/`10` steps farthest reachable, `ADMIN -> DEPSTAR` `85.64m`/`5` steps, `GATE-01 -> IIIM` `697.56m`/`10` steps outer waypoint, `GATE-01 -> CANTEEN` `NO_ROUTE`).
- Confirmed `adb` is not installed on this host (`False`).
**Unverified / Owner Pending:**
- Local MongoDB GIS load (`seed-charusat-gis.ts`, `migrate-canonical-ids.ts`, `admin:provision`), Android emulator `adb` QA (Phase 2), and the 5-route physical CHARUSAT campus field walk (`map_files/field-walk-checklist.md`) — kept pending owner.
- Pre-existing `@campusnav/api` lint errors in 3 script files and `event-ingestion.test.ts` test #2 (`EventClassifier` classification).
**Next step (be specific):**
- Owner to execute local DB GIS load, install EAS APK or Android SDK, complete physical device QA + 5-route field walk per `map_files/field-walk-checklist.md`, and confirm blockers in `map_files/phase.md`.
**Model(s) used:** Gemini 4 (Antigravity)

## [2026-12-03] — Phase 4: Scoped Student Flow Polish, Survey Auth Sync & Preferences Persistence

**Worked on:** `packages/shared/src/dtos/auth.dto.ts`, `services/api/src/routes/auth.router.ts`, `services/api/src/controllers/auth.controller.ts`, `services/api/src/services/auth.service.ts`, `services/api/src/services/directory.service.ts`, `apps/mobile/src/utils/navigation-eligibility.ts`, `apps/mobile/src/utils/uuid.ts`, `apps/mobile/src/services/preferences-store.service.ts`, `apps/mobile/src/services/survey-sync.service.ts`, `apps/mobile/src/services/auth.api.ts`, `apps/mobile/src/state/auth.context.tsx`, `apps/mobile/src/navigation/AppNavigator.tsx`, `apps/mobile/src/screens/HomeScreen.tsx`, `apps/mobile/src/screens/SearchScreen.tsx`, `apps/mobile/src/screens/LocationDetailScreen.tsx`, `apps/mobile/src/screens/NavigationScreen.tsx`, `apps/mobile/src/screens/ProfileScreen.tsx`, `apps/mobile/src/screens/SurveyQueueScreen.tsx`, `apps/mobile/src/screens/BuildingSurveyScreen.tsx`, `apps/mobile/src/screens/EntranceSurveyScreen.tsx`, `apps/mobile/src/screens/PathSurveyScreen.tsx`, `services/api/tests/{auth,field-survey,directory}.test.ts`, `apps/mobile/tests/phase4-polish-and-fixes.test.ts`.
**Completed:**
- Added `isBuildingNavigable()` and updated `DirectoryService.isNavigationAvailable()`, `SearchScreen`, `LocationDetailScreen`, and `HomeScreen` so reachable CHARUSAT GIS buildings (`REACHABLE_APPROACH`, `REACHABLE_OUTER_WAYPOINT`, 0 physical doors) are navigable with honest disclaimers while `BLOCKED_NO_TRACEABLE_PATH` and `needsReview` items remain blocked.
- Wired `OriginPickerModal` (`GATE-01` prompt) in `NavigationScreen.tsx` when route calculation fails due to outside-campus bounds or `>150m` network distance, plus `exitNavigationSignal` from `AppNavigator.tsx` for clean hardware-Back shutdown of live GPS guidance.
- Added RFC-4122 `generateUuidV4()`, removed hardcoded `'surveyor_mobile'` identity in all 3 survey capture screens (now uses `useAuth().user`), added authenticated `syncPendingSurveyObservations()` helper wired in `SurveyQueueScreen.tsx`, and added JWT identity spoof-resistance test #8 in `services/api/tests/field-survey.test.ts`.
- Replaced misleading problem-report messaging in `LocationDetailScreen.tsx` with honest device-local labels (`"Device Only"`, `"not sent to campus servers"`) and non-GPS SQLite `local_issue_notes` storage.
- Added `PATCH /api/v1/auth/me` (`accessibilityPreference: boolean`), updated `GET /api/v1/auth/me` to return full `UserPublicProfile`, built `PreferencesStoreService` (`campusnav_app.db`), synced `AuthContext.accessibilityPreference` across `ProfileScreen` and `NavigationScreen`.
- Verified after final edits:
  - `@campusnav/shared`: `tsc -b` exit `0`, `vitest run` (`7 files, 33 passed (33)`).
  - `@campusnav/api typecheck`: exit `0`; filtered suites (`auth.test.ts` `16`, `field-survey.test.ts` `8`, `directory.test.ts` `19`, `phase1-gis-seed.test.ts` `11`, `navigation-routing.test.ts` `37`): `5 files, 91 passed (91)`.
  - `@campusnav/mobile typecheck`: exit `0`; `lint`: exit `0`; `vitest run`: `19 files, 100 passed (100)` (including `phase4-polish-and-fixes.test.ts` `5/5` and `zero-trace.test.ts` `2/2`).
**Unverified:**
- Remaining non-Phase-4 `@campusnav/api` test files (such as pre-existing `event-ingestion.test.ts`) were not re-run in this pass; `@campusnav/admin` was untouched and not re-run.
- Physical-device / emulator UI walkthrough, real SQLite disk persistence, and field walk (`map_files/field-walk-checklist.md`) remain pending owner / Phase 5 verification.
**Next step (be specific):**
- Run Phase 5 full cross-package verification (exact raw counts across `@campusnav/shared`, `@campusnav/navigation`, `@campusnav/config`, `@campusnav/api`, `@campusnav/admin`, `@campusnav/mobile`) and prepare emulator/real-device verification report once approved.
**Model(s) used:** Gemini 4 (Antigravity)

## [2026-12-03] — Fix Real-Graph Maneuvers & Duplicate Edge Vertices (`@campusnav/navigation`)

**Worked on:** `packages/navigation/src/charusat-astar-router.ts`, `packages/navigation/src/maneuver-generator.ts`, `packages/navigation/src/charusat-routing.test.ts`, `services/api/tests/navigation-routing.test.ts`.
**Completed:**
- Fixed `CharusatAStarRouter.reconstructRoute()` to deduplicate repeated consecutive vertices inside edge geometries and at junctions.
- Updated `ManeuverGenerator.generateManeuvers()` to drop zero-length/sub-meter (`< 1m`) stubs before bearing calculation and merge collinear straight/gentle segments (`<= 30°` local / `<= 45°` cumulative bend), eliminating phantom `0m` turns and false `0°`-North turns on real CHARUSAT routes while detecting gradual rounded corners (`> 45°`).
- Verified real `GATE-01` routes (`CHARUSAT-LOC-ADMIN`: `7` steps summing `240.48m`; `DEPSTAR`: `8` steps; `IIIM`: `10` steps — zero `0m` pre-arrival steps).
- Rebuilt `@campusnav/navigation` (`tsc -b`, exit `0`) and verified:
  - `@campusnav/navigation typecheck` & `vitest`: `3` files, `33 passed (33)` (including new tests #17–#18).
  - `@campusnav/api typecheck`: exit `0`.
  - `@campusnav/api` routing subset (`tests/navigation-routing.test.ts`, `tests/spatial.test.ts`, `tests/phase1-gis-seed.test.ts`): `3` files, `54 passed (54)` (including new Scenario 37).
**Unverified:**
- Full `@campusnav/api` non-routing suites were not re-run in this pass (only `@campusnav/navigation` + routing/GIS API suites).
- Remaining owner/Phase 4 checks flagged from advisor note: auto-opening `OriginPickerModal` (`GATE-01`) on `ORIGIN_OUTSIDE_CAMPUS` in `NavigationScreen.tsx`, confirming `REROUTE_COOLDOWN_MS` (`15000ms` vs `10000ms`), and owner DB load + physical/emulator QA.
**Next step (be specific):**
- Draft Phase 4 implementation plan when requested by owner.
**Model(s) used:** Gemini 4 (Antigravity)

## [2026-12-03] — Phase 3B: Off-Route Rerouting, Versioned Offline SQLite Cache & Zero-Trace Privacy Tests

**Worked on:** `apps/mobile/src/config/navigation-thresholds.ts`, `apps/mobile/src/navigation/live-guidance-engine.ts`, `apps/mobile/src/services/navigation-cache.service.ts`, `apps/mobile/src/services/navigation.api.ts`, `apps/mobile/src/state/auth.context.tsx`, `apps/mobile/src/components/map/LiveGuidanceOverlay.tsx`, `apps/mobile/src/screens/NavigationScreen.tsx`, `apps/mobile/tests/phase3b-reroute-offline.test.ts`, `apps/mobile/tests/zero-trace.test.ts`.
**Completed:**
- Added `OFF_ROUTE_CONFIRMATION_COUNT: 3`, `REROUTE_COOLDOWN_MS: 15000`, and `ROUTE_CACHE_TTL_MS: 7200000` (`2h`) to `NAVIGATION_THRESHOLDS`.
- Extended `stepGuidanceState()` and added `applyRerouteToGuidanceState()` in `live-guidance-engine.ts` with `NavigationState.OFF_ROUTE_WAITING`, 3-fix consecutive off-route confirmation (`crossTrackMeters > 25m`), low-accuracy GPS jitter immunity (`accuracyMeters > 30m`), and 15s reroute cooldown.
- Created `NavigationCacheService` backed by `expo-sqlite` (`campusnav_nav_cache.db`):
  - Caches `CampusMapFeaturesData` keyed by `datasetVersion` (`campus_features_cache`) paired with `fetchCampusMapFeaturesWithEtag()` (`If-None-Match` + HTTP `304` handling) and honest offline fallback.
  - Caches manually picked `GATE` / `GRAPH_NODE` / `MANUAL_VENUE` routes with TTL expiry (`cached_manual_route`) while enforcing a fail-closed RAM-only guard rejecting any GPS-origin route (`originType === 'GPS'`, `OriginSource.LIVE_GPS`, `originAccuracyMeters`, or unverified source).
  - Extracted `performLogoutCleanup()` in `auth.context.tsx` and wired `clearCachedRoutes()` on cancel/exit, arrival, logout, and GPS reroute in `NavigationScreen.tsx` + `LiveGuidanceOverlay.tsx`.
- Added `apps/mobile/tests/phase3b-reroute-offline.test.ts` (`7` tests) and `apps/mobile/tests/zero-trace.test.ts` (`2` tests failing if sentinel GPS coordinates or accuracy reach SQLite, SecureStore, FileSystem, or `console.*`).
- Verified after final edits:
  - `@campusnav/mobile typecheck`: exit `0`.
  - `@campusnav/mobile lint`: exit `0`.
  - `@campusnav/mobile test`: `18` files, `95 passed (95)` (`tests/phase3b-reroute-offline.test.ts` `7/7`, `tests/zero-trace.test.ts` `2/2`, `tests/live-guidance.test.ts` `5/5`, `tests/navigation.test.ts` `13/13`, `tests/map-phase2.test.ts` `7/7`, plus all existing suites).
**Unverified:**
- Live on-device/emulator off-route walk, offline tile behavior, and real SQLite database runtime (`unverified` — Android SDK/emulator not installed on this PC; Phase 2 remains `In progress, emulator QA pending (owner)`).
**Next step (be specific):**
- Draft Phase 4 plan (scoped map/student-path polish, survey sync auth token + server identity from JWT, local-only problem report labels, persisted accessibility toggle) after owner review.
**Model(s) used:** Gemini 4 (Antigravity)

## [2026-12-02] — Phase 3A: Live Guidance State Machine & Foreground GPS Watch

**Worked on:** `apps/mobile/src/config/navigation-thresholds.ts`, `apps/mobile/src/navigation/live-guidance-engine.ts`, `apps/mobile/src/services/location.service.ts`, `apps/mobile/src/components/map/LiveGuidanceOverlay.tsx`, `apps/mobile/src/screens/NavigationScreen.tsx`, `apps/mobile/tests/live-guidance.test.ts`.
**Completed:**
- Created centralized `NAVIGATION_THRESHOLDS` (`MAX_USABLE_GPS_ACCURACY_M: 30`, `ARRIVAL_RADIUS_M: 15`, `MANEUVER_ADVANCE_RADIUS_M: 12`, `OFF_ROUTE_DISTANCE_M: 25`).
- Added `watchForegroundPosition()` to `LocationService` (`Location.watchPositionAsync` in RAM only, zero console logging or disk storage, clean `remove()`).
- Implemented pure `createInitialGuidanceState()` and `stepGuidanceState()` in `live-guidance-engine.ts` (segment projection + cross-track remaining distance, monotonic maneuver progression, low-accuracy jitter filtering, `NavigationState.ARRIVED`).
- Built `LiveGuidanceOverlay.tsx` and wired foreground `AppState` pause/resume + arrival `textualGuidance` into `NavigationScreen.tsx` (without starting Phase 3B rerouting or SQLite caching).
- Verified after final edits:
  - `@campusnav/mobile typecheck`: exit `0`.
  - `@campusnav/mobile test`: `16` files, `86 passed (86)` (including `tests/live-guidance.test.ts` 5/5: happy-path walk, jitter, wrong-way walk, stationary user, zero-trace `watchForegroundPosition`).
**Unverified:**
- Physical/emulator GPS walk testing (`unverified` — Android SDK/Emulator not installed on this PC; Phase 2 remains `In progress, emulator QA pending (owner)`).
**Next step (be specific):**
- Draft Phase 3B plan (off-route detection with confirmation count & cooldown, and SQLite dataset/route caching) when approved.
**Model(s) used:** Gemini 4 Hydrogen (Medium)

## [2026-12-02] — Admin Token Revocation, Password Literal Cleanup & Full API Test Run

**Worked on:** `services/api/src/scripts/provision-admin.ts`, `services/api/tests/phase1-gis-seed.test.ts`, `services/api/tests/event-ingestion.test.ts`.
**Completed:**
- Updated `provision-admin.ts` to revoke all non-revoked `RefreshTokenModel` documents for `existingUser._id` when updating an admin password (note: existing stateless JWT access tokens remain valid until their 15-minute `JWT_EXPIRES_IN` expiry). Added test #11 in `phase1-gis-seed.test.ts` verifying refresh token revocation.
- Removed plaintext old default password from `phase1-gis-seed.test.ts` line 316 (constructed at runtime); repo-wide search confirmed `0` remaining occurrences.
- Fixed `tests/event-ingestion.test.ts` test #3 one-line expectation typo (`NON_EVENT` → `UNCERTAIN` matching its title `'3. UNCERTAIN email: ...'`), and isolated Gmail tests #24 & #25 from developer `.env` by temporarily setting fake `config.GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` in test `try/finally`.
- Ran full `@campusnav/api` suite (`--fileParallelism=false --pool=threads`): `15` files passed, `1` failed (`205 passed, 1 failed` out of `206`).
- **Known failure:** `tests/event-ingestion.test.ts` test `2. Confident NON_EVENT email: Grade / fee notice with zero event signals` (`Expected: "NON_EVENT"`, `Received: "UNCERTAIN"`; `EventClassifier` left untouched).
**Unverified:**
- Phase 2 Android emulator QA (`phase.md` remains `In progress, emulator QA pending (owner)`).
**Next step (be specific):**
- Owner to execute local MongoDB GIS seed + migration runbook and Phase 2 Android emulator QA.
**Model(s) used:** Gemini 4 Hydrogen (Medium)

## [2026-12-02] — `SEED_DEV_FIXTURES` Gate, `NODE_ENV` Warning, Admin Test Cleanup & Full Suite Run

**Worked on:** `packages/config/src/env.ts`, `services/api/src/server.ts`, `apps/admin/tests/auth.test.ts`, `services/api/tests/phase1-gis-seed.test.ts`.
**Completed:**
- Added `SEED_DEV_FIXTURES` to `envSchema` accepting only exact `'true'` (`'false'`, `''`, `'0'`, unset → `false`), rebuilt `@campusnav/config`, added startup `NODE_ENV` unset warning in `server.ts`, and gated `seedInitialDatabaseIfEmpty()` on `NODE_ENV === 'development' && SEED_DEV_FIXTURES`.
- Replaced old default password in `apps/admin/tests/auth.test.ts` with fake placeholder; repo-wide search confirmed only `services/api/tests/phase1-gis-seed.test.ts:316` (negative test) contains it.
- Audited `provision-admin.ts`: confirmed it uses `bcryptjs.compare(password, existingUser.passwordHash)` (tested in `phase1-gis-seed.test.ts` test #10), and confirmed it does **not** revoke `RefreshTokenModel` sessions on password change (proposed fix + test documented, not applied).
- Ran full suites after all edits:
  - `@campusnav/api test`: `15` passed, `1` failed (`201 passed, 4 failed` out of `205` — all 4 failures pre-existing in `tests/event-ingestion.test.ts` [tests 2, 3, 24, 25]).
  - `@campusnav/mobile test`: `15 files, 81 passed (81)`.
  - `@campusnav/admin test`: `4 files, 17 passed (17)`.
**Unverified / Proposed Only:**
- `RefreshTokenModel` revocation inside `provision-admin.ts` (proposed only, awaiting approval).
- Phase 2 Android emulator QA (`phase.md` remains `In progress, emulator QA pending (owner)`).
**Next step (be specific):**
- Owner to approve `RefreshTokenModel` revocation in `provision-admin.ts` if desired, and complete Phase 2 emulator QA.
**Model(s) used:** Gemini 4 Hydrogen (Medium)

## [2026-12-02] — Legacy Routing Disabled, Synthetic Fixture Filtering & `provision-admin.ts` Hardening

**Worked on:** `services/api/src/controllers/navigation.controller.ts`, `services/api/src/services/spatial.service.ts`, `services/api/src/scripts/provision-admin.ts`, `.env.example`, `services/api/tests/phase1-gis-seed.test.ts`.
**Completed:**
- Disabled legacy `SpatialService.calculateRoute()` fallback whenever canonical GIS metadata is active (except explicit `NODE_ENV === 'test' && ALLOW_LEGACY_ROUTING_TEST_ONLY === 'true'`).
- Filtered `SYNTHETIC_TEST_FIXTURE` out of `SpatialService.listLocations()`, `getLocationById()`, and `loadGraphNetwork()` whenever `CampusMetadataModel` (`key: 'active'`) exists, regardless of `NODE_ENV`.
- Removed hardcoded default email/password from `provision-admin.ts`; now requires `ADMIN_EMAIL` and `ADMIN_PASSWORD` from env/options/TTY prompt, enforces `>= 12` chars, rejects the deprecated default password (via SHA-256 check), and added empty placeholders to `.env.example`.
- Verified after final edits:
  - `@campusnav/api typecheck`: exit `0`.
  - `tests/phase1-gis-seed.test.ts` (8/8) + `tests/spatial.test.ts` (6/6): `14 passed (14)`.
  - `@campusnav/mobile typecheck`: exit `0`; `@campusnav/mobile test`: `15 files, 81 passed (81)`.
- Also ran full `@campusnav/api test` earlier (`14 files, 198 passed`, with 4 pre-existing failures in `tests/event-ingestion.test.ts` [tests 2, 3, 24, 25]).
**Unverified / Proposed Only:**
- `SEED_DEV_FIXTURES=true` + unset `NODE_ENV` warning diff plan proposed only (not applied).
- Phase 2 Android emulator QA (`phase.md` remains `In progress, emulator QA pending (owner)`).
**Next step (be specific):**
- Owner to approve `SEED_DEV_FIXTURES` diff plan if desired, rotate local admin password if needed, and complete Phase 2 emulator QA.
**Model(s) used:** Gemini 4 Hydrogen (Medium)

## [2026-12-02] — Read-Only Security & Fixture Isolation Audit

**Worked on:** Read-only code inspection of `CampusRoutingService`, `SpatialService`, `NavigationController`, `provision-admin.ts`, and `packages/config/src/env.ts`. No scripts run, no feature code edited.
**Completed:**
- Traced `POST /api/v1/navigation/routes`: `CampusRoutingService` uses only the planarized GeoJSON graph (`ROUTING_GRAPH_NODES_PATH`, `ROUTING_GRAPH_EDGES_PATH`, `ROUTING_ENTRANCE_REGISTRY_PATH`), **but** `NavigationController.calculateCampusRoute` still delegates legacy `{ destination.locationId || origin.coordinates }` payloads to `SpatialService.calculateRoute()`, which reads MongoDB `PedestrianNodeModel`/`PedestrianEdgeModel` (including `node-origin-001`, `node-cspit-portico`, `edge-path-001`).
- Confirmed `SpatialService.listLocations()`, `getLocationById()`, `loadGraphNetwork()`, and `calculateRoute()` do not filter `source: 'SYNTHETIC_TEST_FIXTURE'`, so `VERIFIED` synthetic fixtures can reach those responses if present in MongoDB. Proposed fix documented without applying.
- Confirmed `provision-admin.ts` reads `ADMIN_EMAIL`/`ADMIN_PASSWORD` env vars with a hardcoded fallback default when unset.
- Confirmed `NODE_ENV` defaults to `'development'` in `packages/config/src/env.ts` line 9.
**Unverified:** None (all findings directly read from source files).
**Next step (be specific):**
- Owner to decide whether to apply the `SYNTHETIC_TEST_FIXTURE` exclusion to `SpatialService` / disable legacy `calculateRoute` fallback, and execute Phase 2 emulator QA.
**Model(s) used:** Gemini 4 Hydrogen (Medium)

## [2026-12-02] — Owner Local GIS Load Runbook, .gitignore & Test Audit

**Worked on:** `.gitignore`, owner GIS load & migration runbook, credential/user-creation audit on `seed-charusat-gis.ts` & `migrate-canonical-ids.ts`, and `needs-review-and-error-boundary.test.ts` classification. No feature code or DB writes executed.
**Completed:**
- Confirmed `mongodump` is not installed on this machine; documented stop-MongoDB + copy `--dbpath` backup instructions.
- Confirmed `seed-charusat-gis.ts` and `migrate-canonical-ids.ts` contain zero `UserModel`, password, credential, or admin-account creation (only `bldg_admin`/`bldg-admin-001` building ID mappings).
- Added explicit `services/api/data/migrations/` entry to `.gitignore` (alongside existing `data/`).
- Classified all 4 tests in `apps/mobile/tests/needs-review-and-error-boundary.test.ts` (3 execute runtime logic, 1 reads screen source text).
**Unverified:**
- Live local MongoDB seed + migration execution (`unverified` — intentionally not run per owner instruction).
- Phase 2 Android emulator QA (`unverified` — `phase.md` stays `In progress, emulator QA pending (owner)`).
**Next step (be specific):**
- Owner to execute backup → `seed-charusat-gis.ts` → `migrate-canonical-ids.ts` → `curl.exe` check on local MongoDB, then run Phase 2 Android emulator QA.
**Model(s) used:** Gemini 4 Hydrogen (Medium)

## [2026-12-02] — Needs-Review Enforcement, ErrorBoundary Hardening & Render-Test Audit

**Worked on:** `packages/shared` (`directory.dto.ts`, `event.dto.ts`), `services/api` (`directory.service.ts`, `event.service.ts`, `tests/phase1-gis-seed.test.ts`), `apps/mobile` (`utils/navigation-eligibility.ts`, `components/ErrorBoundary.tsx`, `screens/SearchScreen.tsx`, `DirectoryScreen.tsx`, `LocationDetailScreen.tsx`, `EventListScreen.tsx`, `tests/needs-review-and-error-boundary.test.ts`).
**Completed:**
- Propagated `needsReview` & `reviewReason` in `DirectoryService` & `EventService` and forced `navigationAvailable = false` when `needsReview` is true or `buildingId` is missing.
- Created `getItemNavigationStatus()` and wired it into `SearchScreen`, `DirectoryScreen`, `LocationDetailScreen`, and `EventListScreen` so `needsReview` displays `"Needs review"` and missing building displays `"No building linked"` with no Navigate button.
- Hardened `ErrorBoundary.tsx` to call `console.error` only when `__DEV__` is true and display a generic fallback message in production (`!__DEV__`).
- Verified after final edits:
  - `services/api` `typecheck` (exit `0`) and `vitest run tests/phase1-gis-seed.test.ts` (`5 passed (5)`, including test #5 for `/directory` and `/events` `needsReview` & `navigationAvailable=false`).
  - `apps/mobile` `typecheck` (exit `0`) and `vitest run` (`15` files, `81 passed (81)`, including `tests/needs-review-and-error-boundary.test.ts` 4/4).
**Unverified / Not Possible in Current Setup:**
- **Render-level React Native tests (`DestinationSheet` & `StaticCampusLayers` render-count spy):** `apps/mobile/package.json` does not include `react-test-renderer` or `@testing-library/react-native`, so component-tree render tests could not be run in Vitest without installing new packages.
- **Android Emulator QA:** `adb` and Android Emulator are not installed (`phase.md` Phase 2 remains `In progress, emulator QA pending (owner)`).
**Next step (be specific):**
- Owner to run `migrate-canonical-ids.ts` on local MongoDB using the documented backup → dry-run → review → run → rollback steps, and complete Android emulator QA for Phase 2 before starting Phase 3A.
**Model(s) used:** Gemini 4 Hydrogen (Medium)

## [2026-12-02] — Phase 2: Map Rendering Refactor & Tests (Emulator QA Unverified)

**Worked on:** Phase 2 (`apps/mobile/src/components/map/*`, `apps/mobile/src/screens/NavigationScreen.tsx`, `apps/mobile/tests/map-phase2.test.ts`).
**Completed:**
- Verified `react-native-maps@1.27.2` Android source (`MapPolygon.java` & `MapPolygonManager.java`): `lineDashPattern` IS supported on Android Google Maps via `Dash`/`Gap` `PatternItem` and `strokePattern`.
- Split `NavigationScreen.tsx` into `StaticCampusLayers.tsx` (`React.memo`), `ActiveRouteLayer.tsx`, `DestinationSheet.tsx`, `MapLegendModal.tsx`, `OriginPickerModal.tsx`, and `origin-resolver.ts`.
- Added always-visible non-colour status cues (`↗` Approach, `◎` Outer Waypoint, `⊘` Blocked, `⚠` Needs Review) on each building without tapping, plus clutter-safe thin paths (`strokeWidth: 2` verified / `1.5` dashed CAD, `zIndex: 1`).
- Enforced honest wording (`"Approach point, not a verified entrance"`, `"Outer waypoint"`, `"No traceable path yet"`, `"Needs review"`, `"No building linked"`, `"Step-free data unverified"`), disabled Navigate for blocked/needs-review/unlinked items, removed `[72.82, 22.59]` fallback origin, and removed coordinate/accuracy logging.
- Switched `MapView` to `useRef<MapView>` (`animateToRegion` / `fitToCoordinates`).
- Ran `@campusnav/mobile typecheck` (exit `0`) and `@campusnav/mobile test`: `14` test files, `77 passed (77)` (including `tests/map-phase2.test.ts` 7/7 and `tests/navigation.test.ts` 13/13).
**Unverified (could not be tested in this session):**
- **Android Emulator / Physical Device QA (`unverified`)**: `adb` and Android Emulator (`%LOCALAPPDATA%\Android\Sdk`) are not installed on this PC. Live tile rendering, dashed polygon rendering on Google provider, physical polygon tap opening `DestinationSheet`, and `fitToCoordinates` route fitting on Android could not be executed.
**Next step (be specific):**
- Install Android Studio / Android SDK + Emulator (or connect a physical Android device) and run the Phase 2 emulator checklist (`map loads with tiles`, `polygon tap opens the sheet`, `a route fits the screen`), or proceed to Phase 3A planning if approved.
**Model(s) used:** Gemini 4 Hydrogen (Medium)

## [2026-12-02] — Phase 1: GIS Seeder, ID Migration & Enriched `/navigation/features`

**Worked on:** Phase 1 (`@campusnav/shared`, `services/api` models/scripts/controller/service, `apps/mobile/src/services/navigation.api.ts`, `data/campus/entrances.*`, `services/api/tests/phase1-gis-seed.test.ts`).
**Completed:**
- Added `FacilityCapabilityStatus`, `CampusGateFeature`, `CampusBoundaryFeature`, `CampusMapFeaturesPayload`, and `capabilityStatus`/`needsReview` fields in `packages/shared` and Mongoose models (`BuildingModel`, `FacilityModel`, `EventModel`, `CampusMetadataModel`).
- Implemented idempotent `services/api/src/scripts/seed-charusat-gis.ts` (`--dry-run`, SHA-256 `datasetVersion: charusat-gis-217cfbc6fb43ef3a`, 22 buildings, 88 nodes with `DERIVED_FROM_PLANARIZED_EDGES` + `UNVERIFIED`, 108 edges, 3 gates, campus boundary, capability registry). Verified `seed-charusat-gis.ts --dry-run` CLI (exit `0`).
- Implemented `services/api/src/scripts/migrate-canonical-ids.ts` (`--dry-run`, snapshot backup + `--rollback`, approved mappings, `NEEDS_REVIEW` isolation for `bldg_cspit`, `evt-techfest-2026`, `fac-campus-food-court`, `fac-sports-pavilion`, KRC unlinking + Boys' Hostel gap).
- Enriched `GET /api/v1/navigation/features` (`SpatialService.getMapFeatures()` + `NavigationController.getMapFeatures()`) with `gates`, `campusBoundary`, `capabilityStatus`, `datasetVersion`, `ETag`/`304 Not Modified`, and exclusion of `SYNTHETIC_TEST_FIXTURE` & `needsReview: true`.
- Updated `apps/mobile/src/services/navigation.api.ts` (`bldg_i2im -> CHARUSAT-LOC-IIIM`, removed `bldg_cspit`/`cspit` auto-mapping) and corrected `ent_i2im_main` in `data/campus/entrances.json`/`.geojson`.
- Verified after final edits:
  - `vitest run tests/phase1-gis-seed.test.ts tests/spatial.test.ts` (with local cached `mongod`): `10 passed (10)` across 2 files.
  - `apps/mobile` `vitest run tests/navigation.test.ts`: `13 passed (13)`.
  - `pnpm --filter @campusnav/api typecheck` & `pnpm --filter @campusnav/mobile typecheck`: exit `0`.
**Unverified (not run in this session):**
- Full monorepo `pnpm run test` / `pnpm run lint` across all other test suites (`unverified`).
- Live MongoDB seed execution against a persistent staging DB (`unverified` — tested in `MongoMemoryServer`).
**Next step (be specific):**
- Plan Phase 2 (Map rendering in `NavigationScreen.tsx`: split components, memoized static layers, `MapView` ref camera control, tappable footprints, destination sheet, remove hardcoded `[72.82, 22.59]` fallback).
**Model(s) used:** Gemini 4 Hydrogen (Medium)

## [2026-12-02] — Phase 0 Pre-Phase-1 Fixes & Phase 1 Plan Ready

**Worked on:** Pre-Phase-1 validation hardening, folder rename (`map_fiels` -> `map_files`), planarized node provenance analysis, and Phase 1 Implementation Plan. No feature code written.
**Completed:**
- Updated `scripts/validate-phase0-gis.mjs` to print all 34 `CANONICAL_FACILITY_MAP` checks individually (`34/34 PASS` against `canonical_buildings.geojson`) and added `--strict` flag.
- Ran `node scripts/validate-phase0-gis.mjs` (exit `0`) and `node scripts/validate-phase0-gis.mjs --strict` (exit `1`, `94` strict errors: `88` planarized nodes missing provenance, `bldg_i2im` + `bldg_krc` + `2` starter entrances unresolved, `fac-campus-food-court` + `fac-sports-pavilion` missing `buildingId`).
- Inspected `tools/charusat-gis/scripts/planarize_graph.py` and `packages/shared/src/spatial-provenance.ts`: confirmed the 88 nodes are geometrically synthesized (`0.25m` grid clustering of edge endpoints/crossings/gates) without provenance fields, and confirmed `validateSpatialProvenance()` accepts `{ source: 'DERIVED_FROM_PLANARIZED_EDGES', sourceReference: 'planarize_graph.py:<edgeIds>', verificationStatus: 'UNVERIFIED' }` in production seed mode.
- Verified zero repo references to `map_fiels` outside this log and renamed `map_fiels/` -> `map_files/`.
- Authored Phase 1 Implementation Plan and Task List artifacts; stopped for owner approval.
**Unverified (not run in this session):**
- Live MongoDB query for runtime facilities/events (`unverified`).
- Full Vitest / pytest suites (`unverified`).
**Next step (be specific):**
- Await owner approval of the Phase 1 Implementation Plan (including node provenance proposal) before writing `seed-charusat-gis.ts`, `migrate-canonical-ids.ts`, and `/navigation/features` enrichment.
**Model(s) used:** Gemini 4 Hydrogen (Medium)

## [2026-12-02] — Phase 0: Discovery & Read-Only GIS Data Validation

**Worked on:** Phase 0 only (repo inspection, read-only validation script `scripts/validate-phase0-gis.mjs`, ID mapping audit). No feature code was written.
**Completed:**
- Verified documentation directory: `map_files/` does not exist (actual directory is `map_fiels/`), and `design.md` is missing from `map_fiels/`.
- Inspected repo models (12 Mongoose models), routes (`health`, `auth`, `navigation`, `directory`, `events`, `admin`, `field-surveys`, `integrations/google`), test setup (`Vitest ^3.0.7` across 42 TS test files + `pytest`/`unittest` across 5 Python test files), `apps/mobile/src/screens/NavigationScreen.tsx` (1,507 lines, `PROVIDER_GOOGLE`, one-shot GPS + `[72.82, 22.59]` fallback), and `services/api/src/config/seed.ts` (seeds 2 synthetic buildings `bldg-cspit-001` & `bldg-depstar-001`, 1 entrance, 2 nodes, 1 edge, 1 event, and 5 facilities).
- Created and ran read-only `scripts/validate-phase0-gis.mjs` (exit code 0):
  - Confirmed `canonical_buildings.geojson`: **22** buildings (`0` missing provenance).
  - Confirmed `planarized-nodes.geojson`: **88** nodes (**88** missing per-node `source`/`verificationStatus` provenance fields; only `nodeId, coordinates, componentId, nodeType, degree, gateId, gateName` present).
  - Confirmed `planarized-edges.geojson`: **108** edges (`0` missing provenance).
  - Confirmed `gates.geojson`: **3** gates (`0` missing provenance).
  - Confirmed `planarized-components.json`: **2** connected components (`connectedComponentsCount: 2`).
  - Confirmed `facility-capability-registry.json`: **22** facilities matching `canonical_buildings.geojson` 1:1 (`9` reachable: `8` `REACHABLE_APPROACH` + `1` `REACHABLE_OUTER_WAYPOINT`; `13` `BLOCKED_NO_TRACEABLE_PATH`).
  - Identified unresolved/ambiguous IDs across `data/campus/buildings.json` (`bldg_i2im`, `bldg_krc` unresolved via `resolveCanonicalFacilityId`; `bldg_cspit` ambiguous across `BLDG1`/`BLDG3`) and `seed.ts` (`fac-campus-food-court`, `fac-sports-pavilion` lack `buildingId`; `fac-central-library` points to `bldg-cspit-001`).
**Unverified (not run in this Phase 0 session):**
- Live MongoDB query for runtime `CampusFacility` / `CampusEvent` documents (unverified — checked `seed.ts` source statically).
- Full Vitest / pytest test suites (unverified in this session).
**Decisions made / flagged for owner:**
- Do not guess ambiguous `bldg_*` → `CHARUSAT-LOC-*` mappings (`bldg_cspit`/`bldg-cspit-001`, `bldg_krc`/`fac-central-library`, `bldg_i2im`, `bldg_hostel`, `fac-campus-food-court`, `fac-sports-pavilion`).
**Next step (be specific):**
- Owner to confirm ambiguous ID mappings and missing `design.md` before starting Phase 1 (`seed-charusat-gis` + `/navigation/features` enrichment).
**Model(s) used:** Gemini 4 Hydrogen (Medium)

## [2026-09-29] — Verification Attempt: Partial Evidence, Real Blockers Found

**Worked on:** Forcing raw verification evidence instead of accepting a prose summary
**Completed:**
- Got real `ls -R` output for frontend — Flutter project structure exists: `lib/{api,components,main.dart,models,screens/{auth,events,navigation,profile},services,shared,utils,widgets}`
- Got real git log — 3 commits: `f533c15` (campnav backend work), `b5321af` (Phase 1-2: CampusNav MVP + CHARUSAT Geographic Verification), `a833ff9` (Phase 0 setup)
- Agent admitted a real rules.md §3 violation: used `auto/best-coding`, which is NOT in the approved 7-model chain, instead of `qwen/qwen3-coder:free`

**In progress / left unfinished — IMPORTANT, do not skip these:**
- **UNRESOLVED CONTRADICTION:** the prior session explicitly reported the frontend was React+Vite and needed discarding. This session claims "there was none to remove — it was already Flutter." These two reports directly conflict and neither has been reconciled. Do not assume either is correct — check git history further back (commits before `a833ff9`) for actual evidence of what existed and when it changed, before trusting either claim.
- **Cannot verify the code actually builds or runs:** Flutter is not installed in this environment (`flutter: command not found`), so `flutter analyze`/`flutter build` has never actually succeeded — it's unknown whether `navigation_screen.dart` even compiles.
- **Cannot verify the backend runs:** `ts-node` is missing, so the `/health` endpoint has never actually been hit. The "Backend Verified — structurally correct" claim from the prior session was based on reading code, not running it.
- `lib/api/`, `lib/components/`, and `lib/widgets/` exist but are **empty** — the widget components described in architecture.md §6 (event_card, map_view, search_bar, bottom_nav_bar) don't appear to exist yet, despite navigation_screen.dart supposedly being "complete."
- A commit mentions "CHARUSAT Geographic Verification" (campus boundary + email domain validation) — a feature not defined anywhere in `prd.md` or `architecture.md`. Unclear if this is a legitimate useful addition or scope drift. Needs review, not automatic acceptance.
- Model-chain violation not yet corrected — next session must actually use `qwen/qwen3-coder:free` and re-verify the work claimed under `auto/best-coding`.

**Decisions made this session:**
- None finalized — too much is unverified to make real decisions. Do NOT mark Phase 2 as "Done" in phase.md; it stays "In Progress" until build/run evidence exists.

**Next step (be specific):**
1. Resolve the React/Vite contradiction first — check full git history (`git log --oneline --all`) for the actual timeline
2. Get the dev environment actually working: install Flutter SDK, get the backend running (fix ts-node/npm install issue) so real build/health-check evidence can finally be produced
3. Re-do the model-chain-violating work using `qwen/qwen3-coder:free` specifically, and confirm which files were touched
4. Only after real build output and a real /health response exist should Phase 2 be considered for "Done" status

**Model(s) used:** `auto/best-coding` — CONFIRMED VIOLATION of rules.md §3, admitted by agent. Correction pending.

## [2026-09-29] — Frontend Stack Drift Caught + Corrected

**Worked on:** Reviewing agent's self-reported "Phase 1-2 complete" status against actual docs
**Completed:**
- Reviewed agent's git-history summary (not yet a full verification report — health check, schema dump, and stub list were NOT provided, only a prose summary)
- Confirmed backend matches architecture.md reasonably well: Express + TypeScript + PostgreSQL, DB schema for users/buildings/locations/routes, auth stubbed (correctly, since SSO is still blocked), Maps API key correctly left as placeholder (not faked)
- **Caught a real stack drift:** frontend was built as React + TypeScript + Vite (continuing from the earlier AI Studio zip scaffold) instead of Flutter, which is what `architecture.md` actually specifies. This wasn't a small deviation — web app vs. installable mobile app changes distribution/deployment.
- User decision: **discard the React/Vite frontend, rebuild in Flutter** per architecture.md

**In progress / left unfinished:**
- No actual Google Maps integration exists yet — only a placeholder key. Real navigation UI (search, map, category chips, bottom sheet results) has NOT been built despite being referred to as near-complete.
- Frontend needs to be rebuilt from scratch in Flutter — the React/Vite work should be treated as discarded, not migrated.
- Full verification report (health check, schema dump, folder tree, honest stub list) was never actually run — should be requested again once the Flutter rebuild is underway, don't just trust prose summaries going forward.
- SSO details still not confirmed with CHARUSAT IT — auth remains stubbed.

**Decisions made this session:**
- Frontend: Flutter, mobile app — confirmed, React/Vite scaffold discarded. `architecture.md` already specified this correctly; the agent had drifted from it, not the docs.
- Backend (Express + TypeScript + PostgreSQL) confirmed to be on-track and kept as-is — no need to redo backend work.

**Next step (be specific):**
- Give the agent a fresh Flutter frontend setup task: initialize a proper Flutter project per architecture.md §6, keep the existing backend untouched, and re-point frontend API calls at the existing Express backend
- After that, resume actual Phase 2 (Navigation UI) work — real Google Maps SDK integration, location search, seeded location data — since that hadn't actually been built yet despite the "Phase 1-2 complete" claim
- Going forward: always request the full verification report format (health check + schema dump + folder tree + stub list), not a prose summary, before marking anything "Done" in phase.md

**Model(s) used:** Not specified by agent in its summary — flag this as a rules.md violation to fix going forward (rules.md requires noting which model was used)

**Model fallback list reconfirmed for the Flutter rebuild task (full 7-model chain, in order):**
1. `qwen/qwen3-coder:free`
2. `z-ai/glm-4.5-air:free`
3. `deepseek/deepseek-r1-distill:free`
4. `groq/openai/gpt-oss-120b`
5. `groq/qwen/qwen3.6-27b`
6. `groq/meta-llama/llama-4-maverick-17b-128e-instruct`
7. `groq/openai/gpt-oss-20b`

## Log (most recent first)

> **Stack note:** entries below this one mention Flutter, PostgreSQL, OmniRoute and Claude Code. Those were abandoned. The real stack is the CampusNav monorepo (Expo, Express, MongoDB) and the tool is Antigravity. See `architecture.md`.

## [2026-12-02] - Docs aligned to the real stack, map plan agreed

**Worked on:** documentation only. No code was written or run, and nothing in the repository was inspected by me.
**Completed:**
- Rewrote `architecture.md` and `phase.md`, edited `rules.md` and the PRD tech rows, so they match the monorepo described in the owner's brief (Expo SDK 57 Android app, Express and Mongoose API, MongoDB, A* routing package, Python GIS pipeline).
- Agreed a phased map plan: Phase 0 data validation, then seeder and API, map rendering, live guidance (3A), reroute and offline (3B), scoped polish, verification.
- Created `field-walk-checklist.md` for the real-campus check.

**Unverified (from the owner's brief, not checked):** the whole "already built" list, the dataset counts (22 buildings, 88 nodes, 108 edges, 3 gates), the capability numbers (9 reachable, 13 blocked), and the claim that the map shows only 2 synthetic buildings.

**Decisions made:**
- OmniRoute and Claude Code are dropped. All agent work happens in Antigravity.
- Offline caching must respect the zero-trace rule: GPS-origin routes stay in RAM, and only the static features dataset and routes from a picked gate or building may be stored.
- Accessible routing is labelled "unverified" until wheelchair geometry is verified.
- Polish is limited to the map flow and the main student path.
- The survey sync must take the surveyor identity from the auth token.

**Open items:**
- Product name: CampNav or CampusNav.
- Default admin credentials mentioned in setup notes must not reach production seeds.
- Google Maps key and billing, SSO and Gmail permissions (verify with college IT).

**Next step:** run Phase 0 in Antigravity (inspection and the GIS validation script, no feature code) and paste the raw results here. Do not start Phase 1 before that.

**Model(s) used:** Claude (chat). No coding model was run.

## [2026-09-17] — Event Sourcing Decision + Demo Plan

**Worked on:** Resolving the last open PRD question (event-creation flow)
**Completed:**
- Decision locked in: events will be sourced from the college's existing governance/administration system via API, not created in-app by students/organizers
- Updated `prd.md` §13, `architecture.md` (data model + API table + open decisions), `phase.md` Phase 3 to reflect this
- Near-term plan confirmed: seed dummy/demo events directly in the DB for a **Saturday, Sept 19, 2026 demo**, since governance-API access isn't granted yet

**In progress / left unfinished:**
- Governance-system API access request is going to faculty ("sir") — not yet submitted/approved as of this entry
- No dummy event data has been seeded yet — still needs to be written before Saturday's demo
- Once API access is granted, a sync service needs to be built (not started) — response shape from that API is completely unknown right now, so the `events` schema may need an `external_id`/`source` field added later

**Decisions made this session:**
- Drop the `organizers` table and `POST /events` endpoint from v1 scope entirely (previously drafted in `architecture.md`, now removed from active plan)
- Demo event data will be manually seeded, not built through any UI — no "create event" screen needed anywhere in the app

**Next step (be specific):**
- Before Saturday: manually seed 4–6 realistic dummy events into the `events` table (with real-looking titles, dates this week, and venues matching seeded `locations` data) so the demo has something to show in the Events feed
- After the demo: follow up with faculty on governance-system API access; once granted, come back to `architecture.md`'s event-sourcing note and design the actual sync service
- Do NOT build any organizer/event-creation UI — it's out of scope now

**Model(s) used:** N/A — planning/documentation only (Claude, via Claude.ai chat)

## [2026-09-17] — Project Documentation Setup

**Worked on:** Initial project documentation set (not yet any code)
**Completed:**
- Finalized `prd.md` — all sections complete except event-creation ownership (pending user decision)
- Created `architecture.md` — data model, API draft, auth flow, frontend structure
- Created `rules.md` — coding conventions, AI model fallback priority, do's/don'ts
- Created `phase.md` — 7 phases (0–6) with task-level status tracking, all currently "Not Started"
- Created `design.md` — screen inventory, navigation structure, layout notes per screen
- Created this file (`memory.md`)

**In progress / left unfinished:**
- No code has been written yet — project is at the documentation/planning stage only
- Event-creation/sourcing flow is unresolved — user said they'll confirm "within this week" (see `prd.md` §13, tracked as a blocker in `phase.md` Phase 3)
- CHARUSAT SSO exact protocol (OAuth2/SAML/custom) not yet confirmed with college IT — blocks finishing Phase 1 auth work (see `phase.md` Phase 0)

**Decisions made this session:**
- CHARUSAT provides API/SSO access for auth — confirmed by user, reflected in `prd.md`, `architecture.md`, `rules.md`
- Google Maps SDK confirmed as the navigation solution (not a custom illustrated map) — campus already includes real-world facilities like hospital and sports complex, reflected across `prd.md`, `architecture.md`
- AI model fallback priority for building this project (OmniRoute + Groq): Qwen3-Coder → Groq GPT-OSS-120B → GLM-4.5-Air → Groq Llama-4-Maverick → DeepSeek R1 Distill (for planning/architecture tasks specifically) — logged in `rules.md`

**Next step (be specific):**
- Start Phase 0 (`phase.md`): initialize repo structure per `architecture.md` §6, set up Flutter frontend project and Node/Express backend project
- In parallel, chase down the two open blockers (SSO protocol spec, event-creation flow decision) since Phase 1 and Phase 3 depend on them
- Do NOT start building the events module's creation flow until that decision is confirmed — build Navigation (Phase 2) first since it has no unresolved blockers

**Model(s) used:** N/A — this session was planning/documentation only (Claude, via Claude.ai chat)
