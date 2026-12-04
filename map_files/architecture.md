# CampusNav - Architecture

**Status:** Rewritten to match the real monorepo. The earlier version described Flutter and PostgreSQL, which were never the actual stack.
**Source:** the project brief supplied by the owner. It has not been checked against the repository by inspection, so anything unclear is marked "verify".
**Note on the name:** the PRD calls the product CampNav, and the repo calls it CampusNav. Pick one name before release.

---

## 1. Stack (source of truth)

| Part | Technology |
|---|---|
| Monorepo | pnpm + TypeScript, plus a Python GIS pipeline |
| Mobile app (`apps/mobile`) | Expo SDK 57, React 19, React Native 0.86, Android only (`edu.charusat.campusnav`), `react-native-maps` with Google provider, `expo-location`, `expo-secure-store`, `expo-sqlite`, `expo-file-system` |
| Admin portal (`apps/admin`) | React 18 + Vite + TypeScript (facility directory, events, Gmail event draft review) |
| API (`services/api`) | Node.js + Express + TypeScript + Mongoose + MongoDB. Pattern: Route -> Controller -> Service -> Model |
| `packages/config` | Zod-validated environment config |
| `packages/shared` | Enums, roles (STUDENT, CAMPUS_SURVEYOR, CAMPUS_MANAGER, ADMIN), DTOs, Zod schemas, `validateSpatialProvenance()` |
| `packages/navigation` | Pure TypeScript A* router: `CharusatPlanarGraph`, `CharusatAStarRouter`, `OriginSnapper`, `ManeuverGenerator`, `EntranceRegistry` |
| `tools/charusat-gis` | Python pipeline reconciling Overture Maps, OpenStreetMap, the official campus map, a 2021 green audit PDF and a 2011 master-plan CAD file |

## 2. Hard rules that shape the design

1. **No fabrication.** Never invent coordinates, routes, distances, ETAs or straight-line walking paths.
2. **Honest verification.** Never mark unverified GIS, CAD or approach data as VERIFIED. Keep `source`, `sourceReference` and `verificationStatus` unchanged.
3. **Zero-trace privacy.** Live GPS stays in RAM. It is never saved to the database, logged, or written to device storage. This includes any route whose start point came from GPS.
4. `ROUTING_ENABLE_DEBUG_PROFILE` must never be true in production.

## 3. What exists today (as reported)

- Auth with role checks, domain-locked registration (`@charusat.edu.in`, `@charusat.ac.in`), 15-minute access tokens, rotating refresh tokens, SecureStore on mobile.
- Navigation API: locations, features, graph, and `POST /api/v1/navigation/routes`. Routes enforce campus bounds, GPS accuracy of 30 m or better, snap distance of 150 m or less, and block GATE-02 for students.
- Directory, events, Gmail event ingestion with draft approval, and field-survey offline sync with a 6-stage promotion pipeline.
- Mobile screens: Home, Search, Directory, LocationDetail, Navigation, Events, Saved, Profile, Login, Register, and the survey screens.

## 4. Campus GIS data

**Production dataset (`tools/charusat-gis`):**
- 22 canonical buildings (`CHARUSAT-LOC-*` IDs), 88 graph nodes, 108 walkable edges (about 5,888 m), 3 gates, and the campus boundary.
- The graph has 2 components. The main one holds 99.91% of the length.
- From GATE-01: 9 of 22 buildings are reachable (8 approach-only, 1 outer waypoint for IIIM). 13 of 22 have no traceable path. 0 door entrances and 0% of wheelchair geometry are field-verified.

**Starter dataset (`data/campus`):** 10 buildings with `bldg_*` IDs, all UNVERIFIED. It must not appear in the production features payload.

## 4a. Known gaps (from the brief)

- `GET /navigation/features` reads only MongoDB, and `seed.ts` seeds just 2 synthetic buildings, so the app does not show the real GIS data.
- IDs differ between `bldg_*` and `CHARUSAT-LOC-*`.
- `NavigationScreen` takes a single GPS reading, has no continuous tracking, no rerouting, no arrival detection, and a hardcoded fallback position.
- There is no offline route cache.
- `SurveyQueueScreen` does not send the auth token and hardcodes `surveyorUserId`. The server must take the surveyor from the token.
- The profile accessibility toggle and problem reporting are local only.

## 5. Planned design decisions

- **Seeder:** idempotent upserts by canonical ID, a dry-run mode, and a dataset version (content hash). `/navigation/features` returns the version and supports ETag.
- **Capability status** per building: `REACHABLE_APPROACH`, `REACHABLE_OUTER_WAYPOINT`, `BLOCKED_NO_TRACEABLE_PATH`. Blocked buildings show "No traceable path yet" and cannot be navigated to.
- **Rendering:** static layers (boundary, footprints, paths, gates) are memoized and separate from the route and user layers. Status uses colour plus a second cue (dash pattern, icon or label).
- **Live guidance:** foreground tracking only. A pure, tested state machine handles progress, off-route and arrival. Threshold values live in one config file and are tuned on campus.
- **Caching policy:** the features dataset may be cached in SQLite by dataset version. A route that started from GPS stays in RAM. A route that started from a gate or building the user picked may be saved with an expiry, and is cleared on cancel, arrival and logout.
- **Offline limit:** Google map tiles need a network, so offline mode keeps route text and progress, not the map.
- **Accessibility:** labelled "step-free data unverified" until geometry is verified.

## 6. Open items

- Choose the product name (CampNav or CampusNav).
- Real Google Maps key and billing setup (verify).
- Production seed must not contain default admin credentials (the setup notes mention a provisioned admin account).
- CHARUSAT IT: confirm SSO and the Gmail ingestion permission (verify with the college).
