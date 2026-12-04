# CampusNav — Phase 3E.1 Status Report: Routing Policy & Production Hardening

**Date:** 2026-10-23  
**Status:** COMPLETE & VERIFIED  
**Phase:** 3E.1 — Routing Policy & Production Hardening  
**Prerequisite:** Phase 3E (Production Backend Routing API)  
**Next Phase:** Phase 3F (Survey Ingestion / Mobile Navigation Preparation)  

---

> [!IMPORTANT]
> **Production Anti-Fabrication & Field-Survey Notice:**  
> **Phase 3E.1 does NOT verify any new physical campus entrance.**  
> All 22 canonical CHARUSAT facilities remain in `entranceStatus = MISSING` pending physical on-ground GPS survey.  
> Door-to-door pedestrian navigation remains strictly blocked (`DESTINATION_ENTRANCE_UNVERIFIED`, `navigationAvailable = false`) for all unverified facilities. No centroids, road coordinates, or candidate pins are substituted as destinations.

---

## 1. Objective

Harden the completed Phase 3E production routing backend before beginning Phase 3F by:
- Explicitly separating the authoritative Survey / GIS GPS verification policy from the student Live Navigation GPS policy.
- Moving the origin snap distance ceiling ($150\text{ m}$) and GPS accuracy ceilings into configuration with startup validation.
- Establishing the safety rationale for the $150\text{ m}$ origin snap distance threshold across the 120-acre CHARUSAT campus.
- Enforcing destination safety such that students cannot bypass unverified entrance gates by requesting internal `GRAPH_NODE` primitives.
- Restricting production student routing strictly to `VERIFIED_ONLY`, preventing any access to unverified CAD corridors.
- Guaranteeing complete privacy protection: ephemeral in-memory GPS handling, zero persistence of location history, and aggressive log redaction.
- Ensuring ETA is strictly configuration-driven and omitted whenever walking speed configuration is absent.
- Validating that both route endpoints (`/routes` and `/route`) enforce identical security, authentication, and policy checks.

---

## 2. Existing Phase 3E Baseline

Phase 3E integrated the planar routing graph (88 nodes, 108 edges) and entrance verification registry into authenticated Express endpoints (`POST /api/v1/navigation/routes` and `POST /api/v1/navigation/route`). 

While Phase 3E was mathematically correct and verified, several operational policies were implicit or lacked explicit production constraints. Phase 3E.1 formalizes and hardens these boundaries without modifying mobile code or altering GIS ground truth.

---

## 3. Survey GPS Policy vs. Live Navigation GPS Policy

There are intentionally **TWO separate and independent** GPS accuracy policies in CampusNav.

```mermaid
flowchart TD
    subgraph GIS_Data_Acquisition ["Authoritative Survey GPS Workflow"]
        A[Physical Doorway Survey] --> B{GPS Accuracy <= 15m?}
        B -- "No (> 15m)" --> C[REJECT Record]
        B -- "Yes (<= 15m)" --> D[Target <= 5m Preferred]
        D --> E[Permanent Canonical GIS Ground Truth]
    end

    subgraph Live_Student_Navigation ["Runtime Live Navigation Workflow"]
        F[Student Device Location] --> G{GPS Accuracy <= 30m?}
        G -- "No (> 30m)" --> H[REJECT Origin: INVALID_ORIGIN]
        G -- "Yes (<= 30m)" --> I{Snap Distance <= 150m?}
        I -- "No (> 150m)" --> J[REJECT Origin: ORIGIN_TOO_FAR_FROM_NETWORK]
        I -- "Yes (<= 150m)" --> K[Ephemeral In-Memory Routing]
        K --> L[Discard from RAM; Never Persist]
    end
```

### A. Survey / GIS Verification Policy (Authoritative)
- **Configuration Keys:** `GIS_SURVEY_MAX_GPS_ACCURACY_M=15`, `GIS_SURVEY_TARGET_GPS_ACCURACY_M=5`
- **Maximum Accepted Accuracy:** $15.0\text{ m}$
- **Target Accuracy:** $5.0\text{ m}$
- **Scope:** Physical ground surveys, entrance verification records, CAD alignment ground control points, and authoritative GIS data imports.
- **Rationale:** Ground survey points establish permanent spatial coordinates for campus doorways. Sub-15m accuracy (ideally sub-5m with dual-frequency GNSS / RTK / averaged epochs) is mandatory to guarantee the point lies at the physical building threshold and does not snap to an incorrect courtyard or adjacent wing.

### B. Live Navigation GPS Policy (Ephemeral Runtime)
- **Configuration Key:** `NAVIGATION_MAX_LIVE_GPS_ACCURACY_M=30`
- **Maximum Accepted Accuracy:** $30.0\text{ m}$
- **Scope:** Ephemeral runtime origin snapping for students requesting walking guidance.
- **Rationale:** Mobile phone GPS performance degrades inside dense academic buildings, under covered arcades, or near concrete multi-story facades. Requiring $15\text{ m}$ accuracy on consumer mobile hardware would result in excessive route calculation failures for students walking out of classrooms. $30.0\text{ m}$ allows safe pedestrian network snapping to the nearest outdoor walkway while rejecting coarse cellular/tower-triangulated fixes ($> 30\text{ m}$).
- **Safety Guarantee:** Live navigation coordinates are processed purely in RAM and are **NEVER** persisted or promoted to authoritative campus GIS data.

---

## 4. Origin Snap Distance Policy & 150m Safety Review

- **Configuration Key:** `NAVIGATION_MAX_ORIGIN_SNAP_DISTANCE_M=150`
- **Default Maximum Snap Distance:** $150.0\text{ m}$

### Campus Safety Audit & Rationale:
1. **Physical Layout:** CHARUSAT spans 120 acres with wide open green quadrangles, athletic grounds, central parking aprons, and landscaped lake perimeters.
2. **Network Geometry:** The planar pedestrian graph contains 88 nodes and 108 edges. While walkways in the academic core (CSPIT, DEPSTAR, RPCP, CMPICA) have node spacings between 15m and 60m, students standing on the sports field, open amphitheater lawn, or periphery parking areas can be 60m to 125m away from the nearest designated walkway node.
3. **Safety Analysis:**
   - Setting snap distance $< 100\text{ m}$ causes students standing in open grounds or parking areas to be falsely rejected.
   - Setting snap distance $> 150\text{ m}$ risks snapping students across non-pedestrian barriers, outer perimeter fences, or external vehicular arteries.
   - The authoritative campus boundary check (`CHARUSAT_AOI: [22.5960, 22.6095] N, [72.8150, 72.8315] E`) runs **before** network snapping, ensuring coordinates outside campus grounds are rejected immediately (`ORIGIN_OUTSIDE_CAMPUS`).
4. **Deterministic Boundary Behavior:**
   - Origin distance $\le 150.0\text{ m} \to$ Accepted.
   - Origin distance $> 150.0\text{ m} \to$ Deterministically rejected with HTTP 400 and `ORIGIN_TOO_FAR_FROM_NETWORK`.

---

## 5. Privacy & Data Persistence Policy

The CampusNav backend enforces an immutable **Zero-Trace Privacy Architecture**:
1. **Zero Database Writes for Locations:**
   - No GPS coordinates, route history, location breadcrumbs, origin/destination pairs, or student tracking points are ever written to MongoDB or any persistent storage.
2. **Ephemeral Memory Processing:**
   - Device coordinates exist only in RAM for the microsecond duration of the A* graph calculation and are discarded upon request completion.
3. **Log Sanitization & Redaction:**
   - Application logger ([`logger.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/src/utils/logger.ts)) enforces mandatory redaction of `latitude`, `longitude`, `lat`, `lon`, `lng`, `coordinates`, `coords`, `gps`, and `accuracyMeters`.
   - String sanitization regex catches inline parameters (e.g. `lat=...`, `lng=...`).
   - Route execution logs record only non-sensitive topology identifiers and aggregate metrics:
     ```text
     [INFO] Route calculated: routeId=..., originNode=PLANAR-NODE-0079, destNode=PLANAR-NODE-0080, distance=25.11m, duration=19s, legs=1, maneuvers=2
     ```
   - Error messages returned to clients never interpolate raw coordinate values.

---

## 6. Destination Safety & Anti-Fabrication Safeguards

A critical vulnerability identified in Phase 3E was the possibility of a student attempting to navigate to an unverified building by requesting its nearest internal `GRAPH_NODE` primitive directly, bypassing the entrance verification check.

### Production Enforcement:
1. **Student Role Restrictions:**
   - Normal students (`UserRole.STUDENT`) are strictly forbidden from requesting `GRAPH_NODE` as a destination.
   - Requests receive HTTP 400 with `status: INVALID_DESTINATION`:
     ```text
     "Direct graph-node routing is restricted to administrative diagnostics. Students must navigate to a verified facility."
     ```
2. **Administrative Diagnostics:**
   - `GRAPH_NODE` destination routing is permitted exclusively for administrators (`UserRole.ADMIN`) or during controlled development/test fixture execution.
3. **Facility Verification Gates:**
   - Facilities with entrance status `MISSING`, `UNVERIFIED_CANDIDATE`, `DEPRECATED`, or `REJECTED` return structured unverified responses with `navigationAvailable: false`.
   - The backend strictly refuses to substitute centroids, nearest road vertices, or unverified entrance candidates.

---

## 7. Production Verified-Only Routing Policy

1. **Unverified CAD Corridors:**
   - Phase 3C identified CAD spine corridors not yet surveyed on ground. In development, a debug profile (`RoutingProfile.DEFAULT`) permitted traversing these edges with explicit warnings.
2. **Production Hardening:**
   - In production (`NODE_ENV === 'production'`), student routing is locked to `VERIFIED_ONLY` (or `ACCESSIBLE` if accessibility mode is requested).
   - Even if a client sends `routingMode: "DEFAULT"`, the backend forces `VERIFIED_ONLY`.
   - `CampusRoutingService.init()` and `envSchema` enforce startup fail-fast: if `NODE_ENV === 'production'` and `ROUTING_ENABLE_DEBUG_PROFILE === true`, backend initialization immediately throws a critical security error and refuses to start.

---

## 8. Route Geometry, Distance & ETA Integrity

1. **Geometry Integrity:**
   - Route geometry is compiled strictly by concatenating planar graph edge LineStrings with correct vertex orientation, eliminating duplicate junction nodes.
2. **Distance Integrity:**
   - Route distance is the exact sum of planar edge geodesic lengths along the A* shortest path. No Euclidean/straight-line distance or centroid-to-centroid estimates are substituted.
3. **Configuration-Driven ETA:**
   - Walking speed is configured via `NAVIGATION_WALKING_SPEED_MPS` (defaulting to approved $1.34\text{ m/s}$).
   - If walking speed configuration is omitted or non-positive, **ETA is completely omitted** (`estimatedDurationSeconds = undefined`, maneuver `durationSeconds = undefined`) rather than fabricating an arbitrary travel time.

---

## 9. Configuration Changes

Updated [`packages/config/src/env.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/config/src/env.ts):

| Key | Type | Default | Description |
|---|---|---|---|
| `GIS_SURVEY_MAX_GPS_ACCURACY_M` | `number` (positive) | `15.0` | Maximum allowable GPS accuracy for ground survey records |
| `GIS_SURVEY_TARGET_GPS_ACCURACY_M` | `number` (positive) | `5.0` | Target preferred GPS accuracy for doorway surveys |
| `NAVIGATION_MAX_LIVE_GPS_ACCURACY_M` | `number` (positive) | `30.0` | Maximum acceptable live GPS horizontal accuracy for origin snapping |
| `NAVIGATION_MAX_ORIGIN_SNAP_DISTANCE_M` | `number` (positive) | `150.0` | Maximum allowable geodesic distance from user GPS to walkable network |
| `NAVIGATION_WALKING_SPEED_MPS` | `number` (positive, optional) | `1.34` | Approved pedestrian walking speed for ETA calculation |
| `ROUTING_ENABLE_DEBUG_PROFILE` | `boolean` | `false` | Development-only flag for CAD debug routing (prohibited in production) |

Startup checks validate that all thresholds are positive numbers and that `ROUTING_ENABLE_DEBUG_PROFILE` is false in production environments.

---

## 10. Route Endpoint Audit (`/routes` vs `/route`)

Both endpoints are registered in [`services/api/src/routes/navigation.router.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/src/routes/navigation.router.ts):
- `POST /api/v1/navigation/routes`: Canonical REST plural endpoint for pedestrian route calculation.
- `POST /api/v1/navigation/route`: Singular alias preserved for backward compatibility.

**Security Audit:** Both endpoints route through identical middleware chains:
1. `authenticate` (Bearer JWT verification)
2. `requireRole([UserRole.STUDENT, UserRole.ADMIN])` (Role-based access control)
3. `NavigationController.calculateCampusRoute` (Zod validation, destination safety, snapper, privacy redaction)

Integration tests confirm both endpoints behave 100% identically under all authorization, validation, and error scenarios.

---

## 11. Code Files Modified

| File | Change Description |
|---|---|
| [`packages/config/src/env.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/config/src/env.ts) | Added survey GPS, live GPS, snap distance, and optional walking speed keys; added startup fail-fast assertions. |
| [`packages/shared/src/spatial-types.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/shared/src/spatial-types.ts) | Made `durationSeconds` and `estimatedDurationSeconds` optional to support omitting ETA when walking speed is unconfigured. |
| [`packages/navigation/src/origin-snapper.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/navigation/src/origin-snapper.ts) | Parameterized live GPS accuracy ceiling (`maxLiveGpsAccuracyMeters`); sanitized error messages to prevent coordinate leaks. |
| [`packages/navigation/src/maneuver-generator.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/navigation/src/maneuver-generator.ts) | Supported optional walking speed; omits maneuver durations when speed is omitted. |
| [`packages/navigation/src/charusat-routing.test.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/packages/navigation/src/charusat-routing.test.ts) | Added 3 new unit tests (14, 15, 16) covering live GPS boundaries, snap distance thresholds, and ETA omission. |
| [`services/api/src/services/campus-routing.service.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/src/services/campus-routing.service.ts) | Enforced student destination safety against `GRAPH_NODE`, locked production to `VERIFIED_ONLY`, wired config-driven thresholds and optional ETA. |
| [`services/api/src/utils/logger.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/src/utils/logger.ts) | Strengthened sanitization with regex string redactor and additional GPS/coordinate keys (`coords`, `accuracyMeters`). |
| [`services/api/tests/fixtures/synthetic-routing-fixture.json`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/tests/fixtures/synthetic-routing-fixture.json) | Added `SYNTH-FACILITY-DEPRECATED` test facility. |
| [`services/api/tests/navigation-routing.test.ts`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/services/api/tests/navigation-routing.test.ts) | Updated tests 24-25 for admin diagnostics; added scenarios 26-36 covering all Phase 3E.1 hardening matrix requirements. |
| [`tools/charusat-gis/tests/test_entrance_foundation.py`](file:///c:/Users/DELL/OneDrive/Desktop/cmpv/tools/charusat-gis/tests/test_entrance_foundation.py) | Added survey GPS accuracy boundary test (15m accepted, 16m rejected). |

---

## 12. Verification & Test Matrix Results

### Test Execution Summary

| Test Suite | Total Tests | Passed | Failed | Duration | Status |
|---|---|---|---|---|---|
| `services/api` (Routing Integration) | 36 | 36 | 0 | 378 ms | **PASSED** |
| `@campusnav/navigation` (Unit Tests) | 31 | 31 | 0 | 45 ms | **PASSED** |
| `tools/charusat-gis` (Python Deterministic) | 24 | 24 | 0 | 0.68 s | **PASSED** |
| `services/api` (ESLint) | — | 0 err / 0 warn | — | — | **PASSED** |
| `services/api` (Typecheck) | — | 0 errors | — | — | **PASSED** |
| Workspace Build (`tsc -b`) | 4 projects | Clean build | 0 | — | **PASSED** |

### Policy Test Matrix Coverage

| Scenario ID | Test Description | Result |
|---|---|---|
| **1–4** | Live GPS accuracy (5m, 15m, 30m accepted; > 30m rejected) | PASSED (Integration #27, Unit #14) |
| **5–6** | Survey accuracy (15m accepted; 16m rejected) | PASSED (GIS pytest #7) |
| **7** | Survey threshold (15m) and Live threshold (30m) independent | PASSED (Integration #28) |
| **8–11** | Origin snap boundaries (near accepted; exact accepted; beyond rejected) | PASSED (Integration #29, Unit #15) |
| **12–15** | Privacy (Zero GPS persistence; redaction of coords & GPS in logs) | PASSED (Integration #21, #30) |
| **16–22** | Destination safety (MISSING, CANDIDATE, DEPRECATED rejected; student `GRAPH_NODE` blocked) | PASSED (Integration #9–12, #26, #31) |
| **23–25** | Production safety (unverified CAD prohibited; startup fail-fast) | PASSED (Integration #32, #35) |
| **26–29** | Route integrity & dual endpoint parity (`/routes` and `/route` identical) | PASSED (Integration #25, #33, #36) |
| **30–31** | Configured walking speed $\to$ ETA; omitted walking speed $\to$ ETA omitted | PASSED (Integration #20, #34, Unit #16) |

---

## 13. Remaining Work

> [!WARNING]
> **Pending Physical Entrance Survey:**  
> Phase 3E.1 establishes complete policy, security, privacy, and architectural hardening for pedestrian routing.  
> However, **physical on-ground GPS survey and verification of CHARUSAT exterior entrances is still required** before facility-to-facility door routing can be unlocked in production. All 22 canonical facilities currently remain in `entranceStatus = MISSING`.
