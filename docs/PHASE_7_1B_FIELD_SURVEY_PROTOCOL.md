# CampusNav — Phase 7.1B Field Survey Protocol

## Operational Field Survey Guide, Device Readiness & Governance Rules

### Charotar University of Science and Technology (CHARUSAT), Changa, Gujarat, India

---

## 1. Survey Purpose & Scope

The purpose of **Phase 7.1B** is to perform a controlled, real-world on-site physical field survey of **Zone A (Central Academic & Knowledge Quadrangle)** on the CHARUSAT Changa campus.

Field cartographers and surveyors will capture authentic ground-truth data to replace candidate approximations in the baseline dataset.

> [!IMPORTANT]
> **Strict Governance & Non-Promotion Rule**:
> **"Do not mark any observation VERIFIED in the field."**
> All field observations captured on mobile devices are saved locally as `DRAFT`, synchronized to the backend as `PENDING_REVIEW` with `verificationStatus: UNVERIFIED`, and promoted to production `VERIFIED` status strictly through the 6-stage automated validation and administrative review pipeline.

---

## 2. Zone A Physical Survey Scope

The Zone A survey cohort covers 6 standalone master campus entities and their connective pedestrian network:

```
                            ┌────────────────────────┐
                            │   DEPSTAR              │
                            │   (bldg_depstar)       │
                            └───────────┬────────────┘
                                        │ Walkway Segment
                                        │
┌────────────────────────┐  ┌───────────┴────────────┐
│   CMPICA               │  │   CSPIT                │
│   (bldg_cmpica)        │  │   (bldg_cspit)         │
└───────────┬────────────┘  └───────────┬────────────┘
            │                           │
            │ Western Walkway           │ Central Plaza Walkway
            │                           │
            └───────────┬───────────────┘
                        │
                 ┌──────┴────────────────┐
                 │   Central Library     │
                 │   (bldg_krc)          │
                 └──────┬────────────────┘
                        │
                 ┌──────┴────────────────┐
                 │   Central Quad Lawn   │
                 │   (amenity_central_lawn)
                 └──────┬────────────────┘
                        │
                 ┌──────┴────────────────┐
                 │   Admin Headquarters  │
                 │   (bldg_admin)        │
                 └──────┬────────────────┘
                        │ Main Paved Avenue
                 ┌──────┴────────────────┐
                 │   Campus Main Gate 1  │
                 │   (node_gate1)        │
                 └───────────────────────┘
```

---

## 3. Account Roles & Reviewer Separation

CampusNav enforces strict Role-Based Access Control (RBAC) and reviewer separation:

| Role                  | Survey Capture |  Batch Sync  | Review Observation | Promote to Production |   Self-Approval Allowed?   |
| :-------------------- | :------------: | :----------: | :----------------: | :-------------------: | :------------------------: |
| **`STUDENT`**         |  ❌ (Blocked)  | ❌ (Blocked) |    ❌ (Blocked)    |     ❌ (Blocked)      |            N/A             |
| **`CAMPUS_SURVEYOR`** |       ✅       |      ✅      |         ❌         |          ❌           |   ❌ (Strictly Blocked)    |
| **`CAMPUS_MANAGER`**  |       ✅       |      ✅      |         ✅         |          ✅           | ❌ (Stage 6 Guard Blocked) |
| **`ADMIN`**           |       ✅       |      ✅      |         ✅         |          ✅           | ❌ (Stage 6 Guard Blocked) |

### Reviewer Separation Invariant:

- Field observations MUST be collected by an account holding the **`CAMPUS_SURVEYOR`** role.
- Independent verification and promotion MUST be performed by an independent **`CAMPUS_MANAGER`** or **`ADMIN`** account.
- **Stage 6 Automated Guard**: The backend promotion service enforces `obs.surveyorUserId !== reviewerUserId`. Any attempt by a surveyor to self-approve or promote their own observation is automatically rejected with HTTP 403 Forbidden.

---

## 4. Mobile Device & Location Telemetry Requirements

### 4.1 Device Requirements:

- Physical Android device running Android 10+ with active GNSS hardware (GPS, GLONASS, Galileo, BeiDou).
- Location Mode set to **High Accuracy** (Google Location Accuracy enabled).
- Active CampusNav mobile application authenticated with a `CAMPUS_SURVEYOR` account.

### 4.2 Location Accuracy Standards:

$$ \begin{aligned}
\text{Optimal Stationary Observation:} \quad &\text{Accuracy} \le 10.0\text{ m} \quad (\text{Target standard for door thresholds}) \\
\text{Acceptable Field Standard:} \quad &\text{Accuracy} \le 15.0\text{ m} \quad (\text{Allowed under dense building eaves}) \\
\text{Review Ceiling:} \quad &\text{Accuracy} \le 20.0\text{ m} \quad (\text{Maximum threshold accepted by Stage 2}) \\
\text{Automatic Rejection:} \quad &\text{Accuracy} > 20.0\text{ m} \quad (\text{Rejected by Stage 2 Validation Pipeline})
\end{aligned}$$

### 4.3 Zero-Trace Privacy & Permission Policy:
- Foreground location access is requested only when the surveyor initiates active location capture.
- **Zero background tracking**: Location telemetry is captured only on demand. No background location listeners exist.
- If GPS fix is unavailable or permission is denied, the application returns a clear hardware error and **NEVER** fabricates fallback coordinates.

---

## 5. Zone A Sequential Walkthrough Protocol

Field surveying in Zone A must execute in the following structured sequence:

```
[Phase 1: Ingress Reference]
Gate 1 Terminal ──► Main Avenue ──► Admin Quadrangle
                                           │
                                           ▼
[Phase 2: Central Quad Core]
Admin Building ──► Central Quad Lawn ──► Knowledge Resource Centre (KRC)
                                                   │
                                                   ▼
[Phase 3: North-East Academic Quad]
CSPIT Main Atrium ──► CSPIT West Wing ──► DEPSTAR Main Plaza
                                                   │
                                                   ▼
[Phase 4: North-West Academic Quad]
CMPICA Forecourt ──► CMPICA Ground Lobby ──► Western Link Walkway
                                                   │
                                                   ▼
[Phase 5: Inter-Building Connectivity & Offline Sync]
Walkway Segment Traces ──► Durable SQLite Verification ──► Batch Sync
```

---

## 6. Detailed Field Survey Checklists (Zone A)

### Checklist A1: CSPIT (Chandubhai S. Patel Institute of Technology)
- [ ] **A. Identity**: Verify official building nameplate *"Chandubhai S. Patel Institute of Technology"* and code `CSPIT`.
- [ ] **B. Building Centroid**: Stand at central open quadrangle / atrium; capture stationary GPS point ($\le 15\text{ m}$).
- [ ] **C. Main Entrance (South Portico)**:
  - Log doorway threshold coordinate (`ent_cspit_main`) directly at door entrance ($\le 10\text{ m}$).
  - Measure clear door opening width (target $\ge 32\text{ in} / 815\text{ mm}$).
  - Inspect door threshold step height ($\le 13\text{ mm}$ for step-free).
  - Verify wheelchair ramp presence, handrails, and slope gradient ($\le 1:12$ standard).
- [ ] **D. Secondary Entrances**:
  - Log West Wing entrance (`ent_cspit_west`) coordinate and step count.
  - Log Mechanical / Workshop side doors and Computer / IT wing rear exits.
- [ ] **E. Pedestrian Node & Paths**: Link entrance doorways to outdoor path nodes (`node_cspit_atrium`).
- [ ] **F. Photos**: Capture ground-level photos of main entrance portico, ramp footing, and building signage.
- [ ] **G. Save**: Enqueue building and entrance records to local SQLite queue.

---

### Checklist A2: DEPSTAR (Devang Patel Institute of Advance Technology & Research)
- [ ] **A. Identity**: Verify official building signage *"Devang Patel Institute of Advance Technology and Research"* and code `DEPSTAR`.
- [ ] **B. Building Centroid**: Log stationary GPS point ($\le 15\text{ m}$).
- [ ] **C. Main Entrance (Glass Atrium)**:
  - Log doorway threshold coordinate (`ent_depstar_main`) ($\le 10\text{ m}$).
  - Measure clear door opening width and step height.
  - Inspect entrance ramp slope gradient and landing clearance.
- [ ] **D. Secondary Entrances**: Check for rear emergency exits and north courtyard doors.
- [ ] **E. Connecting Walkway**: Walk the direct paved connector from CSPIT to DEPSTAR (`edge_cspit_depstar`).
- [ ] **F. Photos**: Capture entrance glass facade and ramp footing.
- [ ] **G. Save**: Enqueue records to local SQLite queue.

---

### Checklist A3: CMPICA (Smt. Chandaben Mohanbhai Patel Institute of Computer Applications)
- [ ] **A. Identity**: Verify official institute signage *"Smt. Chandaben Mohanbhai Patel Institute of Computer Applications"* and code `CMPICA`.
- [ ] **B. Building Centroid**: Log stationary GPS point ($\le 15\text{ m}$).
- [ ] **C. Main Entrance (Ground Lobby)**:
  - Log doorway threshold coordinate (`ent_cmpica_main`) ($\le 10\text{ m}$).
  - Inspect forecourt paved ramp, threshold step rise, and door opening width.
- [ ] **D. Secondary Entrances**: Log computer lab annex doors and auditorium rear exit.
- [ ] **E. Connecting Walkway**: Walk the western paved connector from Central Library to CMPICA (`edge_krc_cmpica`).
- [ ] **F. Photos**: Capture lobby entrance and ramp approach.
- [ ] **G. Save**: Enqueue records to local SQLite queue.

---

### Checklist A4: Knowledge Resource Centre (Central Library)
- [ ] **A. Identity**: Verify building signage *"Knowledge Resource Centre"* / *"Central Library"* and canonical code `KRC`.
- [ ] **B. Building Centroid**: Log central building GPS point ($\le 15\text{ m}$).
- [ ] **C. Main Entrance**:
  - Log doorway threshold coordinate (`ent_krc_main`) ($\le 10\text{ m}$).
  - Verify ramp leading to entrance deck.
  - Verify turnstile wheelchair bypass width ($\ge 32\text{ in}$).
- [ ] **D. Secondary Entrances**: Log digital library ground exit and staff side door.
- [ ] **E. Plaza Connections**: Confirm central hub walkway connections (`node_krc_front` to Admin, CSPIT, CMPICA).
- [ ] **F. Photos**: Capture main entry porch, ramp deck, and turnstile entrance.
- [ ] **G. Save**: Enqueue records to local SQLite queue.

---

### Checklist A5: Central Administrative Building (University Headquarters)
- [ ] **A. Identity**: Verify building signage *"CHARUSAT Administrative Building"* and code `ADMIN`.
- [ ] **B. Building Centroid**: Log stationary GPS point ($\le 15\text{ m}$).
- [ ] **C. Main Portico Entrance**:
  - Log doorway threshold coordinate (`ent_admin_main`) ($\le 10\text{ m}$).
  - Verify main portico ramp and student section access doors.
- [ ] **D. Connecting Avenues**: Log connection to Main Gate 1 (`edge_gate1_admin`) and Library spine (`edge_admin_krc`).
- [ ] **E. Photos**: Capture portico entrance, ramp, and directory plaque.
- [ ] **F. Save**: Enqueue records to local SQLite queue.

---

### Checklist A6: University Central Quadrangle Lawn & Fountain Garden
- [ ] **A. Identity**: Verify central public lawn and gathering plaza (`amenity_central_lawn`).
- [ ] **B. Centroid / Perimeter**: Log perimeter pedestrian nodes bounding the central green space.
- [ ] **C. Walkway Interfaces**: Confirm paved tile border walkways surrounding the quadrangle.
- [ ] **D. Accessibility**: Verify step-free curb ramps transitioning from walkway to lawn seating.
- [ ] **E. Save**: Enqueue amenity observation to local SQLite queue.

---

### Checklist A7: Pedestrian Walkway Segment Traces
- [ ] **Segment 1 (`edge_gate1_admin`)**: Gate 1 $\leftrightarrow$ Admin Quad (Surface: Asphalt, measure actual ground distance, check curb ramps).
- [ ] **Segment 2 (`edge_admin_krc`)**: Admin Quad $\leftrightarrow$ KRC Plaza (Surface: Paved Tile, measure distance).
- [ ] **Segment 3 (`edge_krc_cspit`)**: KRC Plaza $\leftrightarrow$ CSPIT Atrium (Surface: Paved Tile, measure distance).
- [ ] **Segment 4 (`edge_cspit_depstar`)**: CSPIT Atrium $\leftrightarrow$ DEPSTAR Plaza (Surface: Paved Tile, measure distance).
- [ ] **Segment 5 (`edge_krc_cmpica`)**: KRC Plaza $\leftrightarrow$ CMPICA Forecourt (Surface: Paved Tile, measure distance).
- [ ] **Invariant Check**: Confirm for every segment that measured distance $\ge \text{Haversine}(\text{startNode}, \text{endNode})$.

---

## 7. Offline Storage & Synchronization Workflow

```mermaid
flowchart TD
    Capture[Surveyor captures observation on device] --> SQLite[(Durable SQLite Queue: PENDING_SYNC)]
    SQLite --> NetworkCheck{Network Connected?}
    NetworkCheck -- No --> FieldHold[Retain locally in SQLite / Retry Available]
    NetworkCheck -- Yes --> BatchSync[POST /api/v1/admin/field-surveys/sync]
    BatchSync -- Failure / Timeout --> MarkFail[Mark FAILED_SYNC / Retain for Retry]
    BatchSync -- HTTP 200 OK --> MarkSync[Mark SYNCED locally]
    MarkSync --> MongoPending[(MongoDB: field_survey_observations PENDING_REVIEW)]
    MongoPending --> AdminReview[Admin / Manager Review Queue in Admin Portal]
    AdminReview --> Pipeline{6-Stage Promotion Pipeline}
    Pipeline -- Pass --> Promoted[(Production Collections: VERIFIED)]
    Pipeline -- Fail --> Rejected[Mark REJECTED with Audit Log]
```

---

## 8. 6-Stage Validation Pipeline & Promotion Criteria

When an observation is submitted for promotion by an administrator in Phase 7.1C:

1. **Stage 1 (Provenance Audit)**: Rejects synthetic test fixtures (`source !== 'SYNTHETIC_TEST_FIXTURE'`) and ensures valid institutional source reference.
2. **Stage 2 (WGS84 & GPS Bounds)**: Validates coordinates within CHARUSAT bounding box and GPS accuracy $\le 20.0\text{ m}$.
3. **Stage 3 (Entity Link Integrity)**: Enforces that entrance references an existing parent building; path references valid start/end nodes.
4. **Stage 4 (Mathematical Admissibility)**: Enforces $\text{distanceMeters} \ge \text{Haversine}(\text{startNode}, \text{endNode})$.
5. **Stage 5 (Accessibility Integrity)**: Prohibits `isAccessible: true` on segments with stairs unless ramp is present.
6. **Stage 6 (Governance & RBAC Guard)**: Enforces reviewer role (`SPATIAL_DATA_PROMOTE`) and strictly prohibits surveyor self-approval (`surveyorUserId !== reviewerUserId`).

---

## 9. Data Safety Confirmation

> **EXPLICIT CONFIRMATION**:
> 1. No production database collections (`buildings`, `entrances`, `pedestrian_nodes`, `pedestrian_edges`) are modified directly during mobile field data capture.
> 2. All field observations enter MongoDB strictly in `PENDING_REVIEW` state with `verificationStatus: LocationVerificationStatus.UNVERIFIED`.
> 3. Production promotion occurs atomically only when approved by an independent administrator via the 6-stage validation pipeline.
$$
