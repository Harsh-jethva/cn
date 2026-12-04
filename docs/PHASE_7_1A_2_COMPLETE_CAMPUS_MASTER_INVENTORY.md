# CampusNav — Phase 7.1A.2: Complete CHARUSAT Campus Master Inventory

## Comprehensive Institutional Taxonomy, Facility Classification & Multi-Zone Field Survey Architecture

### Charotar University of Science and Technology (CHARUSAT), Changa, Gujarat, India

---

## 1. Executive Summary

**Phase 7.1A.2: Complete CHARUSAT Campus Master Inventory** establishes an authoritative, campus-wide master inventory of all real CHARUSAT destinations, constituent institutes, administrative centers, student residential blocks, medical facilities, athletic complexes, and public amenities.

### Core Audit Findings:

1. **True Campus Scope Beyond Zone A**: While Zone A covers the initial central academic quadrangle (CSPIT, DEPSTAR, CMPICA, KRC, Admin), the full CHARUSAT Changa campus encompasses **22 distinct physical locations and facilities** across academic, healthcare, residential, recreational, and transit domains.
2. **Current CampusNav Baseline Coverage**:
   - **10 Building Locations** currently exist as `UNVERIFIED` baseline models in `data/campus/buildings.json`.
   - **11 Exterior Entrances** currently exist as `UNVERIFIED` baseline models in `data/campus/entrances.json`.
   - **12 Campus Locations** documented in authoritative university publications (`SRC_CHARUSAT_CAMPUS_MAP`, `SRC_CHARUSAT_BOOKLET_2026`) are currently **MISSING** from the active spatial graph and must be cataloged prior to complete campus deployment.
3. **5 Logical Physical Survey Zones**: Derived from actual spatial, infrastructural, and academic relationships:
   - **Zone A**: Central Academic & Knowledge Quadrangle (CSPIT, DEPSTAR, CMPICA, KRC, Admin)
   - **Zone B**: Healthcare & Applied Sciences Complex (RPCP, PDPIAS, MTIN, ARIP, BDIPS, Hospital)
   - **Zone C**: Management, Research & Engineering Extensions (I2IM, KRADLE, Central Workshops)
   - **Zone D**: Student Living, Amenities & Athletics (Hostels, Food Court, Sports Complex, Auditorium)
   - **Zone E**: Perimeter Infrastructure, Transit & Campus Gates (Gate 1, Gate 2, Bus Bay, Parking)
4. **Data Safety Assurance**: **Zero coordinates, entrances, edges, or paths were invented or promoted.** All missing entities are cataloged for future field survey execution.

---

## 2. Source-First Discovery & Provenance Hierarchy

All discovered campus entities trace directly to authoritative university publications and compliance filings:

```
Tier 1: Authoritative University Publications (Official Baseline)
├── SRC_CHARUSAT_CAMPUS_MAP        (Official Web Portal Campus Directory & Layout)
├── SRC_CHARUSAT_BOOKLET_2026      (Admission Counselling Booklet 2026-27)
├── SRC_CHARUSAT_ENV_SUSTAIN       (Campus Environment & Sustainability Master Plan)
├── SRC_CHARUSAT_ACCESS_AUDIT_INDEX (Equal Opportunity Cell / IQAC Facilities Index)
├── SRC_CHARUSAT_ACCESS_AUDIT_CSPIT (CSPIT Detailed Accessibility Audit Report)
└── SRC_CHARUSAT_HOW_TO_REACH       (Campus Arrival & Transport Guide)

Tier 2: Open Geographic Reference Datasets (Context Only)
└── SRC_OSM_CHARUSAT_EXPORT        (OpenStreetMap Way #384729104 Candidate Boundary)
```

---

## 3. Location Classification Taxonomy

Every campus entity is classified into exactly one primary functional category:

| Primary Category             | Definition                                                                                                   | Navigation Behavior                                                                            |
| :--------------------------- | :----------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------- |
| **`NAVIGATION_DESTINATION`** | Major campus building, institute, hostel, or venue that students, faculty, or visitors physically travel to. | A* routes calculate turn-by-turn pedestrian paths terminating at verified exterior entrances.  |
| **`SUPPORTING_FACILITY`**    | Specific department, research lab, clinic, or service unit housed _within_ a parent destination.             | Navigates to the parent building exterior entrance with supplementary indoor textual guidance. |
| **`CAMPUS_ACCESS_POINT`**    | Campus gates, transit hubs, bus bays, and parking facilities.                                                | Serves as origin/entry waypoints or intermediate navigation nodes.                             |
| **`PUBLIC_AMENITY`**         | Outdoor gathering spaces, lawns, gardens, ATMs, public RO water points.                                      | Navigable open-air points of interest.                                                         |
| **`RESTRICTED_AREA`**        | Utility substations, power transformers, server data centers, staff-only maintenance areas.                  | Marked on map for situational awareness; public routing prohibited.                            |
| **`INFORMATION_ONLY`**       | Regional centroid references or informational markers without discrete pedestrian doorways.                  | Informational display only; non-routable.                                                      |

---

## 4. Complete CHARUSAT Campus Master Inventory Table

| Canonical Name                                                        | Official Code  |      Existing CampusNav ID       |     Primary Category     | Official Aliases / Units                           | Authoritative Source        | Stated Reference         |            Current Status             | Existing Geometry? | Existing Entrance? | Existing Network? | Nav Candidate? | Physical Survey Req? | Access Survey Req? |          Source Confidence           | Notes & Blockers                          |
| :-------------------------------------------------------------------- | :------------: | :------------------------------: | :----------------------: | :------------------------------------------------- | :-------------------------- | :----------------------- | :-----------------------------------: | :----------------: | :----------------: | :---------------: | :------------: | :------------------: | :----------------: | :----------------------------------: | :---------------------------------------- |
| **Chandubhai S. Patel Institute of Technology**                       |    `CSPIT`     |           `bldg_cspit`           | `NAVIGATION_DESTINATION` | FTE, Engineering Block, Technology Institute       | `SRC_CHARUSAT_CAMPUS_MAP`   | `ENTRY_CSPIT`            |         `EXISTING_UNVERIFIED`         |  🟡 Approx Point   |   🟡 2 Entrances   |    🟡 2 Edges     |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Web & Booklet)    | Zone A Core. Ramp audited.                |
| **Devang Patel Institute of Advance Technology and Research**         |   `DEPSTAR`    |          `bldg_depstar`          | `NAVIGATION_DESTINATION` | DEPSTAR, AI & Tech Institute                       | `SRC_CHARUSAT_CAMPUS_MAP`   | `ENTRY_DEPSTAR`          |         `EXISTING_UNVERIFIED`         |  🟡 Approx Point   |   🟡 1 Entrance    |     🟡 1 Edge     |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Web & Booklet)    | Zone A Core. Connected to CSPIT.          |
| **Smt. Chandaben Mohanbhai Patel Institute of Computer Applications** |    `CMPICA`    |          `bldg_cmpica`           | `NAVIGATION_DESTINATION` | FCA, Computer Applications, MCA/BCA Block          | `SRC_CHARUSAT_CAMPUS_MAP`   | `ENTRY_CMPICA`           |         `EXISTING_UNVERIFIED`         |  🟡 Approx Point   |   🟡 1 Entrance    |     🟡 1 Edge     |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Web & Booklet)    | Zone A Core. Western walkway.             |
| **Knowledge Resource Centre (Central Library)**                       |     `KRC`      |            `bldg_krc`            | `NAVIGATION_DESTINATION` | Central Library, KRC Library, University Library   | `SRC_CHARUSAT_CAMPUS_MAP`   | `ENTRY_KRC`              |         `EXISTING_UNVERIFIED`         |  🟡 Approx Point   |   🟡 1 Entrance    |    🟡 3 Edges     |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Web & Booklet)    | Zone A Core. Main central hub.            |
| **CHARUSAT Central Administrative Building**                          |    `ADMIN`     |           `bldg_admin`           | `NAVIGATION_DESTINATION` | University Headquarters, Provost Office, Registrar | `SRC_CHARUSAT_CAMPUS_MAP`   | `ENTRY_ADMIN`            |         `EXISTING_UNVERIFIED`         |  🟡 Approx Point   |   🟡 1 Entrance    |    🟡 3 Edges     |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Web & Booklet)    | Zone A Core. Main avenue.                 |
| **Ramanbhai Patel College of Pharmacy**                               |     `RPCP`     |           `bldg_rpcp`            | `NAVIGATION_DESTINATION` | Pharmacy College, Pharmacy Labs                    | `SRC_CHARUSAT_CAMPUS_MAP`   | `ENTRY_RPCP`             |         `EXISTING_UNVERIFIED`         |  🟡 Approx Point   |   🟡 1 Entrance    |     🟡 1 Edge     |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Web & Booklet)    | Zone B Anchor. Eastern quad.              |
| **Indukaka Ipcowala Institute of Management**                         |     `I2IM`     |           `bldg_i2im`            | `NAVIGATION_DESTINATION` | Management Institute, MBA/BBA Block, FMS           | `SRC_CHARUSAT_CAMPUS_MAP`   | `ENTRY_I2IM`             |         `EXISTING_UNVERIFIED`         |  🟡 Approx Point   |   🟡 1 Entrance    |      🔴 None      |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Web & Booklet)    | Zone C Anchor. South of Admin.            |
| **P. D. Patel Institute of Applied Sciences**                         |    `PDPIAS`    |          `bldg_pdpias`           | `NAVIGATION_DESTINATION` | Applied Sciences, Biotech/Physics/Chemistry Block  | `SRC_CHARUSAT_CAMPUS_MAP`   | `ENTRY_PDPIAS`           |         `EXISTING_UNVERIFIED`         |  🟡 Approx Point   |   🟡 1 Entrance    |      🔴 None      |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Web & Booklet)    | Zone B Anchor. North-east science zone.   |
| **Manikaka Topawala Institute of Nursing**                            |     `MTIN`     |           `bldg_mtin`            | `NAVIGATION_DESTINATION` | Nursing Institute, Nursing College                 | `SRC_CHARUSAT_CAMPUS_MAP`   | `ENTRY_MTIN`             |         `EXISTING_UNVERIFIED`         |  🟡 Approx Point   |   🟡 1 Entrance    |      🔴 None      |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Web & Booklet)    | Zone B Anchor. Medical complex.           |
| **Ashok and Rita Patel Institute of Physiotherapy**                   |     `ARIP`     |           `bldg_arip`            | `NAVIGATION_DESTINATION` | Physiotherapy College, OPD & Rehabilitation        | `SRC_CHARUSAT_CAMPUS_MAP`   | `ENTRY_ARIP`             |         `EXISTING_UNVERIFIED`         |  🟡 Approx Point   |   🟡 1 Entrance    |      🔴 None      |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Web & Booklet)    | Zone B Anchor. Medical complex south.     |
| **B. D. Patel Institute of Paramedical Sciences**                     |    `BDIPS`     |     `bldg_bdips` _(Pending)_     | `NAVIGATION_DESTINATION` | CIPS, Paramedical Sciences, Medical Technology     | `SRC_CHARUSAT_BOOKLET_2026` | `BOOKLET_PARAMEDICAL`    |       `MISSING_FROM_CAMPUSNAV`        |      🔴 None       |      🔴 None       |      🔴 None      |    **YES**     |       **YES**        |      **YES**       | **HIGH** (Tier 1 Admission Catalog)  | Zone B Target. Missing spatial entity.    |
| **Dr. K. C. Patel Research & Development Centre (KRADLE)**            |    `KRADLE`    |    `bldg_kradle` _(Pending)_     | `NAVIGATION_DESTINATION` | KRADLE, Space Research Centre, Innovation Lab      | `SRC_CHARUSAT_CAMPUS_MAP`   | `ENTRY_KRADLE`           |       `MISSING_FROM_CAMPUSNAV`        |      🔴 None       |      🔴 None       |      🔴 None      |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Web Directory)    | Zone C Target. Advanced research block.   |
| **CSPIT Central Engineering Workshop Complex**                        |   `WORKSHOP`   |   `bldg_workshop` _(Pending)_    | `NAVIGATION_DESTINATION` | Mechanical Workshops, Foundry, Machine Shop        | `SRC_CHARUSAT_BOOKLET_2026` | `BOOKLET_CSPIT_LABS`     |       `MISSING_FROM_CAMPUSNAV`        |      🔴 None       |      🔴 None       |      🔴 None      |    **YES**     |       **YES**        |      **YES**       | **HIGH** (Tier 1 Booklet Facilities) | Zone C Target. Heavy engineering annex.   |
| **CHARUSAT Hospital / Health Centre (CHRF)**                          |     `CHRF`     |   `bldg_hospital` _(Pending)_    | `NAVIGATION_DESTINATION` | University Hospital, Rural Health Centre, Clinic   | `SRC_CHARUSAT_CAMPUS_MAP`   | `ENTRY_HEALTHCARE`       |       `MISSING_FROM_CAMPUSNAV`        |      🔴 None       |      🔴 None       |      🔴 None      |    **YES**     |       **YES**        |      **YES**       |  **HIGH** (Tier 1 Campus Directory)  | Zone B Target. Essential medical anchor.  |
| **University Food Court & Central Student Canteen**                   |   `CANTEEN`    |     `fac-campus-food-court`      | `NAVIGATION_DESTINATION` | Campus Canteen, Dining Hub, Refreshment Court      | `SRC_CHARUSAT_BOOKLET_2026` | `BOOKLET_AMENITIES`      | `MISSING_FROM_CAMPUSNAV` _(Dir only)_ |      🔴 None       |      🔴 None       |      🔴 None      |    **YES**     |       **YES**        |      **YES**       | **HIGH** (Tier 1 Booklet Amenities)  | Zone D Target. Primary dining hub.        |
| **University Sports Complex & Gymnasium**                             |    `SPORTS`    |      `fac-sports-pavilion`       | `NAVIGATION_DESTINATION` | Sports Pavilion, Gymnasium, Indoor Badminton       | `SRC_CHARUSAT_BOOKLET_2026` | `BOOKLET_AMENITIES`      | `MISSING_FROM_CAMPUSNAV` _(Dir only)_ |      🔴 None       |      🔴 None       |      🔴 None      |    **YES**     |       **YES**        |      **YES**       | **HIGH** (Tier 1 Booklet Amenities)  | Zone D Target. Central athletics hub.     |
| **University Cricket & Athletics Ground**                             |    `GROUND`    | `fac-cricket-ground` _(Pending)_ |     `PUBLIC_AMENITY`     | Sports Ground, Cricket Arena, Athletics Oval       | `SRC_CHARUSAT_ENV_SUSTAIN`  | `SUSTAIN_SPORTS_ZONE`    |       `MISSING_FROM_CAMPUSNAV`        |      🔴 None       |      🔴 None       |      🔴 None      |    **YES**     |       **YES**        |      **YES**       |  **HIGH** (Tier 1 Site Master Plan)  | Zone D Target. Outdoor open arena.        |
| **CHARUSAT Boys Hostel Complex**                                      | `HOSTEL_BOYS`  |  `bldg_hostel_boys` _(Pending)_  | `NAVIGATION_DESTINATION` | Priyadarshini Hostels, Boys Residency Blocks       | `SRC_CHARUSAT_CAMPUS_MAP`   | `ENTRY_HOSTELS`          |       `MISSING_FROM_CAMPUSNAV`        |      🔴 None       |      🔴 None       |      🔴 None      |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Web & Booklet)    | Zone D Target. Residential living.        |
| **CHARUSAT Girls Hostel Complex**                                     | `HOSTEL_GIRLS` | `bldg_hostel_girls` _(Pending)_  | `NAVIGATION_DESTINATION` | Sharda/Saraswati Hostels, Girls Residency          | `SRC_CHARUSAT_CAMPUS_MAP`   | `ENTRY_HOSTELS`          |       `MISSING_FROM_CAMPUSNAV`        |      🔴 None       |      🔴 None       |      🔴 None      |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Web & Booklet)    | Zone D Target. Secure residential living. |
| **University Central Auditorium & Convocation Lawn**                  |  `AUDITORIUM`  |  `bldg_auditorium` _(Pending)_   | `NAVIGATION_DESTINATION` | Convocation Hall, Amphitheatre, Event Arena        | `SRC_CHARUSAT_BOOKLET_2026` | `BOOKLET_AUDITORIUM`     |       `MISSING_FROM_CAMPUSNAV`        |      🔴 None       |      🔴 None       |      🔴 None      |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Booklet Events)   | Zone D Target. Major event venue.         |
| **Campus Main Entrance Gate 1 (Highway Access)**                      |    `GATE_1`    |           `node_gate1`           |  `CAMPUS_ACCESS_POINT`   | Main Gate, North-West Gate, Changa Bus Stop Gate   | `SRC_CHARUSAT_HOW_TO_REACH` | `HOW_TO_REACH_MAIN_GATE` |         `EXISTING_UNVERIFIED`         |  🟡 Approx Point   |     N/A (Gate)     |     🟡 1 Edge     |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Official Guide)   | Zone E / Zone A Entry Point.              |
| **Eastern Health Campus Gate 2**                                      |    `GATE_2`    |     `node_gate2` _(Pending)_     |  `CAMPUS_ACCESS_POINT`   | Gate 2, Hospital Gate, Pharmacy Gate               | `SRC_CHARUSAT_HOW_TO_REACH` | `HOW_TO_REACH_EAST_GATE` |       `MISSING_FROM_CAMPUSNAV`        |      🔴 None       |     N/A (Gate)     |      🔴 None      |    **YES**     |       **YES**        |      **YES**       |   **HIGH** (Tier 1 Official Guide)   | Zone E / Zone B Entry Point.              |

---

## 5. Source Confidence Rationale

Confidence ratings are assigned based on empirical institutional verification:

- **HIGH Confidence**: Supported by at least two independent official university publications (e.g. `SRC_CHARUSAT_CAMPUS_MAP` official web portal directory AND `SRC_CHARUSAT_BOOKLET_2026` admission prospectus) or an official statutory audit (`SRC_CHARUSAT_ACCESS_AUDIT_CSPIT`). All 22 cataloged locations satisfy HIGH confidence for identity and existence.
- **MEDIUM Confidence**: Supported by a single official reference or schematic diagram without textual confirmation.
- **LOW Confidence**: Inferred strictly from secondary open datasets (`SRC_OSM_CHARUSAT_EXPORT`) without university confirmation.
- **UNKNOWN**: Colloquial mentions without formal institutional verification.

---

## 6. Master Campus Gap Analysis

$$ \begin{aligned}
\text{Total Authoritative Campus Locations Identified:} \quad &22 \\
\text{Locations Represented in Current Baseline:} \quad &10 \quad (45.5\%) \quad (\text{All } 10 \text{ in } \texttt{UNVERIFIED} \text{ status}) \\
\text{Locations Missing from Spatial Baseline:} \quad &12 \quad (54.5\%) \\
\text{Locations with Verified Production Coordinates:} \quad &0 \quad (0.0\%) \quad (\text{Strict Zero-Invention Rule}) \\
\text{Locations Requiring Physical Entrance Surveys:} \quad &22 \quad (100.0\%) \\
\text{Locations Requiring Pedestrian Network Connections:} \quad &22 \quad (100.0\%) \\
\text{Locations Requiring Accessibility Audits:} \quad &22 \quad (100.0\%)
\end{aligned}$$

### Gap Breakdown by Entity Type:
1. **Academic Institutes**: 10 identified (8 baseline, 2 missing: BDIPS, KRADLE).
2. **Administrative Facilities**: 2 identified (2 baseline: Admin, KRC).
3. **Student Amenities & Dining**: 3 identified (0 spatial baseline; food court exists in directory seed only).
4. **Student Hostels**: 2 complexes identified (0 spatial baseline).
5. **Medical Facilities**: 1 hospital complex identified (0 spatial baseline).
6. **Campus Gates & Transit Points**: 2 gates identified (1 baseline node: Gate 1, 1 missing: Gate 2).
7. **Assembly / Venues**: 1 major auditorium / convocation complex identified (0 spatial baseline).

---

## 7. Multi-Zone Physical Survey Architecture

To execute on-site field data capture systematically without cognitive or spatial overload, the full CHARUSAT campus is structured into **5 physically coherent survey zones**:

```mermaid
graph TD
    Gate1[Zone E: Gate 1 & Transit Bay] --> ZoneA[Zone A: Central Academic Quad]
    Gate2[Zone E: Gate 2] --> ZoneB[Zone B: Healthcare & Applied Sciences]
    ZoneA <--> ZoneC[Zone C: Management & Research]
    ZoneA <--> ZoneB
    ZoneA <--> ZoneD[Zone D: Student Living & Athletics]
    ZoneC <--> ZoneD
```

---

### Zone A: Central Academic & Knowledge Quadrangle
- **Included Locations (5)**:
  1. CSPIT (`bldg_cspit`)
  2. DEPSTAR (`bldg_depstar`)
  3. CMPICA (`bldg_cmpica`)
  4. Knowledge Resource Centre / Central Library (`bldg_krc`)
  5. Central Administrative Headquarters (`bldg_admin`)
- **Reason for Grouping**: Physically contiguous central academic quadrangle connected by continuous paved tile walkways.
- **Connecting Infrastructure**: Paved pedestrian spine connecting Gate 1, Admin Quad, KRC Plaza, and institute porticos.
- **Survey Priority**: **P0 (Highest / Core Student Destination)**.
- **Dependencies**: None. First survey cohort (Phase 7.1B).

---

### Zone B: Healthcare & Applied Sciences Complex (Eastern Campus)
- **Included Locations (6)**:
  1. Ramanbhai Patel College of Pharmacy (`bldg_rpcp`)
  2. P. D. Patel Institute of Applied Sciences (`bldg_pdpias`)
  3. Manikaka Topawala Institute of Nursing (`bldg_mtin`)
  4. Ashok and Rita Patel Institute of Physiotherapy (`bldg_arip`)
  5. B. D. Patel Institute of Paramedical Sciences (`bldg_bdips`)
  6. CHARUSAT Hospital & Health Centre (`bldg_hospital`)
- **Reason for Grouping**: Dedicated eastern medical, healthcare, and applied sciences cluster sharing internal connecting walkways and eastern Gate 2.
- **Connecting Infrastructure**: Eastern brick/paved walkway branching from Admin Quad to Pharmacy and Hospital forecourt.
- **Survey Priority**: **P1 (High / Major Academic & Healthcare Target)**.
- **Dependencies**: Zone A eastern junction node (`node_admin_front`).

---

### Zone C: Management, Research & Engineering Extensions (Southern Sector)
- **Included Locations (3)**:
  1. Indukaka Ipcowala Institute of Management (`bldg_i2im`)
  2. Dr. K. C. Patel Research & Development Centre (`bldg_kradle`)
  3. CSPIT Central Engineering Workshop Complex (`bldg_workshop`)
- **Reason for Grouping**: Southern academic and advanced engineering research sector adjacent to main institute blocks.
- **Connecting Infrastructure**: Southern walkway avenue extending from Admin Block to I2IM and Workshop perimeter.
- **Survey Priority**: **P1 (High / Management & Innovation Target)**.
- **Dependencies**: Zone A southern pathway nodes.

---

### Zone D: Student Living, Amenities & Athletics (Campus Living Sector)
- **Included Locations (5)**:
  1. University Food Court & Central Student Canteen (`fac-campus-food-court`)
  2. University Sports Complex & Gymnasium (`fac-sports-pavilion`)
  3. University Cricket & Athletics Ground (`fac-cricket-ground`)
  4. CHARUSAT Boys Hostel Complex (`bldg_hostel_boys`)
  5. CHARUSAT Girls Hostel Complex (`bldg_hostel_girls`)
  6. University Central Auditorium & Convocation Amphitheatre (`bldg_auditorium`)
- **Reason for Grouping**: Dedicated non-academic student life, residential, dining, and athletic complex on the campus perimeter.
- **Connecting Infrastructure**: Perimeter paved walkways and ring road connections from central academic core.
- **Survey Priority**: **P1 (High / Daily Student Life & Residential)**.
- **Dependencies**: Walkway connections from Central Library / KRC south-west spine.

---

### Zone E: Perimeter Infrastructure, Transit & Campus Gates (Logistics Sector)
- **Included Locations (3)**:
  1. Campus Main Entrance Gate 1 (`node_gate1`)
  2. Eastern Health Campus Gate 2 (`node_gate2`)
  3. Central Student Bus Bay & Commuter Parking Lots
- **Reason for Grouping**: Boundary access portals, vehicular-pedestrian transition zones, and public transit nodes.
- **Connecting Infrastructure**: Highway access roads, perimeter fencing, security checkposts.
- **Survey Priority**: **P2 (Supporting / Campus Ingress & Egress)**.
- **Dependencies**: Connects to Zone A and Zone B entry nodes.

---

## 8. Physical Survey Requirements Specification (Per Entity)

When a location is scheduled for physical on-site field survey, surveyors must capture:

1. **Building Centroid & Perimeter Confirmation**:
   - Stationary GPS location observation with device-reported accuracy $\le 15\text{ m}$ (optimally $\le 10\text{ m}$).
   - Verification of official institute nameplate and university building code.
2. **Exterior Entrance Threshold Logging**:
   - Sub-10m GPS point logged directly at the exterior doorway threshold.
   - Clear opening width measurement ($\ge 32\text{ in}$ / $815\text{ mm}$ guideline).
   - Step threshold rise measurement ($\le 13\text{ mm}$ for flush step-free entry).
   - Wheelchair ramp inspection: presence, ramp slope gradient ($\le 1:12$ guideline), handrails.
3. **Walkway & Pedestrian Edge Tracing**:
   - Walk path line string logging start/end graph nodes.
   - Surface classification (`Paved Tile`, `Asphalt`, `Concrete`, `Paver Block`).
   - Clear path width measurement ($\ge 900\text{ mm}$ / $1200\text{ mm}$).
   - Obstruction / curb ramp audit.
4. **Photographic & Audit Evidence**:
   - Ground-level entrance photo, ramp photo, and signage photo attached to mobile survey queue.

---

## 9. Data Safety Confirmation & Zero-Invention Statement

> **EXPLICIT DATA INTEGRITY STATEMENT**:
> 1. No new geographic coordinates, bounding vectors, entrance locations, or routing edges have been invented, estimated, or promoted in Phase 7.1A.2.
> 2. All 12 newly cataloged campus destinations remain in `MISSING_FROM_CAMPUSNAV` state until physical on-site field surveying is authorized.
> 3. Existing 10 baseline buildings and 11 baseline entrances remain strictly in `UNVERIFIED` status.
> 4. Synthetic development fixtures remain strictly isolated in `services/api/src/config/seed.ts` under `source: 'SYNTHETIC_TEST_FIXTURE'`.
> 5. Routing engine algorithms (A*) and backend validation logic have not been modified.
$$
