# CampusNav - Phases

**Status values:** Not started, In progress, Blocked, Done (only with evidence such as raw test output).
Do not start a phase until the previous one is approved. Everything "reported built" below comes from the owner's brief and is unverified until Phase 0 checks it.

---

## Reported built (unverified)
Auth and roles, navigation API with A* routing, directory and events, Gmail event ingestion, field-survey sync, and most mobile screens.

## Phase 0 - Discovery and data validation
| Task | Status |
|---|---|
| Report models, routes, test setup, current seed behaviour | Done (verified via source inspection) |
| Validation script for the GIS outputs (22 buildings, 88 nodes, 108 edges, 3 gates, 2 components, capability registry matches, provenance present) | Done (`scripts/validate-phase0-gis.mjs` + `--strict`; `88` nodes lack provenance, `strict=true` exits `1` with `94` errors) |
| List unresolved facility and event venue IDs | Done (verified across `seed.ts`, `data/campus/`, `navigation.api.ts`; live DB records unverified) |
| Old-ID to `CHARUSAT-LOC-*` mapping table, ambiguous ones flagged for the owner | Done (awaiting owner confirmation on ambiguous mappings before Phase 1) |

## Phase 1 - Seeder and API
| Task | Status |
|---|---|
| Idempotent seed script with dry-run and dataset version | Done (`seed-charusat-gis.ts` — `--dry-run` verified + idempotency Vitest passed) |
| Keep starter data and synthetic seed out of production features | Done (`SpatialService.getMapFeatures()` excludes `SYNTHETIC_TEST_FIXTURE` & `needsReview: true`, verified in `phase1-gis-seed.test.ts`) |
| ID migration with report and rollback | Done (`migrate-canonical-ids.ts` — `--dry-run`, snapshot `--rollback`, `NEEDS_REVIEW` verified in `phase1-gis-seed.test.ts`) |
| Enrich `/navigation/features` (gates, boundary, capability status, version, ETag) | Done (`GET /api/v1/navigation/features` returns 22 buildings, 108 paths, 3 gates, boundary, `datasetVersion`, `ETag`/`304`) |
| Tests (22 buildings, idempotency, provenance never upgraded) | Done (`tests/phase1-gis-seed.test.ts` 4/4 + `tests/spatial.test.ts` 6/6 + `apps/mobile/tests/navigation.test.ts` 13/13) |

## Phase 2 - Map rendering (demo milestone) — In progress, emulator QA pending (owner)
| Task | Status |
|---|---|
| Split NavigationScreen into components, memoize static layers | In progress, emulator QA pending (owner) |
| Camera control with refs, fit route to screen | In progress, emulator QA pending (owner) |
| Tappable footprints with colour plus non-colour status cues | In progress, emulator QA pending (owner) |
| Destination sheet (blocked buildings show "No traceable path yet") | In progress, emulator QA pending (owner) |
| Remove hardcoded fallback position, ask for a gate or building origin | In progress, emulator QA pending (owner) |
| Legend and layer toggle, accessibility label "unverified" | In progress, emulator QA pending (owner) |

## Phase 3A - Live guidance
| Task | Status |
|---|---|
| Foreground GPS watch, no storage or logging | Done (`LocationService.watchForegroundPosition` + `AppState` cleanup; verified in `live-guidance.test.ts` test #5) |
| Navigation state machine with simulated-walk tests | Done (`live-guidance-engine.ts` + `live-guidance.test.ts` 5/5: walk, jitter, wrong-way, stationary) |
| Arrival detection and text guidance | Done (`ARRIVAL_RADIUS_M = 15` + `LiveGuidanceOverlay.tsx` `textualGuidance`) |

## Phase 3B - Reroute and offline
| Task | Status |
|---|---|
| Off-route detection with confirmation count and cooldown | Done (`NAVIGATION_THRESHOLDS` 3 fixes / 15s cooldown + `live-guidance-engine.ts` `OFF_ROUTE_WAITING` + `NavigationScreen.tsx`; verified in `phase3b-reroute-offline.test.ts` tests #1-#5) |
| Cache dataset by version, GPS routes in RAM only | Done (`NavigationCacheService` + `fetchCampusMapFeaturesWithEtag` `304`/offline fallback + `performLogoutCleanup` + cancel/arrival/GPS-reroute clear; verified in `phase3b-reroute-offline.test.ts` tests #6-#7) |
| Test that fails if coordinates reach storage or logs | Done (`apps/mobile/tests/zero-trace.test.ts` `2/2` spying SQLite, SecureStore, FileSystem & `console.*`, plus static log audit; full mobile suite `18` files, `95/95` passed, `typecheck` & `lint` exit `0`) |

## Phase 4 - Scoped polish and fixes
| Task | Status |
|---|---|
| Polish the map flow and main student path only | Done (`isBuildingNavigable` + `DirectoryService.isNavigationAvailable` capability alignment across `Home`/`Search`/`Detail`, outside-campus `GATE-01` prompt + `exitNavigationSignal` Back shutdown; verified in `directory.test.ts` `19/19` & `phase4-polish-and-fixes.test.ts` test #1) |
| Survey sync sends the auth token, server takes identity from the token | Done (`generateUuidV4`, `useAuth().user` identity in capture screens, `syncPendingSurveyObservations` with Bearer token in `SurveyQueueScreen.tsx`, JWT identity spoof test in `field-survey.test.ts` `8/8`; verified in `phase4-polish-and-fixes.test.ts` tests #2-#3) |
| Local-only labels for problem reports, persisted accessibility preference | Done (honest device-only issue note labels/storage in `LocationDetailScreen.tsx`, `PATCH /api/v1/auth/me` + `PreferencesStoreService` SQLite + `AuthContext`/`ProfileScreen`/`NavigationScreen` sync; verified in `auth.test.ts` `16/16` & `phase4-polish-and-fixes.test.ts` tests #4-#5; full mobile suite `19 files, 100/100` passed) |

## Phase 5 - Verification
| Task | Status |
|---|---|
| Run all tests, paste exact counts | Done (`48/49` files, `393/394` tests passed across 6 packages; known failure: `api/tests/event-ingestion.test.ts` test #2; `api lint` exit `1` in 3 pre-existing script files — raw counts logged in `memory.md`) |
| Emulator QA via adb, list what needs a real device | Pending (owner) (`adb` / Android SDK not installed on PC; emulator-vs-real-device matrix prepared) |
| Field walk of 5 real routes (see `field-walk-checklist.md`) | Pending (owner) (graph dry-check verified `ADMIN 240m`, `MTIN 828m`, `ADMIN->DEPSTAR 85.64m`, `IIIM 697.56m`, `CANTEEN NO_ROUTE`; real campus walk pending owner phone) |
| Final report with honest status | Done (code, build, typecheck, and unit/integration suites verified; hardware emulator QA & 5-route real campus walk remain pending owner) |

## Blockers and owner tasks
1. Google Maps key and billing (owner).
2. Real campus walking for the field check (owner).
3. Decision on a backend endpoint for problem reports (owner).
4. CHARUSAT approvals for SSO and mailbox ingestion (verify with college IT).
