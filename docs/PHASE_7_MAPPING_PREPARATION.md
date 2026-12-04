# CampusNav — Phase 7.0: Real CHARUSAT Mapping Preparation & Survey Readiness Specification

---

## 1. Scope & Hard Phase Boundary

This document defines the authoritative preparation framework for the upcoming real-world physical mapping of **Charotar University of Science and Technology (CHARUSAT)** campus in Changa, Gujarat, India.

### Phase 7.0 Governance Rules:

- **Zero Coordinate Invention**: No coordinates are to be guessed, estimated, or extracted from unofficial internet sources as verified ground truth.
- **Strict Data Isolation**: All existing test records are explicitly tagged `SYNTHETIC_TEST_FIXTURE` or `UNVERIFIED`. No synthetic record may ever be marked `VERIFIED`.
- **Pre-Mapping Readiness**: Focus is strictly on auditing data pipelines, verifying role-based access controls, hardening offline survey queues, enforcing mathematical graph invariants, and equipping field surveyors with structured checklists.

---

## 2. Current Mapping Architecture

CampusNav implements a deterministic 5-tier pedestrian navigation hierarchy:

```
Building / Venue (Macro Destination)
       │
       ▼
Exterior Entrance (Micro Navigable Waypoint)
       │
       ▼
Pedestrian Node (Graph Junction / Intersection)
       │
       ▼
Pedestrian Edge (Walkable Segment with Distance & Accessibility)
       │
       ▼
A* Search Engine (Admissible Shortest Path Computation)
```

### Key Architectural Invariants:

1. **Building Coordinates $\ne$ Navigable Waypoints**: A building coordinate is a geographic centroid or label anchor. Navigation never terminates at centroid coordinates; it strictly terminates at verified exterior entrances.
2. **Entrances $\ne$ Unbounded Graph Nodes**: An entrance represents a physical doorway transition between outdoors and indoors. It connects to the outdoor pedestrian network via an adjacent pedestrian node.
3. **Campus Polygons $\ne$ Routing Networks**: Satellite polygons and campus boundaries do not constitute walkable pathways. Only explicit pedestrian edges with verified surface and gradient characteristics form the routing graph.

---

## 3. Data Lifecycle & State Transition

Geographic data advances through an immutable, multi-stage audit lifecycle:

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Field Surveyor logs observation
    DRAFT --> PENDING_REVIEW : Offline Sync / Submission
    PENDING_REVIEW --> APPROVED : Manager / Admin reviews (6-Stage Pipeline)
    PENDING_REVIEW --> REJECTED : Quality failure / Discrepancy
    APPROVED --> VERIFIED : Atomic promotion to production collections
```

| Lifecycle State  | Description                                                                                           | Access / Navigability      |
| :--------------- | :---------------------------------------------------------------------------------------------------- | :------------------------- |
| `DRAFT`          | Captured locally in mobile SQLite queue. Not yet submitted.                                           | Surveyor device only.      |
| `PENDING_REVIEW` | Synced to backend MongoDB `field_survey_observations` collection.                                     | Review queue only.         |
| `APPROVED`       | Passed 6-stage automated validation and peer review.                                                  | Backend staging.           |
| `REJECTED`       | Discrepancy found (e.g., GPS drift $>20\text{ m}$, non-accessible claim without ramp).                | Archived with audit notes. |
| `VERIFIED`       | Atomically promoted into production `buildings`, `entrances`, `pedestrian_nodes`, `pedestrian_edges`. | Live student navigation.   |

---

## 4. Geographic Entity Definitions

### 4.1 Buildings (`BuildingLocation`)

- **ID**: `bldg_<building_code>` (e.g., `bldg_cspit`, `bldg_depstar`, `bldg_cmpica`).
- **Official Name**: Authoritative institution/block name.
- **Code**: University standard abbreviation.
- **Coordinates**: Point `[longitude, latitude]` in WGS84 (`EPSG:4326`).
- **Exterior Entrances**: List of verified entrance IDs (`exteriorEntranceIds: string[]`).
- **Verification Status**: `UNVERIFIED` | `VERIFIED` | `DEPRECATED`.

### 4.2 Exterior Entrances (`ExteriorEntrance`)

- **ID**: `ent_<unique_suffix>` (e.g., `ent_cspit_main`, `ent_depstar_glass`).
- **Building Association**: `buildingId` strictly referencing existing parent building.
- **Coordinates**: Exact physical doorway location `[longitude, latitude]`.
- **Pedestrian Accessibility**: Boolean flag.
- **Accessibility Compatibility**: Boolean flag indicating step-free, ramp-equipped entry ($\le 1:12$ slope).

### 4.3 Pedestrian Nodes (`PedestrianNode`)

- **ID**: `node_<unique_suffix>` (e.g., `node_cspit_portico`, `node_junction_library`).
- **Coordinates**: Ground intersection coordinates `[longitude, latitude]`.
- **Associated Entities**: Optional `associatedBuildingId` or `associatedEntranceId`.
- **Connected Edges**: List of edge IDs (`connectedEdgeIds: string[]`).

### 4.4 Pedestrian Edges (`PedestrianEdge`)

- **ID**: `edge_<unique_suffix>`.
- **Endpoints**: `startNodeId` and `endNodeId` referencing valid nodes.
- **Distance**: Measured ground length in meters ($\text{distanceMeters} \ge \text{Haversine}(\text{start}, \text{end})$).
- **Accessibility**: Boolean flag indicating wheelchair suitability (surface, width $\ge 900\text{ mm}$, no unramped steps).
- **Surface Type**: `Paved Tile`, `Asphalt`, `Paver Block`, `Concrete`.

---

## 5. Survey Roles & RBAC Matrix

| Role              | Submit Observation | Review Observation | Promote to Production | Prevent Self-Approval |
| :---------------- | :----------------: | :----------------: | :-------------------: | :-------------------: |
| `STUDENT`         |         ❌         |         ❌         |          ❌           |          N/A          |
| `CAMPUS_SURVEYOR` |         ✅         |         ❌         |          ❌           |       Enforced        |
| `CAMPUS_MANAGER`  |         ✅         |         ✅         |          ❌           |       Enforced        |
| `ADMIN`           |         ✅         |         ✅         |          ✅           |       Enforced        |

> [!IMPORTANT]
> **Surveyor Self-Approval Prohibition (Stage 6 Guard)**: A user who collected or submitted a field observation (`obs.surveyorUserId`) cannot approve or promote their own submission, even if they possess the `ADMIN` role. Approval requires independent verification.

---

## 6. GPS Accuracy & Evidence Quality Standards

### Navigation vs. Survey GPS Thresholds:

$$ \begin{aligned}
\text{Survey Evidence Standard:} \quad &\text{Accuracy} \le 10\text{ m} \quad (\text{Optimal RTK / Multi-band GNSS}) \\
\text{Acceptable Field Standard:} \quad &\text{Accuracy} \le 15\text{ m} \quad (\text{Good Mobile GPS}) \\
\text{Review Ceiling:} \quad &\text{Accuracy} \le 20\text{ m} \quad (\text{Maximum threshold for promotion}) \\
\text{Automatic Rejection:} \quad &\text{Accuracy} > 20\text{ m} \quad (\text{Rejected by Stage 2 pipeline})
\end{aligned}$$

---

## 7. Accessibility Routing Model

CampusNav enforces strict accessibility compliance:
1. **No Silent Fallback**: If a student requests wheelchair accessible routing (`requireAccessible: true`) and no step-free path exists, the system returns an honest `404 / No Accessible Route Found` rather than routing over stairs or curbs.
2. **Feature Consistency**:
   - Pathways with stairs (`hasStairs: true`) MUST have a ramp (`hasRamp: true`) to qualify as `isAccessible: true`.
   - Entrances with steps must have an adjacent ramp ($\le 1:12$ gradient) or lift access.

---

## 8. Provenance & Audit Trail

Every spatial entity in MongoDB and GeoJSON records mandatory provenance metadata:

```typescript
interface SpatialProvenance {
  source: string;              // e.g., 'SRC_CHARUSAT_FIELD_SURVEY_2026'
  sourceReference: string;     // e.g., 'SURVEY_BATCH_CSPIT_ZONE_A'
  verificationStatus: LocationVerificationStatus;
  verifiedBy?: string;         // Reviewer User ID
  verifiedAt?: string;         // ISO 8601 Timestamp
}
```

---

## 9. Synthetic Data Boundary

The repository maintains an unambiguous separation between synthetic testing fixtures and real field data:

```
data/
├── campus/                   # Authoritative reference datasets & verification records
│   ├── buildings.geojson     # Marked UNVERIFIED until field survey
│   ├── entrances.geojson     # Marked UNVERIFIED until field survey
│   ├── paths.geojson         # Marked UNVERIFIED until field survey
│   ├── sources.json          # Source registry and reliability tiers
│   └── verification/         # Field verification logs (.csv)
└── seeds/                    # Developer seed definitions (Synthetic Test Fixtures)
```

- Seed data in `services/api/src/config/seed.ts` is explicitly labeled `source: 'SYNTHETIC_TEST_FIXTURE'`.
- Production builds and datasets strictly reject `SYNTHETIC_TEST_FIXTURE` entities via `validateSpatialProvenance()`.

---

## 10. Authoritative Source Hierarchy

```
Tier 1: Authoritative Institutional Source
├── CHARUSAT Official Campus Directory & Academic Handbooks
├── Official Building Floor Plans & IQAC Accessibility Audits
└── University Infrastructure Cell Master Layouts

Tier 2: Supporting Geographic Datasets (Context Only)
├── OpenStreetMap Campus Boundary Export (way/384729104)
└── High-resolution Satellite Orthomosaics (Visual alignment only)

Tier 3: Ground Truth Physical Survey
├── On-campus GNSS point logging with accuracy telemetry
├── Photographic entrance and ramp evidence
└── Physical obstruction and walkway surface inspection
```

---

## 11. Field Survey Procedure

### Step 1: Pre-Survey Zoning
1. Partition CHARUSAT campus into survey zones:
   - **Zone A**: Central Academic & Administrative Quadrangle (CSPIT, DEPSTAR, CMPICA, KRC).
   - **Zone B**: Medical & Health Sciences Complex (MTIN, ARIP, RPCP, BDPS).
   - **Zone C**: Student Amenities & Hostels (Food Court, Hostels, Sports Pavilion).
   - **Zone D**: Peripheral Grounds & University Gates.

### Step 2: On-Site Data Capture (Mobile App)
1. Open **CampusNav Field Survey Dashboard** (accessible in Profile for authorized surveyors).
2. Capture Building centroid and official code.
3. Stand at each exterior door and log **Exterior Entrance**:
   - Verify door clearance width ($\ge 32\text{ in}$).
   - Log ramp availability and gradient.
4. Walk along designated pedestrian pathways and capture **Pedestrian Path Traces**:
   - Log path width and surface material.
   - Record obstacles, curbs, or stairs.

### Step 3: Offline Queue & Sync
1. Store records durably in local SQLite database during field transit.
2. Synchronize batch observations to the backend review queue when network connectivity is established.

---

## 12. 6-Stage Automated Validation Pipeline

When an observation is submitted for promotion, the backend executes:

1. **Stage 1 (Provenance Audit)**: Rejects missing source references or synthetic fixture tags.
2. **Stage 2 (WGS84 & GPS Bounds)**: Rejects out-of-bounds coordinates ($[\text{lng}, \text{lat}]$) or telemetry accuracy $> 20\text{ m}$.
3. **Stage 3 (Entity Link Integrity)**: Verifies parent building exists for entrances; verifies start/end nodes exist for paths.
4. **Stage 4 (Mathematical Admissibility)**:
   $$\text{Edge Distance (m)} \ge \text{Haversine Distance}(\text{startNode}, \text{endNode})$$
   *Guarantees A\* heuristic admissibility and prevents negative or impossible travel times.*
5. **Stage 5 (Accessibility Integrity)**: Ensures stairs are not marked accessible without companion ramps.
6. **Stage 6 (Governance & Authorization)**: Rejects surveyor self-approval and verifies reviewer permissions.

---

## 13. Field Survey Checklist

### For Each Campus Building:
- [ ] Building officially identified and verified against CHARUSAT taxonomy.
- [ ] Official building code verified.
- [ ] Building entrance count determined.
- [ ] Main exterior portico entrance coordinates logged ($\text{GPS} \le 15\text{ m}$).
- [ ] Step-free wheelchair access verified (Ramp / Lift).
- [ ] Secondary exterior entrances (wings/emergency) logged.
- [ ] Ground guidance notes recorded (e.g., "Ground Floor, West Quad").
- [ ] Survey observation saved and synced to review queue.

### For Each Pedestrian Path:
- [ ] Start node and end node identified.
- [ ] Path surface inspected (Tile / Paver / Asphalt).
- [ ] Wheelchair accessibility confirmed (No unramped steps).
- [ ] Total ground path length measured.
- [ ] Road crossing or vehicle interface noted.
- [ ] Survey observation saved and synced to review queue.

---

## 14. Phase 7.0 Readiness Summary

| Component | Status | Verification Notes |
| :--- | :---: | :--- |
| **Data Schema & Models** | **READY** | Full support for provenance, GPS accuracy, and accessibility. |
| **6-Stage Validation Pipeline** | **READY** | Automated invariant checking and self-approval prevention active. |
| **Mobile Survey UI** | **READY** | Dedicated screens for building, entrance, and path surveying. |
| **Offline SQLite Queue** | **READY** | Durable local storage with retry and conflict avoidance. |
| **RBAC Enforcement** | **READY** | Server-side role guards on all submission and promotion endpoints. |
| **Automated Test Baseline** | **READY** | 218 / 218 tests passing across all packages. |

---

## 15. Next Steps: Phase 7.1 Execution Plan

1. **Phase 7.1A**: Provision surveyor credentials for field personnel (`CAMPUS_SURVEYOR`).
2. **Phase 7.1B**: Execute physical field surveying across Zone A (CSPIT, DEPSTAR, CMPICA, KRC).
3. **Phase 7.1C**: Peer-review batch observations in Admin Governance Portal.
4. **Phase 7.1D**: Execute atomic promotion of Zone A into verified production datasets.
$$
