# CampusNav — Phase 7.1A: Zone A Authoritative Inventory Preparation

## CHARUSAT University Campus (Changa, Gujarat)

---

## 1. Phase Objective

The objective of **Phase 7.1A** is to establish a rigorous, authoritative inventory and survey scope for **Zone A** of the Charotar University of Science and Technology (CHARUSAT) campus.

This phase operates strictly prior to physical on-site field survey (Phase 7.1B). It identifies all known institutional facts from official university sources, inventories existing unverified records, itemizes all missing spatial and accessibility data, and prepares a deterministic, structured field-survey specification so that on-site surveyors capture only genuine ground truth.

> [!IMPORTANT]
> **Strict Zero-Invention & Non-Promotion Governance**:
>
> - Zero geographic coordinates, entrance points, pathway lengths, or accessibility attributes are invented, estimated, or extracted from unofficial internet sources in this phase.
> - All pre-existing baseline records remain strictly marked `UNVERIFIED`. No promotion to `VERIFIED` occurs during Phase 7.1A.
> - Synthetic test fixtures remain isolated and marked `source: 'SYNTHETIC_TEST_FIXTURE'`.

---

## 2. Zone A Scope & Boundary Definition

Zone A represents the **Central Academic & Knowledge Quadrangle** of the CHARUSAT Changa campus.

### Four Primary Target Entities:

1. **CSPIT** — Chandubhai S. Patel Institute of Technology
2. **DEPSTAR** — Devang Patel Institute of Advance Technology and Research
3. **CMPICA** — Smt. Chandaben Mohanbhai Patel Institute of Computer Applications
4. **Central Library** — Knowledge Resource Centre (KRC)

### Connective Pedestrian Network Scope:

- The central pedestrian spine connecting **Gate 1 / Main Entrance Axis**, **Central Administrative Building Quadrangle**, **Knowledge Resource Centre (KRC)**, **CSPIT Portico**, **DEPSTAR Plaza**, and **CMPICA Forecourt**.

```
                           ┌─────────────────────────┐
                           │   DEPSTAR               │
                           │   (bldg_depstar)        │
                           └────────────┬────────────┘
                                        │ (edge_cspit_depstar)
                                        │
┌─────────────────────────┐┌────────────┴────────────┐
│   CMPICA                ││   CSPIT                 │
│   (bldg_cmpica)         ││   (bldg_cspit)          │
└────────────┬────────────┘└────────────┬────────────┘
             │                          │
             │ (edge_krc_cmpica)        │ (edge_krc_cspit)
             │                          │
             └────────────┬─────────────┘
                          │
                   ┌──────┴──────────────────┐
                   │   Central Library (KRC) │
                   │   (bldg_krc)            │
                   └──────┬──────────────────┘
                          │ (edge_admin_krc)
                   ┌──────┴──────────────────┐
                   │   Admin Quad / Spine    │
                   │   (node_admin_front)    │
                   └──────┬──────────────────┘
                          │ (edge_gate1_admin)
                   ┌──────┴──────────────────┐
                   │   Campus Main Gate 1    │
                   │   (node_gate1)          │
                   └─────────────────────────┘
```

---

## 3. Authoritative Source Hierarchy & Citations

CampusNav enforces a 3-tier hierarchy of evidence to guarantee spatial integrity:

```
Tier 1: Authoritative Institutional Sources (Identity, Taxonomy, Policy)
├── SRC_CHARUSAT_CAMPUS_MAP        (Official Web Portal & Campus Directory)
├── SRC_CHARUSAT_BOOKLET_2026      (Official Admission Counselling Booklet 2026-27)
├── SRC_CHARUSAT_ENV_SUSTAIN       (Campus Environment & Sustainability Master Plan)
├── SRC_CHARUSAT_ACCESS_AUDIT_INDEX (Campus Access Audit & Compliance Index)
└── SRC_CHARUSAT_ACCESS_AUDIT_CSPIT (CSPIT Detailed Access Audit Report)

Tier 2: Open Geographic Reference Datasets (Topological Context Only)
└── SRC_OSM_CHARUSAT_EXPORT        (OpenStreetMap Way #384729104 - Candidate Boundary)

Tier 3: Ground Truth Physical Survey (Future Phase 7.1B Execution)
└── SRC_CHARUSAT_FIELD_SURVEY_2026 (GNSS Points <= 15m + Photographic Verification)
```

### Source Register:

| Source ID                         | Publisher                         | Reliability Tier           | Verification Scope                                              |
| :-------------------------------- | :-------------------------------- | :------------------------- | :-------------------------------------------------------------- |
| `SRC_CHARUSAT_CAMPUS_MAP`         | CHARUSAT Web Portal               | **Tier 1 (Authoritative)** | Canonical names, building codes, institute hierarchy            |
| `SRC_CHARUSAT_BOOKLET_2026`       | CHARUSAT Admissions Office        | **Tier 1 (Authoritative)** | Institutional taxonomy, department affiliations                 |
| `SRC_CHARUSAT_ENV_SUSTAIN`        | CHARUSAT Sustainability Cell      | **Tier 1 (Authoritative)** | Pedestrian spine layout, vehicular-free zones                   |
| `SRC_CHARUSAT_ACCESS_AUDIT_INDEX` | CHARUSAT Equal Opportunity / IQAC | **Tier 1 (Authoritative)** | Ramp/lift existence, barrier-free infrastructure                |
| `SRC_CHARUSAT_ACCESS_AUDIT_CSPIT` | CSPIT Facilities Management       | **Tier 1 (Authoritative)** | Main entrance ramp slope, atrium elevator presence              |
| `SRC_OSM_CHARUSAT_EXPORT`         | OpenStreetMap Contributors        | **Tier 2 (Secondary)**     | Unverified candidate bounds & initial coordinate approximations |

---

## 4. Zone A Authoritative Inventory

### 4.1 CSPIT (Chandubhai S. Patel Institute of Technology)

- **Official Name**: Chandubhai S. Patel Institute of Technology
- **Canonical Code**: `CSPIT`
- **Authoritative Identifier**: `bldg_cspit`
- **Institutional Faculty**: Faculty of Technology and Engineering (FTE)
- **Constituent Departments**:
  - Department of Computer Engineering (CE)
  - Department of Information Technology (IT)
  - Department of Electronics & Communication Engineering (EC)
  - Department of Mechanical Engineering (ME)
  - Department of Civil Engineering (CL)
  - Department of Electrical Engineering (EE)
- **Primary Source Citations**: `SRC_CHARUSAT_CAMPUS_MAP`, `SRC_CHARUSAT_BOOKLET_2026`, `SRC_CHARUSAT_ACCESS_AUDIT_CSPIT`
- **Accessibility Profile**: Ground floor entrance ramp and central elevator confirmed in `SRC_CHARUSAT_ACCESS_AUDIT_CSPIT`. Secondary wing entrances require physical verification.

---

### 4.2 DEPSTAR (Devang Patel Institute of Advance Technology and Research)

- **Official Name**: Devang Patel Institute of Advance Technology and Research
- **Canonical Code**: `DEPSTAR`
- **Authoritative Identifier**: `bldg_depstar`
- **Institutional Faculty**: Faculty of Technology and Engineering (FTE)
- **Constituent Departments**:
  - Computer Science & Engineering (CSE)
  - Information Technology (IT)
  - Computer Engineering (CE)
- **Primary Source Citations**: `SRC_CHARUSAT_CAMPUS_MAP`, `SRC_CHARUSAT_BOOKLET_2026`
- **Accessibility Profile**: Ground floor access reported; entrance threshold step height, ramp slope, and interior vertical transport require field verification.

---

### 4.3 CMPICA (Smt. Chandaben Mohanbhai Patel Institute of Computer Applications)

- **Official Name**: Smt. Chandaben Mohanbhai Patel Institute of Computer Applications
- **Canonical Code**: `CMPICA`
- **Authoritative Identifier**: `bldg_cmpica`
- **Institutional Faculty**: Faculty of Computer Science and Applications (FCA)
- **Academic Programs**: MCA, M.Sc. (IT), BCA, B.Sc. (IT)
- **Primary Source Citations**: `SRC_CHARUSAT_CAMPUS_MAP`, `SRC_CHARUSAT_BOOKLET_2026`, `SRC_CHARUSAT_ENV_SUSTAIN`
- **Accessibility Profile**: Paved forecourt and ground-level lobby access reported in sustainability master plan. Detailed ramp gradient and clear door width require field verification.

---

### 4.4 Central Library (Knowledge Resource Centre / KRC)

- **Official Name**: Knowledge Resource Centre (Central Library)
- **Canonical Code**: `KRC` (Directory ID: `fac-central-library`, Building ID: `bldg_krc`)
- **Category**: Central Academic Amenity / University Library
- **Facilities**: Central Lending, Digital Reference Library, Reading Halls, Research Repository
- **Primary Source Citations**: `SRC_CHARUSAT_CAMPUS_MAP`, `SRC_CHARUSAT_BOOKLET_2026`
- **Accessibility Profile**: Ground entrance accessible from central plaza. Wheelchair turnstile bypass and ramp threshold require field measurement.

---

## 5. Existing CampusNav Data Model Records

The existing baseline records in `data/campus/` represent candidate topology and are strictly marked `UNVERIFIED`:

### Buildings (`data/campus/buildings.geojson`):

```json
[
  {
    "id": "bldg_cspit",
    "code": "CSPIT",
    "name": "Chandubhai S. Patel Institute of Technology",
    "verificationStatus": "UNVERIFIED",
    "source": "SRC_CHARUSAT_CAMPUS_MAP",
    "sourceReference": "CHARUSAT_CAMPUS_MAP_2026_ENTRY_CSPIT",
    "exteriorEntranceIds": ["ent_cspit_main", "ent_cspit_west"],
    "coordinates": [72.8194, 22.5995]
  },
  {
    "id": "bldg_depstar",
    "code": "DEPSTAR",
    "name": "Devang Patel Institute of Advance Technology and Research",
    "verificationStatus": "UNVERIFIED",
    "source": "SRC_CHARUSAT_CAMPUS_MAP",
    "sourceReference": "CHARUSAT_CAMPUS_MAP_2026_ENTRY_DEPSTAR",
    "exteriorEntranceIds": ["ent_depstar_main"],
    "coordinates": [72.8198, 22.5998]
  },
  {
    "id": "bldg_cmpica",
    "code": "CMPICA",
    "name": "Smt. Chandaben Mohanbhai Patel Institute of Computer Applications",
    "verificationStatus": "UNVERIFIED",
    "source": "SRC_CHARUSAT_CAMPUS_MAP",
    "sourceReference": "CHARUSAT_CAMPUS_MAP_2026_ENTRY_CMPICA",
    "exteriorEntranceIds": ["ent_cmpica_main"],
    "coordinates": [72.8189, 22.5991]
  },
  {
    "id": "bldg_krc",
    "code": "KRC",
    "name": "Knowledge Resource Center (Central Library)",
    "verificationStatus": "UNVERIFIED",
    "source": "SRC_CHARUSAT_CAMPUS_MAP",
    "sourceReference": "CHARUSAT_CAMPUS_MAP_2026_ENTRY_KRC",
    "exteriorEntranceIds": ["ent_krc_main"],
    "coordinates": [72.8192, 22.5992]
  }
]
```

### Exterior Entrances (`data/campus/entrances.geojson`):

| Entrance ID        | Parent Building | Name                               | Candidate Coordinates | Stated Accessible |    Status    |
| :----------------- | :-------------- | :--------------------------------- | :-------------------- | :---------------: | :----------: |
| `ent_cspit_main`   | `bldg_cspit`    | CSPIT Main Atrium Entrance (South) | `[72.8194, 22.5993]`  |        Yes        | `UNVERIFIED` |
| `ent_cspit_west`   | `bldg_cspit`    | CSPIT West Wing Entrance           | `[72.8191, 22.5995]`  |    No (Steps)     | `UNVERIFIED` |
| `ent_depstar_main` | `bldg_depstar`  | DEPSTAR Main Glass Entrance        | `[72.8198, 22.5997]`  |        Yes        | `UNVERIFIED` |
| `ent_cmpica_main`  | `bldg_cmpica`   | CMPICA Ground Floor Lobby Entrance | `[72.8189, 22.5990]`  |        Yes        | `UNVERIFIED` |
| `ent_krc_main`     | `bldg_krc`      | KRC Central Library Main Entrance  | `[72.8192, 22.5991]`  |        Yes        | `UNVERIFIED` |

### Pedestrian Spine Network (`data/campus/edges.json` & `nodes.json`):

| Edge ID              | Start Node          | End Node             | Baseline Distance | Surface    | Accessible |    Status    |
| :------------------- | :------------------ | :------------------- | :---------------: | :--------- | :--------: | :----------: |
| `edge_gate1_admin`   | `node_gate1`        | `node_admin_front`   |      110.0 m      | Asphalt    |    Yes     | `UNVERIFIED` |
| `edge_admin_krc`     | `node_admin_front`  | `node_krc_front`     |      50.0 m       | Paved Tile |    Yes     | `UNVERIFIED` |
| `edge_krc_cspit`     | `node_krc_front`    | `node_cspit_atrium`  |      35.0 m       | Paved Tile |    Yes     | `UNVERIFIED` |
| `edge_cspit_depstar` | `node_cspit_atrium` | `node_depstar_front` |      65.0 m       | Paved Tile |    Yes     | `UNVERIFIED` |
| `edge_krc_cmpica`    | `node_krc_front`    | `node_cmpica_front`  |      38.0 m       | Paved Tile |    Yes     | `UNVERIFIED` |

---

## 6. Source Reconciliation & Discrepancy Resolution

### 6.1 Knowledge Resource Centre (KRC) vs. Central Library

- **Discrepancy**: The official web portal (`SRC_CHARUSAT_CAMPUS_MAP`) lists the facility as "Central Library", while the admission counselling booklet (`SRC_CHARUSAT_BOOKLET_2026`) and on-campus building signage refer to it as the "Knowledge Resource Centre (KRC)".
- **Resolution**:
  - Official Building Name: `Knowledge Resource Centre (Central Library)`
  - Canonical Code: `KRC`
  - Search Aliases: `["Central Library", "KRC", "Knowledge Resource Center", "Library"]`
  - Authoritative Building ID: `bldg_krc`
  - Directory Facility Reference: `fac-central-library` (linked to `bldg_krc`)

### 6.2 CSPIT Faculty vs. Institute Demarcation

- **Discrepancy**: In academic documentation, CSPIT is sometimes styled as "Faculty of Technology and Engineering (FTE)".
- **Resolution**: The geographic entity is standardly recognized by students and faculty as `CSPIT`. "Faculty of Technology and Engineering" is retained as an official organizational alias.

### 6.3 Building Centroid vs. Navigable Exterior Entrance

- **Discrepancy**: Satellite polygons and map pins point to rooftop building centers, which are inaccessible to pedestrians.
- **Resolution**: Centroid coordinates are used strictly as map label anchors. Navigation algorithms (A*) terminate strictly at exterior entrances (`ent_*`) linked to pedestrian graph nodes (`node_*`).

---

## 7. Building Survey Targets & Centroid Criteria

For each Zone A building, the field survey must verify:

1. **Building Physical Footprint**: Exterior perimeter confirmation against candidate coordinates.
2. **Authoritative Centroid**: Geographic center point logged for map labeling.
3. **Official Institute Signage**: Photographic evidence of official university building nameplates.
4. **Active Operational Status**: Confirmation of active student/faculty occupancy.

| Target Entity       | Building ID    | Required Survey Actions                            |  Target Accuracy  |
| :------------------ | :------------- | :------------------------------------------------- | :---------------: |
| **CSPIT**           | `bldg_cspit`   | Log centroid, verify main block vs. workshop annex | $\le 15\text{ m}$ |
| **DEPSTAR**         | `bldg_depstar` | Log centroid, verify academic wings                | $\le 15\text{ m}$ |
| **CMPICA**          | `bldg_cmpica`  | Log centroid, verify computer lab block boundaries | $\le 15\text{ m}$ |
| **Central Library** | `bldg_krc`     | Log centroid, verify building structure            | $\le 15\text{ m}$ |

---

## 8. Exterior Entrance Survey Targets

Navigation routes terminate strictly at exterior doorway thresholds. Every exterior door must be logged as a separate `ExteriorEntrance` entity:

```
                  ┌────────────────────────────────────────┐
                  │          BUILDING INTERIOR             │
                  │                                        │
                  └───┬────────────────────────────────┬───┘
                      │       [Exterior Doorway]       │
                      │   (Logged Exterior Entrance)   │
                      │   ent_cspit_main               │
                      └────────────────┬───────────────┘
                                       │
                      ▲                │ (Physical Entry Step / Ramp)
                      │                │
                      │ 1.5m - 5.0m    │
                      │ Connection     │
                      ▼                ▼
                      ┌────────────────────────────────┐
                      │    Pedestrian Graph Node       │
                      │    node_cspit_atrium           │
                      └────────────────┬───────────────┘
                                       │
                                       ▼ (Walkable Pedestrian Edge)
```

### Entrance Survey Specification:

1. **Doorway Coordinates**: Measured directly at the ground threshold $(\text{GNSS} \le 10\text{ m})$.
2. **Door Clear Width**: Minimum clear opening measured in inches/millimeters (Standard: $\ge 32\text{ in} / 815\text{ mm}$).
3. **Threshold Step Height**: Vertical rise measured in millimeters ($\le 13\text{ mm}$ for step-free).
4. **Ramp Characteristics**:
   - Ramp presence (`hasRamp: boolean`).
   - Ramp slope gradient (Standard: $\le 1:12$ / $8.33\%$).
   - Handrail presence on both sides.
5. **Operational Hours & Access Restrictions**: Student access vs. staff/service only.

---

## 9. Pedestrian Network & Graph Topology Targets

The Zone A routing graph consists of discrete walkable edges connecting verified nodes:

### Graph Invariants Enforced:

1. **Metric Admissibility**: For every edge $(u, v)$, $\text{distanceMeters} \ge \text{Haversine}(u, v)$.
2. **Surface Verification**: Edge surface must be classified (`Paved Tile`, `Asphalt`, `Concrete`, `Paver Block`).
3. **Width Compliance**: Minimum clear pedestrian width $\ge 900\text{ mm}$ for wheelchair routing.
4. **Bi-directional Traversal**: Validate whether segment allows two-way foot traffic (default `true`).

### Survey Waypoints (Nodes) to Establish:

- `node_gate1`: Campus Entrance Gate 1 pedestrian walkway terminal.
- `node_admin_front`: Administrative building forecourt intersection.
- `node_krc_front`: Knowledge Resource Centre central plaza node.
- `node_cspit_atrium`: CSPIT south portico walkway junction.
- `node_depstar_front`: DEPSTAR plaza walkway junction.
- `node_cmpica_front`: CMPICA forecourt walkway junction.

---

## 10. Accessibility Survey Targets & Standards

Accessibility attributes are evaluated against national and international standards (CPWD Guidelines / WCAG / ADA):

| Feature             | Standard Requirement                               | Verification Method                      |
| :------------------ | :------------------------------------------------- | :--------------------------------------- |
| **Walkway Width**   | $\ge 1200\text{ mm}$ (Minimum $900\text{ mm}$)     | Tape measure / Laser distance meter      |
| **Ramp Slope**      | $\le 1:12$ ($8.33\%$)                              | Digital inclinometer / Level measurement |
| **Step-Free Entry** | Zero unramped steps ($>13\text{ mm}$)              | Threshold height inspection              |
| **Surface Quality** | Firm, stable, slip-resistant (no loose gravel)     | Physical surface inspection              |
| **Tactile Paving**  | Guiding/warning tiles along main spine             | Visual & tactile inspection              |
| **Doorway Width**   | $\ge 32\text{ in}$ ($815\text{ mm}$) clear opening | Clear opening measurement                |

> [!CAUTION]
> **No Accessible Route Fabrication**:
> If a pathway or entrance possesses steps without a compliant ramp, it MUST be tagged `isAccessible: false`. CampusNav strictly prevents routing wheelchair users over stairs.

---

## 11. Navigation-Readiness Matrix

| Area / Entity                    | Institutional Identity | Candidate Centroid | Entrances Cataloged | Path Graph Linked |   Accessibility Audited   | Survey Ready |
| :------------------------------- | :--------------------: | :----------------: | :-----------------: | :---------------: | :-----------------------: | :----------: |
| **CSPIT** (`bldg_cspit`)         |      ✅ Verified       |    🟡 Candidate    |   🟡 2 Unverified   |    🟡 2 Edges     |  🟡 Partial (Ramp noted)  |   **YES**    |
| **DEPSTAR** (`bldg_depstar`)     |      ✅ Verified       |    🟡 Candidate    |   🟡 1 Unverified   |     🟡 1 Edge     |   🔴 Missing slope data   |   **YES**    |
| **CMPICA** (`bldg_cmpica`)       |      ✅ Verified       |    🟡 Candidate    |   🟡 1 Unverified   |     🟡 1 Edge     |   🔴 Missing slope data   |   **YES**    |
| **Central Library** (`bldg_krc`) |      ✅ Verified       |    🟡 Candidate    |   🟡 1 Unverified   |    🟡 3 Edges     | 🔴 Missing turnstile data |   **YES**    |
| **Central Spine Network**        |      ✅ Verified       |    🟡 Candidate    |     N/A (Edges)     |    🟡 5 Edges     | 🟡 Partial (Tile surface) |   **YES**    |

_Legend: ✅ Verified Authoritative Source | 🟡 Unverified Baseline Ready for Field Capture | 🔴 Missing Data to Collect_

---

## 12. Missing Information & Field Data Gaps

The following critical parameters are currently missing from the repository and must be acquired during Phase 7.1B:

1. **High-Accuracy Doorway GNSS Coordinates**: WGS84 point coordinates with $\le 10\text{ m}$ mobile telemetry accuracy for all 4 main entrances and secondary wing doors.
2. **Complete Entrance Inventory**:
   - CSPIT: Workshop entrance, Computer/IT wing north entrance, Mechanical lab entrance.
   - DEPSTAR: Rear/emergency exits and courtyard connections.
   - CMPICA: MCA lab block rear entrance.
   - Central Library: Ground ramp landing, staff entrance, emergency exit.
3. **Ramp Gradient & Threshold Measurements**: Exact slope measurements for ramps at CSPIT, DEPSTAR, CMPICA, and KRC.
4. **Physical Walkway Path Distances**: Wheel-measured or laser-measured ground distances for all connecting edges.
5. **Visual Confirmation / Photographs**: Ground-level entrance and ramp photos for administrative review.

---

## 13. Identified Conflicts & Potential Blockers

1. **GPS Multipath Near Multi-Storey Concrete Facades**:
   - _Risk_: Tall concrete structures at CSPIT and DEPSTAR may degrade consumer GPS accuracy beyond $15\text{ m}$.
   - _Mitigation_: Surveyors must use GNSS averaging (minimum 10-sample stationary fix) and log observations only when mobile GPS reports accuracy $\le 15\text{ m}$.
2. **Temporary Construction / Pathway Maintenance**:
   - _Risk_: Paved walkways undergoing tile replacement or event staging.
   - _Mitigation_: Surveyors must record current physical usability and note temporary barriers in observation metadata.
3. **Restricted Security Access Doors**:
   - _Risk_: Certain secondary doors may be locked or restricted to faculty cardholders.
   - _Mitigation_: Only publicly accessible student entrances may be designated `isPedestrianAccessible: true`.

---

## 14. Field Survey Checklist (Zone A)

### Zone A1: CSPIT (Chandubhai S. Patel Institute of Technology)

- [ ] Confirm official institute nameplate and building code `CSPIT`.
- [ ] Record building geographic centroid with mobile survey tool.
- [ ] Stand at Main Atrium Entrance (South) — log GNSS coordinate ($\le 15\text{ m}$).
- [ ] Measure Main Entrance doorway clear width ($\ge 32\text{ in}$) and step threshold.
- [ ] Verify wheelchair ramp slope ($\le 1:12$) and handrail stability.
- [ ] Stand at West Wing Entrance — log GNSS coordinate and step count.
- [ ] Check for additional exterior entrances (North wing, workshop block).
- [ ] Capture photographic evidence of all exterior entrances and ramps.
- [ ] Save observation batch to offline SQLite survey queue.

### Zone A2: DEPSTAR (Devang Patel Institute of Advance Technology and Research)

- [ ] Confirm official building signage and code `DEPSTAR`.
- [ ] Record building geographic centroid.
- [ ] Stand at Main Glass Entrance — log GNSS coordinate ($\le 15\text{ m}$).
- [ ] Inspect entrance threshold: check for flush transition or ramp.
- [ ] Measure entrance clear door width.
- [ ] Identify and log any secondary student access doors.
- [ ] Capture entrance photos.
- [ ] Save observation batch to offline SQLite survey queue.

### Zone A3: CMPICA (Smt. Chandaben Mohanbhai Patel Institute of Computer Applications)

- [ ] Confirm official building signage and code `CMPICA`.
- [ ] Record building geographic centroid.
- [ ] Stand at Ground Floor Lobby Entrance — log GNSS coordinate ($\le 15\text{ m}$).
- [ ] Inspect forecourt pavers and entrance ramp gradient.
- [ ] Measure doorway width and threshold height.
- [ ] Identify lab block side entrances.
- [ ] Capture entrance photos.
- [ ] Save observation batch to offline SQLite survey queue.

### Zone A4: Central Library (Knowledge Resource Centre / KRC)

- [ ] Confirm building signage `Knowledge Resource Centre` and code `KRC`.
- [ ] Record building geographic centroid.
- [ ] Stand at Main Entrance Porch — log GNSS coordinate ($\le 15\text{ m}$).
- [ ] Verify ramp leading to main entrance deck.
- [ ] Verify turnstile wheelchair bypass width ($\ge 32\text{ in}$).
- [ ] Identify emergency exits and ground reading room doors.
- [ ] Capture entrance photos.
- [ ] Save observation batch to offline SQLite survey queue.

### Zone A5: Pedestrian Connective Spine

- [ ] Walk `edge_gate1_admin`: Log start node, end node, surface type (Asphalt), measure ground distance.
- [ ] Walk `edge_admin_krc`: Log start node, end node, surface type (Paved Tile), check for curbs.
- [ ] Walk `edge_krc_cspit`: Log start node, end node, surface type (Paved Tile), measure distance.
- [ ] Walk `edge_cspit_depstar`: Log start node, end node, surface type (Paved Tile), measure distance.
- [ ] Walk `edge_krc_cmpica`: Log start node, end node, surface type (Paved Tile), measure distance.
- [ ] Audit all path transitions for steps without companion ramps.
- [ ] Save all path trace observations to offline SQLite queue.

---

## 15. GPS Telemetry & Accuracy Standards

Mobile survey telemetry must satisfy the following mathematical thresholds:

$$ \begin{aligned}
\text{Survey Accuracy Standard:} \quad &\text{Accuracy} \le 10\text{ m} \quad (\text{Optimal multi-sample fix}) \\
\text{Acceptable Field Standard:} \quad &\text{Accuracy} \le 15\text{ m} \quad (\text{Good mobile GPS}) \\
\text{Review Ceiling:} \quad &\text{Accuracy} \le 20\text{ m} \quad (\text{Maximum allowed for staging}) \\
\text{Automatic Rejection:} \quad &\text{Accuracy} > 20\text{ m} \quad (\text{Rejected by Stage 2 Validation Pipeline})
\end{aligned}$$

---

## 16. Promotion Prerequisites & 6-Stage Validation Pipeline

Before any field survey observation collected in Phase 7.1B is promoted to production `VERIFIED` status, it must pass the 6-stage automated pipeline:

```mermaid
flowchart TD
    Obs[Field Survey Observation] --> S1{Stage 1: Provenance Audit}
    S1 -- Pass --> S2{Stage 2: WGS84 & GPS Bounds}
    S1 -- Fail --> Reject[REJECTED with Audit Log]
    S2 -- Pass --> S3{Stage 3: Entity Link Integrity}
    S2 -- Fail --> Reject
    S3 -- Pass --> S4{Stage 4: Metric Admissibility}
    S3 -- Fail --> Reject
    S4 -- Pass --> S5{Stage 5: Accessibility Integrity}
    S4 -- Fail --> Reject
    S5 -- Pass --> S6{Stage 6: Governance & RBAC Guard}
    S5 -- Fail --> Reject
    S6 -- Pass --> Promote[Atomic Promotion to VERIFIED Collections]
    S6 -- Fail --> Reject
```

### Stage Summary:
1. **Stage 1 (Provenance Audit)**: Ensures valid source identifier (e.g., `SRC_CHARUSAT_FIELD_SURVEY_2026`) and rejects synthetic fixture tags.
2. **Stage 2 (WGS84 & GPS Bounds)**: Validates coordinates within campus bounding box and telemetry accuracy $\le 20\text{ m}$.
3. **Stage 3 (Entity Link Integrity)**: Enforces that entrance references an existing building; path references valid start/end nodes.
4. **Stage 4 (Metric Admissibility)**: Enforces $\text{distanceMeters} \ge \text{Haversine}(u, v)$ for all path segments.
5. **Stage 5 (Accessibility Integrity)**: Prohibits `isAccessible: true` on segments with unramped stairs.
6. **Stage 6 (Governance & RBAC Guard)**: Prevents surveyor self-approval (`surveyorUserId != reviewerUserId`) and requires `ADMIN` role for promotion.

---

## 17. Statement of Zero Inventions & Synthetic Isolation

> **EXPLICIT CONFIRMATION**:
> 1. No geographic coordinates, bounding polygons, entrance locations, edge distances, or accessibility properties have been invented, guessed, or promoted in Phase 7.1A.
> 2. All baseline records in `data/campus/` remain strictly in `UNVERIFIED` status.
> 3. Synthetic test fixtures in `services/api/src/config/seed.ts` remain strictly isolated under `source: 'SYNTHETIC_TEST_FIXTURE'`.
> 4. Authoritative production promotion is locked until physical on-site field survey observations are captured, synced, reviewed, and promoted via the 6-stage pipeline.

---

## 18. Phase 7.1B Field Survey Execution Sequence

With Phase 7.1A inventory preparation complete, Phase 7.1B physical execution will follow this ordered protocol:

1. **Surveyor Provisioning**: Issue `CAMPUS_SURVEYOR` role credentials to field mapping personnel.
2. **Mobile Device Preparation**: Initialize the mobile application on physical Android test devices with high-accuracy GNSS positioning enabled.
3. **Zone A Sequential Walkthrough**:
   - Step 1: Establish Gate 1 & Admin Quad reference nodes (`node_gate1`, `node_admin_front`).
   - Step 2: Survey Knowledge Resource Centre (`bldg_krc`, `ent_krc_main`, `node_krc_front`).
   - Step 3: Survey CSPIT Complex (`bldg_cspit`, `ent_cspit_main`, `ent_cspit_west`, `node_cspit_atrium`).
   - Step 4: Survey DEPSTAR Complex (`bldg_depstar`, `ent_depstar_main`, `node_depstar_front`).
   - Step 5: Survey CMPICA Complex (`bldg_cmpica`, `ent_cmpica_main`, `node_cmpica_front`).
   - Step 6: Trace connecting pedestrian walkway edges with surface, width, and accessibility metrics.
4. **Batch Sync**: Synchronize offline SQLite observations to backend `field_survey_observations` collection.
5. **Admin Review & Promotion**: Authoritative peer-review and atomic promotion to production collections in Phase 7.1C.
$$
