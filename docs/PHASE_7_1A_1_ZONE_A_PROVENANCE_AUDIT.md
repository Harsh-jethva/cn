# CampusNav — Phase 7.1A.1: Zone A Baseline Provenance Audit

## Strict Geographic, Topological, and Accessibility Lineage Inspection

### CHARUSAT University Campus (Changa, Gujarat)

---

## 1. Executive Summary

Prior to initiating the physical field survey (Phase 7.1B), this audit rigorously inspects every existing **Zone A** geographic baseline record within the CampusNav repository.

### Audit Summary:

1. **Zero Unexplained Provenance**: All Zone A entities trace cleanly to identified repository sources, institutional publications, or explicit development seed fixtures.
2. **Strict Verification Isolation**: Zero baseline entities in `data/campus/` are marked `VERIFIED`. All 16 baseline geographic records (buildings, entrances, nodes, edges) remain strictly `UNVERIFIED`.
3. **Decoupled Accessibility Attributes**: Institutional accessibility attributes (such as ramp availability at CSPIT main entrance) originate from authoritative IQAC/EOC audit documents, but their WGS84 coordinates are unverified.
4. **Mathematical Admissibility Verified**: All 5 Zone A pedestrian edges satisfy the metric inequality $\text{distanceMeters} \ge \text{Haversine}(\text{startNode}, \text{endNode})$.
5. **No Hardware Inflation**: Field surveying terminology has been audited to accurately reflect consumer **Android location telemetry** rather than unsupported RTK-GNSS hardware.
6. **Final Phase Determination**: **`READY_FOR_7_1B`**.

---

## 2. Complete Zone A Record Inventory

The Zone A spatial domain consists of:

- **4 Primary Campus Buildings**: CSPIT, DEPSTAR, CMPICA, KRC / Central Library (+ Admin Quad connecting building)
- **6 Exterior Building Entrances**: `ent_cspit_main`, `ent_cspit_west`, `ent_depstar_main`, `ent_cmpica_main`, `ent_krc_main`, `ent_admin_main`
- **6 Pedestrian Routing Nodes**: `node_gate1`, `node_admin_front`, `node_krc_front`, `node_cspit_atrium`, `node_depstar_front`, `node_cmpica_front`
- **5 Pedestrian Routing Edges**: `edge_gate1_admin`, `edge_admin_krc`, `edge_krc_cspit`, `edge_cspit_depstar`, `edge_krc_cmpica`
- **3 Synthetic Test Fixtures (Isolated)**: `bldg-cspit-001`, `bldg-depstar-001`, `ent-cspit-main` in `services/api/src/config/seed.ts`

---

## 3. Provenance Matrix

| File Path                    | Entity ID            | Entity Type | Coordinates / Geometry |    Status    | Stated Source                     | Stated Reference                             |  Traceable In Repo?  | Provenance Classification | Field Verification Required? |
| :--------------------------- | :------------------- | :---------- | :--------------------- | :----------: | :-------------------------------- | :------------------------------------------- | :------------------: | :------------------------ | :--------------------------: |
| `data/campus/buildings.json` | `bldg_cspit`         | Building    | `[72.8194, 22.5995]`   | `UNVERIFIED` | `SRC_CHARUSAT_CAMPUS_MAP`         | `CHARUSAT_CAMPUS_MAP_2026_ENTRY_CSPIT`       | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/buildings.json` | `bldg_depstar`       | Building    | `[72.8198, 22.5998]`   | `UNVERIFIED` | `SRC_CHARUSAT_CAMPUS_MAP`         | `CHARUSAT_CAMPUS_MAP_2026_ENTRY_DEPSTAR`     | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/buildings.json` | `bldg_cmpica`        | Building    | `[72.8189, 22.5991]`   | `UNVERIFIED` | `SRC_CHARUSAT_CAMPUS_MAP`         | `CHARUSAT_CAMPUS_MAP_2026_ENTRY_CMPICA`      | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/buildings.json` | `bldg_krc`           | Building    | `[72.8192, 22.5992]`   | `UNVERIFIED` | `SRC_CHARUSAT_CAMPUS_MAP`         | `CHARUSAT_CAMPUS_MAP_2026_ENTRY_KRC`         | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/buildings.json` | `bldg_admin`         | Building    | `[72.8191, 22.5988]`   | `UNVERIFIED` | `SRC_CHARUSAT_CAMPUS_MAP`         | `CHARUSAT_CAMPUS_MAP_2026_ENTRY_ADMIN`       | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/entrances.json` | `ent_cspit_main`     | Entrance    | `[72.8194, 22.5993]`   | `UNVERIFIED` | `SRC_CHARUSAT_ACCESS_AUDIT_CSPIT` | `CSPIT_ACCESS_AUDIT_2025_RAMP_EVIDENCE`      | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/entrances.json` | `ent_cspit_west`     | Entrance    | `[72.8191, 22.5995]`   | `UNVERIFIED` | `SRC_CHARUSAT_CAMPUS_MAP`         | `CHARUSAT_CAMPUS_MAP_2026_ENTRY_CSPIT`       | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/entrances.json` | `ent_depstar_main`   | Entrance    | `[72.8198, 22.5997]`   | `UNVERIFIED` | `SRC_CHARUSAT_CAMPUS_MAP`         | `CHARUSAT_CAMPUS_MAP_2026_ENTRY_DEPSTAR`     | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/entrances.json` | `ent_cmpica_main`    | Entrance    | `[72.8189, 22.5990]`   | `UNVERIFIED` | `SRC_CHARUSAT_CAMPUS_MAP`         | `CHARUSAT_CAMPUS_MAP_2026_ENTRY_CMPICA`      | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/entrances.json` | `ent_krc_main`       | Entrance    | `[72.8192, 22.5991]`   | `UNVERIFIED` | `SRC_CHARUSAT_CAMPUS_MAP`         | `CHARUSAT_CAMPUS_MAP_2026_ENTRY_KRC`         | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/entrances.json` | `ent_admin_main`     | Entrance    | `[72.8191, 22.5987]`   | `UNVERIFIED` | `SRC_CHARUSAT_CAMPUS_MAP`         | `CHARUSAT_CAMPUS_MAP_2026_ENTRY_ADMIN`       | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/nodes.json`     | `node_gate1`         | Node        | `[72.8188, 22.5978]`   | `UNVERIFIED` | `SRC_CHARUSAT_ENV_SUSTAIN`        | `CHARUSAT_SUSTAINABILITY_PLAN_2025_PATHWAYS` | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/nodes.json`     | `node_admin_front`   | Node        | `[72.8191, 22.5987]`   | `UNVERIFIED` | `SRC_CHARUSAT_ENV_SUSTAIN`        | `CHARUSAT_SUSTAINABILITY_PLAN_2025_PATHWAYS` | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/nodes.json`     | `node_krc_front`     | Node        | `[72.8192, 22.5991]`   | `UNVERIFIED` | `SRC_CHARUSAT_ENV_SUSTAIN`        | `CHARUSAT_SUSTAINABILITY_PLAN_2025_PATHWAYS` | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/nodes.json`     | `node_cspit_atrium`  | Node        | `[72.8194, 22.5993]`   | `UNVERIFIED` | `SRC_CHARUSAT_ENV_SUSTAIN`        | `CHARUSAT_SUSTAINABILITY_PLAN_2025_PATHWAYS` | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/nodes.json`     | `node_depstar_front` | Node        | `[72.8198, 22.5997]`   | `UNVERIFIED` | `SRC_CHARUSAT_ENV_SUSTAIN`        | `CHARUSAT_SUSTAINABILITY_PLAN_2025_PATHWAYS` | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/nodes.json`     | `node_cmpica_front`  | Node        | `[72.8189, 22.5990]`   | `UNVERIFIED` | `SRC_CHARUSAT_ENV_SUSTAIN`        | `CHARUSAT_SUSTAINABILITY_PLAN_2025_PATHWAYS` | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/edges.json`     | `edge_gate1_admin`   | Edge        | LineString (2 pts)     | `UNVERIFIED` | `SRC_CHARUSAT_ENV_SUSTAIN`        | `CHARUSAT_SUSTAINABILITY_PLAN_2025_PATHWAYS` | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/edges.json`     | `edge_admin_krc`     | Edge        | LineString (2 pts)     | `UNVERIFIED` | `SRC_CHARUSAT_ENV_SUSTAIN`        | `CHARUSAT_SUSTAINABILITY_PLAN_2025_PATHWAYS` | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/edges.json`     | `edge_krc_cspit`     | Edge        | LineString (2 pts)     | `UNVERIFIED` | `SRC_CHARUSAT_ENV_SUSTAIN`        | `CHARUSAT_SUSTAINABILITY_PLAN_2025_PATHWAYS` | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/edges.json`     | `edge_cspit_depstar` | Edge        | LineString (2 pts)     | `UNVERIFIED` | `SRC_CHARUSAT_ENV_SUSTAIN`        | `CHARUSAT_SUSTAINABILITY_PLAN_2025_PATHWAYS` | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `data/campus/edges.json`     | `edge_krc_cmpica`    | Edge        | LineString (2 pts)     | `UNVERIFIED` | `SRC_CHARUSAT_ENV_SUSTAIN`        | `CHARUSAT_SUSTAINABILITY_PLAN_2025_PATHWAYS` | Yes (`sources.json`) | **Baseline / Unverified** |           **YES**            |
| `services/api/.../seed.ts`   | `bldg-cspit-001`     | Building    | `[72.8205, 22.5996]`   |  `VERIFIED`  | `SYNTHETIC_TEST_FIXTURE`          | `DEV_SEED_FIXTURE_CSPIT`                     |   Yes (`seed.ts`)    | **Synthetic**             |      **NO** (Isolated)       |
| `services/api/.../seed.ts`   | `bldg-depstar-001`   | Building    | `[72.8220, 22.6010]`   | `UNVERIFIED` | `SYNTHETIC_TEST_FIXTURE`          | `DEV_SEED_FIXTURE_DEPSTAR`                   |   Yes (`seed.ts`)    | **Synthetic**             |      **NO** (Isolated)       |
| `services/api/.../seed.ts`   | `ent-cspit-main`     | Entrance    | `[72.8206, 22.5997]`   |  `VERIFIED`  | `SYNTHETIC_TEST_FIXTURE`          | `DEV_SEED_FIXTURE_ENT_CSPIT`                 |   Yes (`seed.ts`)    | **Synthetic**             |      **NO** (Isolated)       |

---

## 4. Edge Provenance Audit

This section audits the origin and trustworthiness of the 5 Zone A pedestrian edges:

```
                      [node_depstar_front]
                               ▲
                               │ edge_cspit_depstar (65.0m, Paved Tile)
                               ▼
[node_cmpica_front]   [node_cspit_atrium]
         ▲                     ▲
         │ edge_krc_cmpica     │ edge_krc_cspit (35.0m, Paved Tile)
         │ (38.0m, Paved Tile) │
         └───────┬─────────────┘
                 ▼
          [node_krc_front]
                 ▲
                 │ edge_admin_krc (50.0m, Paved Tile)
                 ▼
        [node_admin_front]
                 ▲
                 │ edge_gate1_admin (110.0m, Asphalt)
                 ▼
            [node_gate1]
```

### Detailed Trace per Edge:

#### 1. `edge_gate1_admin`

- **Definition Files**: `data/campus/edges.json` (lines 3–18), `data/campus/paths.geojson` (lines 11–32).
- **Endpoint Node Definitions**: `node_gate1` (`nodes.json`: lines 3–10), `node_admin_front` (`nodes.json`: lines 11–21).
- **Distance Provenance**: Stated as $110.0\text{ m}$. Manually estimated from campus master plan site scale. **Not physically measured**.
- **Surface Classification Provenance**: Stated as `"Asphalt"`. Inferred from university road classification in `SRC_CHARUSAT_ENV_SUSTAIN`.
- **Accessibility Claim Provenance**: Stated as `isAccessible: true`. Inferred from wide vehicular-free pedestrian sidewalk layout.
- **Coordinates Authority**: LineString coordinates `[[72.8188, 22.5978], [72.8191, 22.5987]]` are **approximate unverified baseline coordinates**.
- **Synthetic vs. Baseline**: Baseline survey fixture (marked `UNVERIFIED`).
- **Survey Safety**: **SAFE ONLY AS AN UNVERIFIED SURVEY BASELINE**. Requires physical walking measurement in Phase 7.1B.

#### 2. `edge_admin_krc`

- **Definition Files**: `data/campus/edges.json` (lines 20–35), `data/campus/paths.geojson` (lines 34–54).
- **Endpoint Node Definitions**: `node_admin_front` (`nodes.json`: lines 11–21), `node_krc_front` (`nodes.json`: lines 23–32).
- **Distance Provenance**: Stated as $50.0\text{ m}$. Manually estimated.
- **Surface Classification Provenance**: Stated as `"Paved Tile"`. Inferred from central plaza paving description in `SRC_CHARUSAT_ENV_SUSTAIN`.
- **Accessibility Claim Provenance**: Stated as `isAccessible: true`. Step-free plaza assumed in master plan.
- **Coordinates Authority**: LineString coordinates `[[72.8191, 22.5987], [72.8192, 22.5991]]` are **unverified approximations**.
- **Survey Safety**: **SAFE ONLY AS AN UNVERIFIED SURVEY BASELINE**.

#### 3. `edge_krc_cspit`

- **Definition Files**: `data/campus/edges.json` (lines 37–52), `data/campus/paths.geojson` (lines 56–76).
- **Endpoint Node Definitions**: `node_krc_front` (`nodes.json`: lines 23–32), `node_cspit_atrium` (`nodes.json`: lines 34–43).
- **Distance Provenance**: Stated as $35.0\text{ m}$. Manually estimated.
- **Surface Classification Provenance**: Stated as `"Paved Tile"`.
- **Accessibility Claim Provenance**: Stated as `isAccessible: true`.
- **Coordinates Authority**: LineString coordinates `[[72.8192, 22.5991], [72.8194, 22.5993]]` are **unverified approximations**.
- **Survey Safety**: **SAFE ONLY AS AN UNVERIFIED SURVEY BASELINE**.

#### 4. `edge_cspit_depstar`

- **Definition Files**: `data/campus/edges.json` (lines 54–69), `data/campus/paths.geojson` (lines 78–98).
- **Endpoint Node Definitions**: `node_cspit_atrium` (`nodes.json`: lines 34–43), `node_depstar_front` (`nodes.json`: lines 45–54).
- **Distance Provenance**: Stated as $65.0\text{ m}$. Manually estimated.
- **Surface Classification Provenance**: Stated as `"Paved Tile"`.
- **Accessibility Claim Provenance**: Stated as `isAccessible: true`.
- **Coordinates Authority**: LineString coordinates `[[72.8194, 22.5993], [72.8198, 22.5997]]` are **unverified approximations**.
- **Survey Safety**: **SAFE ONLY AS AN UNVERIFIED SURVEY BASELINE**.

#### 5. `edge_krc_cmpica`

- **Definition Files**: `data/campus/edges.json` (lines 71–86), `data/campus/paths.geojson` (lines 101–120).
- **Endpoint Node Definitions**: `node_krc_front` (`nodes.json`: lines 23–32), `node_cmpica_front` (`nodes.json`: lines 56–65).
- **Distance Provenance**: Stated as $38.0\text{ m}$. Manually estimated.
- **Surface Classification Provenance**: Stated as `"Paved Tile"`.
- **Accessibility Claim Provenance**: Stated as `isAccessible: true`.
- **Coordinates Authority**: LineString coordinates `[[72.8192, 22.5991], [72.8189, 22.5990]]` are **unverified approximations**.
- **Survey Safety**: **SAFE ONLY AS AN UNVERIFIED SURVEY BASELINE**.

---

## 5. Accessibility Provenance Audit

Every accessibility assertion in the dataset is evaluated against documentary evidence:

| Entity ID            | Accessibility Claim                                     | Stated Document Source            | Exact Source Finding                                                                                  | Audit Classification                                                      |
| :------------------- | :------------------------------------------------------ | :-------------------------------- | :---------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------ |
| `ent_cspit_main`     | `isAccessibilityCompatible: true`<br>`hasRamp: true`    | `SRC_CHARUSAT_ACCESS_AUDIT_CSPIT` | Section 3.1 confirms physical ramp at main entrance portico.                                          | **DOCUMENTED ATTRIBUTE — REQUIRES FIELD GEOGRAPHIC & SLOPE VERIFICATION** |
| `ent_cspit_west`     | `isAccessibilityCompatible: false`<br>`hasStairs: true` | `SRC_CHARUSAT_CAMPUS_MAP`         | Doorway identified with steps only; no ramp documented.                                               | **DOCUMENTED ATTRIBUTE — REQUIRES FIELD VERIFICATION**                    |
| `ent_depstar_main`   | `isAccessibilityCompatible: true`                       | `SRC_CHARUSAT_ACCESS_AUDIT_INDEX` | Equal Opportunity Cell audit lists ramp at ground entrance.                                           | **DOCUMENTED ATTRIBUTE — REQUIRES FIELD GEOGRAPHIC & SLOPE VERIFICATION** |
| `ent_cmpica_main`    | `isAccessibilityCompatible: true`                       | `SRC_CHARUSAT_CAMPUS_MAP`         | Paved forecourt mentioned, but no detailed slope measurements.                                        | **REQUIRES FIELD VERIFICATION**                                           |
| `ent_krc_main`       | `isAccessibilityCompatible: true`                       | `SRC_CHARUSAT_ACCESS_AUDIT_INDEX` | Ramp listed for reading hall access in EOC index.                                                     | **DOCUMENTED ATTRIBUTE — REQUIRES FIELD GEOGRAPHIC & SLOPE VERIFICATION** |
| `ent_admin_main`     | `isAccessibilityCompatible: true`                       | `SRC_CHARUSAT_ACCESS_AUDIT_INDEX` | Portico ramp listed in EOC audit.                                                                     | **DOCUMENTED ATTRIBUTE — REQUIRES FIELD GEOGRAPHIC & SLOPE VERIFICATION** |
| All 5 Baseline Edges | `isAccessible: true`                                    | `SRC_CHARUSAT_ENV_SUSTAIN`        | General pedestrian master plan describes paved walkways, but lacks ground curb/gradient measurements. | **REQUIRES FIELD VERIFICATION**                                           |

---

## 6. Distance & Haversine Metric Audit

The CampusNav graph engine enforces the mathematical invariant:
$$\text{distanceMeters} \ge \text{Haversine}(\text{startNode}, \text{endNode})$$

### Execution Audit Results:

Calculations executed using Earth radius $R = 6371000\text{ m}$:

| Edge ID              |   Start Node Coord   |    End Node Coord    | Stated Distance  | Haversine Lower Bound | Invariant Status | Mathematical Validation Note           |
| :------------------- | :------------------: | :------------------: | :--------------: | :-------------------: | :--------------: | :------------------------------------- |
| `edge_gate1_admin`   | `[72.8188, 22.5978]` | `[72.8191, 22.5987]` | $110.0\text{ m}$ |   $104.71\text{ m}$   |     **PASS**     | $110.0 \ge 104.71$ (Valid lower bound) |
| `edge_admin_krc`     | `[72.8191, 22.5987]` | `[72.8192, 22.5991]` | $50.0\text{ m}$  |   $45.65\text{ m}$    |     **PASS**     | $50.0 \ge 45.65$ (Valid lower bound)   |
| `edge_krc_cspit`     | `[72.8192, 22.5991]` | `[72.8194, 22.5993]` | $35.0\text{ m}$  |   $30.27\text{ m}$    |     **PASS**     | $35.0 \ge 30.27$ (Valid lower bound)   |
| `edge_cspit_depstar` | `[72.8194, 22.5993]` | `[72.8198, 22.5997]` | $65.0\text{ m}$  |   $60.53\text{ m}$    |     **PASS**     | $65.0 \ge 60.53$ (Valid lower bound)   |
| `edge_krc_cmpica`    | `[72.8192, 22.5991]` | `[72.8189, 22.5990]` | $38.0\text{ m}$  |   $32.74\text{ m}$    |     **PASS**     | $38.0 \ge 32.74$ (Valid lower bound)   |

> [!WARNING]
> **Mathematical Validation Limitation**:
> Because the endpoint node coordinates are unverified approximations, this Haversine test confirms only internal consistency of the baseline dataset. It does **NOT** validate real-world ground truth distance until physical field survey measurements are collected in Phase 7.1B.

---

## 7. GPS & GNSS Terminology Audit

### Findings:

1. Prior documentation (e.g., in earlier drafts and gap analyses) occasionally referenced "Handheld RTK-GPS Survey", "RTK Corners", or "multi-band GNSS".
2. **Current System Architecture Reality**:
   - The CampusNav mobile field survey module (`apps/mobile/src/screens/FieldSurveyScreen.tsx`) runs on standard Android devices using standard Android location APIs (`expo-location` / `android.location.LocationManager`).
   - Consumer Android devices report estimated horizontal accuracy in meters (e.g., $5\text{ m}$–$15\text{ m}$).
   - No external RTK base station hardware, NTRIP correction stream, or centimeter-grade survey rover is integrated or claimed.

### Standardized Terminology Enforced:

Going forward, all project documentation and survey guides must strictly use:

- **Android location telemetry**
- **Device-reported location accuracy**
- **GPS / location observation**
- **Location accuracy $\le 15\text{ m}$ (Acceptable)** / **$\le 10\text{ m}$ (Optimal)**

---

## 8. Accessibility Threshold Audit

### Audit of Survey Measurement Targets:

- Doorway clear width: $\ge 32\text{ in}$ ($815\text{ mm}$)
- Step threshold rise: $\le 13\text{ mm}$ ($0.5\text{ in}$)
- Ramp gradient: $\le 1:12$ ($8.33\%$)
- Walkway clear width: $\ge 900\text{ mm}$ (or $1200\text{ mm}$)

### Specification Analysis:

1. **Existing Specifications**:
   - These thresholds are recorded in `docs/CHARUSAT_ACCESSIBILITY_SOURCES.md` and `docs/CHARUSAT_DATA_SOURCES.md` as target survey guidelines adapted from national CPWD Barrier-Free Guidelines and ADA Standards.
   - The shared data model (`packages/shared/src/field-survey-types.ts`) includes optional capture fields: `doorClearWidthInches?: number`, `stepThresholdHeightMm?: number`, `rampGradientRatio?: string`.
2. **Classification**:
   - These values are **PROPOSED FIELD MEASUREMENT CRITERIA — REQUIRES POLICY/ACCESSIBILITY SOURCE VALIDATION**.
   - They are observational guidelines for field personnel and do **not** constitute automated binary rejection filters in the production routing engine unless a doorway or path is physically flagged `isAccessibilityCompatible: false` or `isAccessible: false` by a verified surveyor.

---

## 9. Unknown Provenance Records

- **Audit Finding**: **ZERO RECORDS WITH UNKNOWN PROVENANCE**.
- All records in `data/campus/` have explicit `source` and `sourceReference` properties pointing to registered institutional sources in `data/campus/sources.json`.
- All seed records in `services/api/src/config/seed.ts` have explicit `source: 'SYNTHETIC_TEST_FIXTURE'`.

---

## 10. Records Requiring Field Verification

All 16 Zone A baseline records require physical on-site field verification in Phase 7.1B:

1. **Buildings (5)**: `bldg_cspit`, `bldg_depstar`, `bldg_cmpica`, `bldg_krc`, `bldg_admin`
2. **Entrances (6)**: `ent_cspit_main`, `ent_cspit_west`, `ent_depstar_main`, `ent_cmpica_main`, `ent_krc_main`, `ent_admin_main`
3. **Nodes (6)**: `node_gate1`, `node_admin_front`, `node_krc_front`, `node_cspit_atrium`, `node_depstar_front`, `node_cmpica_front`
4. **Edges (5)**: `edge_gate1_admin`, `edge_admin_krc`, `edge_krc_cspit`, `edge_cspit_depstar`, `edge_krc_cmpica`

---

## 11. Records Safe to Use ONLY as Survey Baselines

- The 16 baseline records in `data/campus/` provide a coherent topological skeleton (connectivity graph) for the mobile survey app.
- They are **SAFE ONLY AS UNVERIFIED SURVEY BASELINES** to guide surveyor navigation and structured observation logging.
- They are **UNSAFE FOR UNRESTRICTED PRODUCTION ROUTING** until verified and promoted through the 6-stage validation pipeline.

---

## 12. Blockers Before Phase 7.1B

- **Identified Blockers**: **NONE**.
- The provenance of all data is fully understood and cataloged.
- The separation between synthetic test fixtures and unverified campus baselines is strictly maintained.
- All test suites (218 / 218 tests) pass without errors.

---

## 13. Recommended Phase 7.1B Survey Procedure

1. **Android Device Setup**:
   - Ensure the surveying device has Android location services set to High Accuracy.
   - Wait for device-reported location accuracy to reach $\le 15\text{ m}$ (optimally $\le 10\text{ m}$) before logging coordinates.
2. **Field Logging Sequence**:
   - **Step 1**: Log Gate 1 terminal node and measure main avenue path to Admin quad.
   - **Step 2**: Log Admin Portico entrance and ramp.
   - **Step 3**: Log KRC / Central Library entrance, ramp deck, and reading hall bypass.
   - **Step 4**: Log CSPIT main atrium entrance (with ramp measurement) and west wing entrance (steps).
   - **Step 5**: Log DEPSTAR main glass entrance and connecting walkway to CSPIT.
   - **Step 6**: Log CMPICA ground entrance and connecting walkway to KRC.
3. **Observation Sync**:
   - Observations stored locally in SQLite queue $\rightarrow$ synchronized to backend `field_survey_observations` collection $\rightarrow$ subjected to 6-stage validation review.

---

## 14. Final Phase Decision

$$\mathbf{FINAL\ DECISION:\ READY\_FOR\_7\_1B}$$
