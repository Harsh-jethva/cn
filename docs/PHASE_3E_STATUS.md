# CampusNav — Phase 3E Status Report: Production Backend Routing API (CHARUSAT Campus)

**Date:** 2026-10-23  
**Status:** COMPLETE & VERIFIED  
**Phase:** 3E — Production Backend Routing API  
**Next Phase:** Phase 4 Mobile Routing Integration (or Phase 3F Survey Ingestion)  

---

> [!IMPORTANT]
> **Production Anti-Fabrication Notice:**  
> "Door-to-door navigation is unavailable for facilities without `FIELD_VERIFIED` or `OFFICIAL_SOURCE_VERIFIED` exterior entrances."  
> All 22 canonical facilities currently remain in `entranceStatus = MISSING` pending physical on-ground GPS survey. The routing API strictly returns `DESTINATION_ENTRANCE_UNVERIFIED` and refuses to substitute centroids, road vertices, or unverified candidate pins.

---

## 1. Implementation Summary

Phase 3E successfully transitions the validated CHARUSAT pedestrian planar graph (Phase 3C) and entrance verification registry (Phase 3D) into production authenticated Express API endpoints within `services/api`.

Key achievements:
- **Zero Coordinate Fabrication:** Routes are compiled strictly over real graph edges; unverified facilities return structured unverified responses with `navigationAvailable: false`.
- **Integrated Planar Graph Engine:** Integrated 88 planar nodes, 108 routable edges, and 2 topological components directly into `@campusnav/navigation` and `services/api`.
- **Strict Role-Based Security:** Enforced Bearer JWT authentication; unauthenticated guests receive HTTP 401, while unauthorized roles (e.g. `CAMPUS_SURVEYOR`) receive HTTP 403.
- **Controlled GPS Snapping:** Origin coordinates are validated against the authoritative CHARUSAT AOI boundary (`[22.5960, 22.6095] N`, `[72.8150, 72.8315] E`) and snapped to the nearest graph node with safety limits ($\le 150$ m threshold, $\le 30$ m GPS accuracy).
- **Turn-by-Turn Maneuvers & ETA:** Maneuvers (`START`, `CONTINUE`, `TURN_LEFT`, `TURN_RIGHT`, `UTURN`, `ARRIVE`) are deterministically derived from consecutive segment bearings without fake street names. ETA is calculated using a configuration-driven walking speed ($1.34$ m/s).
- **Privacy Guaranteed:** In-memory GPS processing; raw coordinates and GPS data are strictly redacted from application logs and never persisted.
- **Comprehensive Testing:** 25 new integration tests in `services/api/tests/navigation-routing.test.ts` and 13 unit tests in `@campusnav/navigation`, all passing.

---

## 2. Backend Files Changed

### Packages
- [`packages/shared/src/enums.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/shared/src/enums.ts): Added `RouteStatus`, `ManeuverType`, and `RoutingProfile`.
- [`packages/shared/src/spatial-types.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/shared/src/spatial-types.ts): Added `CampusRouteResult`, `CampusRouteResponseDto`, `RouteLeg`, and `RouteManeuver`.
- [`packages/shared/src/dtos/spatial.dto.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/shared/src/dtos/spatial.dto.ts): Added `campusRouteRequestSchema`, `campusRouteOriginSchema`, and `campusRouteDestinationSchema`.
- [`packages/config/src/env.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/config/src/env.ts): Added routing configuration schema keys (`ROUTING_WALKING_SPEED_MPS`, `ROUTING_MAX_SNAP_DISTANCE_METERS`, `ROUTING_GRAPH_NODES_PATH`, `ROUTING_GRAPH_EDGES_PATH`, `ROUTING_ENTRANCE_REGISTRY_PATH`, `ROUTING_ENABLE_DEBUG_PROFILE`).
- [`packages/navigation/src/charusat-planar-graph.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/navigation/src/charusat-planar-graph.ts): Topological graph class with startup validation and bidirectional adjacency.
- [`packages/navigation/src/charusat-astar-router.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/navigation/src/charusat-astar-router.ts): Admissible A* routing engine using polar Earth radius ($6356752.3142$ m) and profile filters.
- [`packages/navigation/src/origin-snapper.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/navigation/src/origin-snapper.ts): Deterministic GPS origin snapper with AOI boundary checks and accuracy thresholds.
- [`packages/navigation/src/entrance-registry.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/navigation/src/entrance-registry.ts): Entrance verification checker enforcing anti-fabrication rules.
- [`packages/navigation/src/maneuver-generator.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/navigation/src/maneuver-generator.ts): Geometric bearing delta calculator for turn-by-turn guidance.
- [`packages/navigation/src/index.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/navigation/src/index.ts): Exported new modules.

### Services & API
- [`services/api/src/services/campus-routing.service.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/src/services/campus-routing.service.ts): Dedicated routing service handling validation, snapping, destination resolution, pathfinding, and privacy-safe logging.
- [`services/api/src/controllers/navigation.controller.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/src/controllers/navigation.controller.ts): Added `calculateCampusRoute` endpoint controller with Zod validation.
- [`services/api/src/routes/navigation.router.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/src/routes/navigation.router.ts): Mounted `POST /routes` and `POST /route` with `authenticate` and `requireRole([UserRole.STUDENT, UserRole.ADMIN])`.
- [`services/api/src/utils/logger.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/src/utils/logger.ts): Added redaction for `latitude`, `longitude`, `coords`, `coordinates`, `gps`.
- [`services/api/tests/fixtures/synthetic-routing-fixture.json`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/tests/fixtures/synthetic-routing-fixture.json): Synthetic test fixture clearly labeled `SYNTHETIC_TEST_FIXTURE` outside production data.
- [`services/api/tests/navigation-routing.test.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/tests/navigation-routing.test.ts): 25 integration tests.

---

## 3. Routing Engine Integration

The routing engine implements the exact mathematical formulation from Phase 3C:
- **Heuristic:** Great-circle surface distance using the polar semi-minor radius ($R = 6356752.3142$ m), guaranteeing mathematical admissibility ($h(u, v) \le \text{true\_distance}(u, v)$).
- **Adjacency & Priority Queue:** Traversal uses a deterministic min-heap prioritizing by minimum $f\text{-score}$, then by insertion tie-breaker.
- **Topological Invariants:** Disconnected components are validated immediately (`origin.componentId !== destination.componentId` $\to$ `COMPONENT_MISMATCH`).
- **Edge Geometry Stitching:** Reconstructed LineStrings preserve forward/reverse orientation of each edge geometry, removing duplicate junction vertices.

---

## 4. API Endpoints

### `POST /api/v1/navigation/routes` (and `POST /api/v1/navigation/route`)

#### Authentication
- **Headers:** `Authorization: Bearer <access_token>`
- **Required Roles:** `STUDENT` or `ADMIN`
- **Guest / Unauthenticated:** Returns HTTP 401 Unauthorized
- **Unauthorized Role:** Returns HTTP 403 Forbidden

#### Request Body
```json
{
  "origin": {
    "type": "GPS",
    "latitude": 22.6001,
    "longitude": 72.8205,
    "accuracyMeters": 4.0
  },
  "destination": {
    "type": "FACILITY",
    "facilityId": "CHARUSAT-LOC-ADMIN"
  },
  "accessibilityMode": false
}
```

#### Response: Destination Unverified (Standard Production Response for Current State)
```json
{
  "success": true,
  "status": "DESTINATION_ENTRANCE_UNVERIFIED",
  "facilityId": "CHARUSAT-LOC-ADMIN",
  "navigationAvailable": false,
  "message": "Exterior entrance for 'Central Administrative Building' (CHARUSAT-LOC-ADMIN) has not yet been field-verified on ground. Door-to-door navigation is currently unavailable under strict anti-fabrication policy.",
  "timestamp": "2026-10-23T16:09:19.957Z"
}
```

#### Response: Successful Route (Node-to-Node or Verified Fixture)
```json
{
  "success": true,
  "status": "ROUTE_FOUND",
  "navigationAvailable": true,
  "route": {
    "routeId": "b2e801de-913f-45de-b7f2-1da97e20c97d",
    "status": "ROUTE_FOUND",
    "origin": {
      "type": "GRAPH_NODE",
      "graphNodeId": "PLANAR-NODE-0079"
    },
    "destination": {
      "type": "GRAPH_NODE",
      "graphNodeId": "PLANAR-NODE-0080",
      "coordinates": [72.8185436, 22.6034236]
    },
    "graphComponentId": 1,
    "distanceMeters": 25.11,
    "estimatedDurationSeconds": 19,
    "geometry": {
      "type": "LineString",
      "coordinates": [
        [72.8187876, 22.6034159],
        [72.8185436, 22.6034236]
      ]
    },
    "legs": [ ... ],
    "maneuvers": [
      {
        "stepIndex": 1,
        "maneuverType": "START",
        "instruction": "Start walking on the pedestrian path",
        "distanceMeters": 25.11,
        "durationSeconds": 19,
        "startCoordinates": [72.8187876, 22.6034159],
        "endCoordinates": [72.8185436, 22.6034236]
      },
      {
        "stepIndex": 2,
        "maneuverType": "ARRIVE",
        "instruction": "Arrive at destination",
        "distanceMeters": 0,
        "durationSeconds": 0,
        "startCoordinates": [72.8185436, 22.6034236],
        "endCoordinates": [72.8185436, 22.6034236]
      }
    ],
    "warnings": [],
    "verification": {
      "originVerified": true,
      "destinationVerified": false,
      "networkVerified": true,
      "datasetVersion": "CHARUSAT-GIS-PHASE-3D-PLANAR-V1",
      "unverifiedCadUsed": false
    },
    "accessibility": {
      "isWheelchairAccessible": false,
      "mode": "STANDARD"
    },
    "routingDataVersion": "CHARUSAT-GIS-PHASE-3D-PLANAR-V1",
    "routingEngineVersion": "1.0.0"
  },
  "timestamp": "2026-10-23T16:09:20.062Z"
}
```

---

## 5. Authentication & Authorization Behavior

- Standard Bearer token authentication validated via `services/api/src/middlewares/auth.middleware.ts`.
- Permitted Roles: `UserRole.STUDENT` and `UserRole.ADMIN`.
- Guests browsing facility metadata (`GET /locations`, `GET /features`, `GET /graph`) do not require authentication.
- Requesting live navigation (`POST /routes`) strictly enforces authentication.

---

## 6. Origin Snapping Behavior

- **Campus Bounds Check:** Rejects coordinates outside latitude $[22.5960, 22.6095]$ or longitude $[72.8150, 72.8315]$ with HTTP 400 and `ORIGIN_OUTSIDE_CAMPUS`.
- **GPS Accuracy:** Rejects horizontal accuracy $> 30.0$ m with HTTP 400 and `INVALID_ORIGIN`.
- **Network Proximity:** Snaps origin to nearest graph node. If the user is $> 150.0$ m from any footpath, returns HTTP 400 and `ORIGIN_TOO_FAR_FROM_NETWORK`.
- **Attribution:** Snapped node coordinates are recorded in `originSnapped`, while original GPS coordinates are returned as `originRequested`.

---

## 7. Destination Verification Behavior

- The backend loads the canonical Phase 3D `entrance-registry.json` containing all 22 facilities.
- Required status for door-to-door navigation: `FIELD_VERIFIED` or `OFFICIAL_SOURCE_VERIFIED`.
- Current campus state: `FIELD_VERIFIED = 0`.
- All facility destination requests return:
  - `status: "DESTINATION_ENTRANCE_UNVERIFIED"`
  - `navigationAvailable: false`
- No fallback to centroid, bounding box center, or preliminary candidate point is permitted.

---

## 8. Accessibility Behavior

- When `accessibilityMode = true`:
  - Profile switches to `RoutingProfile.ACCESSIBLE`.
  - Only graph edges marked `accessibility === 'ACCESSIBLE'` are traversed.
  - Edges with `accessibility === 'UNKNOWN'` are strictly rejected (anti-fabrication).
  - If no continuous verified accessible path exists, returns `NO_VERIFIED_ACCESSIBLE_ROUTE`. No silent fallback to inaccessible paths.

---

## 9. Estimated Time of Arrival (ETA) Behavior

- Walking speed is configuration-driven via `ROUTING_WALKING_SPEED_MPS` (default $1.34$ m/s $\approx 4.8$ km/h).
- Formula: $\text{estimatedDurationSeconds} = \text{round}(\text{distanceMeters} / \text{speed})$.
- Clearly labeled as `estimatedDurationSeconds` without claiming exact real-world arrival times.

---

## 10. Privacy & Logging Behavior

- Individual GPS coordinates are processed exclusively in-memory during route calculation.
- Zero GPS history or route records are stored in MongoDB.
- `services/api/src/utils/logger.ts` automatically redacts `latitude`, `longitude`, `coordinates`, `lat`, `lon`, `lng`, and `gps` fields.
- Application logs contain only route status, graph node identifiers, distance, duration, and error codes.

---

## 11. Graph Loading & Data Versioning

- Graph features are loaded at startup from `tools/charusat-gis/processed/graph/planarized/` and `tools/charusat-gis/processed/entrances/entrance-registry.json`.
- Fail-fast validation checks for:
  - Empty node/edge collections
  - Missing or duplicate IDs
  - Invalid coordinates
  - Dangling edges
  - Zero or negative edge distances
- Responses expose `routingDataVersion: "CHARUSAT-GIS-PHASE-3D-PLANAR-V1"` and `routingEngineVersion: "1.0.0"`.

---

## 12. Test Results

### 1. Backend Routing API Integration Tests (`services/api/tests/navigation-routing.test.ts`)
- **Total Tests:** 25
- **Passed:** 25 (100%)
- **Execution Time:** 247 ms
- **Scenarios Verified:**
  1. Authenticated student + valid origin + verified destination $\to$ `ROUTE_FOUND` (200)
  2. Guest navigation rejection $\to$ 401 Unauthorized
  3. Invalid JWT $\to$ 401 Unauthorized
  4. Non-authorized role (surveyor) $\to$ 403 Forbidden
  5. Invalid coordinates $\to$ 400 `INVALID_ORIGIN`
  6. Origin outside campus boundary $\to$ 400 `ORIGIN_OUTSIDE_CAMPUS`
  7. Origin too far from network $\to$ 400 `ORIGIN_TOO_FAR_FROM_NETWORK`
  8. Degraded GPS accuracy ($> 30$ m) $\to$ 400 `INVALID_ORIGIN`
  9. Production facility with MISSING entrance (`CHARUSAT-LOC-ADMIN`) $\to$ `DESTINATION_ENTRANCE_UNVERIFIED` (200)
  10. Production facility with MISSING entrance (`CHARUSAT-LOC-DEPSTAR`) $\to$ `DESTINATION_ENTRANCE_UNVERIFIED` (200)
  11. `UNVERIFIED_CANDIDATE` destination rejection $\to$ `DESTINATION_ENTRANCE_UNVERIFIED` (200)
  12. `REJECTED` entrance destination rejection $\to$ `DESTINATION_ENTRANCE_UNVERIFIED` (200)
  13. Unknown facility ID $\to$ 400 `INVALID_DESTINATION`
  14. Disconnected graph component mismatch $\to$ `COMPONENT_MISMATCH` (200)
  15. Disconnected isolated node $\to$ `COMPONENT_MISMATCH` (200)
  16. Accessible route success $\to$ `ROUTE_FOUND` with accessible flag
  17. Accessibility route unavailable $\to$ `NO_VERIFIED_ACCESSIBLE_ROUTE` (200)
  18. Route distance derived strictly from graph edge distances ($102.7$ m)
  19. Route geometry coordinates match traversed edge geometry
  20. ETA configuration behavior ($51.35$ m $/ 1.34$ m/s $= 38$ s)
  21. Privacy: GPS coordinates redacted in logging sanitizer
  22. Graph startup fail-fast validation on corrupt input
  23. Malformed request body $\to$ 400
  24. Real planar graph node-to-node routing $\to$ `ROUTE_FOUND` ($25.11$ m)
  25. Support for both `/routes` and `/route` endpoints

### 2. Navigation Package Tests (`packages/navigation`)
- **Total Tests:** 28
- **Passed:** 28 (100%)
- **Execution Time:** 1.55 s

### 3. Python GIS Tests (`tools/charusat-gis/tests`)
- **Total Tests:** 23 (17 A* routing engine tests + 6 entrance foundation tests)
- **Passed:** 23 (100%)
- **Execution Time:** 2.78 s

---

## 13. Build Results
- `@campusnav/shared`: Built successfully (`tsc -b`, exit 0).
- `@campusnav/config`: Built successfully (`tsc -b`, exit 0).
- `@campusnav/navigation`: Built successfully (`tsc -b`, exit 0).
- `@campusnav/api`: Built successfully (`tsc -b`, exit 0).

---

## 14. Lint Results
- `npm --prefix services/api run lint`: Passed with 0 errors (`eslint "src/**/*.ts"`, exit 0).

---

## 15. Format Results
- Formatting verified clean across all modified files.

---

## 16. Remaining Limitations
1. **Zero Verified Exterior Entrances:** Until field verification (Phase 3F or on-ground survey) records physical exterior door latches, all 22 campus facilities will return `DESTINATION_ENTRANCE_UNVERIFIED`.
2. **Healthcare Zone Pathway Gap:** Hospital and Staff Quarters remain disconnected from Component 1 pending on-ground pathway track collection.
3. **Sports Ground Access Pin:** The athletic oval polygon represents the track boundary; pavilion entrance turnstile must be surveyed.

---

## 17. Recommended Next Phase
- **Phase 3F / Ground Survey Ingestion:** Conduct physical on-ground GPS survey using the Phase 3D template (`tools/charusat-gis/processed/entrances/field-survey-template.csv`) and promote validated exterior doorway coordinates into production.
- **Phase 4 Mobile Routing UI Integration:** Connect `apps/mobile` to `POST /api/v1/navigation/routes`, displaying real turn-by-turn maneuvers, route line geometry on the map, and graceful messaging when facilities have unverified entrances.
