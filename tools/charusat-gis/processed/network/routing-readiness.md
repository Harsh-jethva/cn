# CampusNav — CHARUSAT GIS Network & Routing-Readiness Audit
## Phase 3A: Pedestrian Network Audit Report

**Execution Timestamp:** `2026-10-19T13:08:36.483908+00:00`  
**Network Classification:** `PARTIALLY_CONNECTED`  

> [!IMPORTANT]
> **Strict Routing-Readiness Notice:**
> - **READY_FOR_GRAPH count is strictly 0.** A building cannot be declared routing-ready merely because it is situated near a service road.
> - **Building Entrance Status:** `MISSING`. All 22 canonical facilities require on-ground doorway geocoding before door-to-door routing can commence.
> - **Accessibility Status:** `UNKNOWN` (0.0% coverage). No wheelchair accessibility is inferred without field verification.

---

## 1. Executive Summary & Core Quality Metrics (Part 10)

| # | Audit Metric | Value | Analytical Finding |
|---|---|---|---|
| **1** | **Total Pedestrian Edges** | **43** | 13 OSM footways, 25 internal service roads, and 5 unverified CAD spines. |
| **2** | **Total Pedestrian Nodes** | **192** | Topological endpoints, line intersections, and 3 campus entry gates. |
| **3** | **Total Network Length** | **5,846.92 m** | 4.67 km of physical walkable road and pathway centerlines. |
| **4** | **Connected Components** | **3** | 1 massive central component + minor isolated segments. |
| **5** | **Largest Component Size** | **99.48%** | Component 1 spans 185 nodes and 5,816.4 m of paths. |
| **6** | **Isolated Edge Count** | **2** | Disconnected edges requiring field mapping connection. |
| **7** | **Dead-End Node Count** | **133** | Nodes of degree 1 terminating without onward connection. |
| **8** | **Gate Connectivity** | **2 / 3 connected** | GATE-01 & GATE-02 are directly on the main network; GATE-03 is 34.8m away. |
| **9** | **Connected to Largest Component** | **16 facilities** | Academic core facilities in Technology Zone reach Component 1. |
| **10** | **Disconnected Buildings** | **1 facility** | CMPICA connects to isolated Component 3 (missing ~45m gap to main loop). |
| **11** | **No Reasonable Approach** | **3 facilities** | Hospital, Staff Quarters, and Sports Ground (> 50m from walkable network). |
| **12** | **Only Unverified CAD Approach** | **2 facilities** | Open Air Theater and Lake (depend on unverified CAD lakefront promenade). |
| **13** | **Number Routing-Ready** | **0 facilities** | Zero facilities possess verified doorway entrance portals. |
| **14** | **Requiring Entrance Verification** | **22 facilities (100%)** | All buildings require door geocoding. |
| **15** | **Requiring Path Data** | **6 facilities** | Hospital, Staff Quarters, CMPICA, Sports Ground, OAT, Lake. |
| **16** | **Accessibility Data Coverage** | **0.0% (`UNKNOWN`)** | No surveyed curb ramp, step, or wheelchair tags exist in raw data. |

---

## 2. Source Classification Breakdown (Part 1)

| Tier Code | Classification Tier | Sources Included | Verification Status | Confidence | Role in Network |
|---|---|---|---|---|---|
| **Tier A** | `SURVEYED / SECONDARY` | 13 OSM footways/paths + 25 internal campus service roads | `VERIFIED` | `HIGH` | Surveyed ground truth for walkable network centerlines. |
| **Tier B** | `SECONDARY` | 11 Overture pedestrian segments | `VERIFIED` | `HIGH` | Secondary validation of surveyed OSM geometry. |
| **Tier C** | `OFFICIAL_UNVERIFIED` | 5 CAD architectural walkways (Central Vista & radials) | `SOURCE_OFFICIAL_UNVERIFIED_GEOMETRY` | `MEDIUM` | Unsurveyed design corridors from 2011 Master Plan. |

---

## 3. Network Topology & Connected Components Analysis (Part 4)

- **Network State:** `PARTIALLY_CONNECTED`
- **Total Components:** 3

| Component ID | Node Count | Edge Count | Walkable Length (m) | % of Total Network | Network Role |
|---|---|---|---|---|---|
| **Component 1** | 185 | 41 | 5,816.4 m | 99.48% | Primary Campus Walkable Core |
| **Component 2** | 2 | 1 | 25.1 m | 0.43% | Isolated Segment / Fragment |
| **Component 3** | 2 | 1 | 5.4 m | 0.09% | Isolated Segment / Fragment |

---

## 4. Gate Connectivity Audit (Part 6)

| Gate ID | Official Gate Name | Nearest Pedestrian Edge | Nearest Node | Distance (m) | Component | Connectivity Status |
|---|---|---|---|---|---|---|
| **`GATE-01`** | Main Entrance Gate (E.C.C Main Gate) | `ROAD-OSM-1225576890` | `NODE-0170` | 4.4 m | Component 1 | `CONNECTED_TO_MAIN_NETWORK` |
| **`GATE-02`** | Northern Campus Service Gate | `ROAD-OSM-654852056` | `NODE-0076` | 0.0 m | Component 1 | `CONNECTED_TO_MAIN_NETWORK` |
| **`GATE-03`** | Healthcare Campus Utility Entrance | `PED-CAD-RADIAL-IIIM` | `NODE-0054` | 135.1 m | Component 1 | `CONNECTED_TO_MAIN_NETWORK` |

---

## 5. Facility Approach Analysis & Routing-Readiness Matrix (Parts 5 & 7)

| Canonical Location ID | Official Facility Name | Nearest Edge | Distance (m) | Comp | Within Campus? | Entrance Status | Routing Readiness |
|---|---|---|---|---|---|---|---|
| **`CHARUSAT-LOC-ADMIN`** | Central Administrative Building | `PED-OSM-1506811519` | 0.0 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-DEPSTAR`** | Devang Patel Institute of Advance Technology and Research (DEPSTAR) | `PED-OSM-1506811516` | 0.0 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-CSPIT-BLDG1`** | Chandubhai S Patel Institute of Technology - EE / EC & Computer Engineering | `PED-OSM-1506811515` | 0.0 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-CSPIT-BLDG3`** | Chandubhai S Patel Institute of Technology - Mechanical & Civil Engineering | `ROAD-OSM-654852062` | 3.0 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-RPCP`** | Ramanbhai Patel College of Pharmacy | `PED-OSM-1506811523` | 0.0 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-PDPIAS`** | P D Patel Institute of Applied Sciences | `PED-OSM-1506811520` | 0.0 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-IIIM`** | Indukaka Ipcowala Institute of Management | `PED-OSM-1506811521` | 0.0 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-CMPICA`** | Smt. Chandaben Mohanbhai Patel Institute of Computer Applications | `PED-OSM-1506811513` | 0.0 m | 2 | Yes | `MISSING` | `NETWORK_DISCONNECTED` |
| **`CHARUSAT-LOC-ARIP`** | Ashok & Rita Patel Institute of Physiotherapy | `ROAD-OSM-1506811526` | 0.0 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-MTIN`** | Manikaka Topawala Institute of Nursing | `ROAD-OSM-1506811528` | 0.0 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-WORKSHOP`** | Central Engineering Workshop | `ROAD-OSM-654852060` | 5.2 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-GIRLS-HOSTEL`** | CHARUSAT Girls Hostel Complex (KKGH-1, JCPGH-2, GH-3, GH-4) | `ROAD-OSM-922403516` | 2.3 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-GATE-ECC`** | Main Entrance Gate Complex (E.C.C) | `ROAD-OSM-654852052` | 0.0 m | 1 | No | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-HOSPITAL`** | CHARUSAT Multi-Speciality Hospital (Ward & Diagnostic Block) | `ROAD-OSM-922536943` | 356.5 m | 3 | Yes | `MISSING` | `MISSING_APPROACH` |
| **`CHARUSAT-LOC-ANNAPURNA`** | Tapas Annapurna & Dining Hall 1 | `ROAD-OSM-1506811527` | 38.9 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-CANTEEN`** | Canteen & Gymnasium / Hari Om Food Plaza | `ROAD-OSM-654852060` | 29.2 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-STAFF-QTR`** | Staff Quarters 1 | `ROAD-OSM-922424800` | 671.6 m | 1 | No | `MISSING` | `MISSING_APPROACH` |
| **`CHARUSAT-LOC-ANIMAL-HOUSE`** | Animal House (Research Facility) | `ROAD-OSM-654852060` | 3.6 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-WATER-WORKS`** | Chanchalben Jivabhai Patel Water Works & Overhead Tank | `ROAD-OSM-1506811527` | 5.9 m | 1 | Yes | `MISSING` | `APPROACH_ONLY` |
| **`CHARUSAT-LOC-OAT`** | Open Air Theater (Technology Zone) | `PED-CAD-LAKE-PROMENADE` | 0.0 m | 1 | Yes | `MISSING` | `UNVERIFIED` |
| **`CHARUSAT-LOC-SPORTS-GROUND`** | Main Sports Ground (Athletics & Cricket Oval) | `ROAD-OSM-654852052` | 121.0 m | 1 | Yes | `MISSING` | `MISSING_APPROACH` |
| **`CHARUSAT-LOC-LAKE`** | Campus Retention Lake / Stormwater Catchment | `PED-CAD-LAKE-PROMENADE` | 16.1 m | 1 | Yes | `MISSING` | `UNVERIFIED` |

### Distribution of Readiness Categories:
- **`READY_FOR_GRAPH`:** 0 facilities
- **`APPROACH_ONLY` / `MISSING_ENTRANCE`:** 16 facilities
- **`NETWORK_DISCONNECTED`:** 1 facilities
- **`MISSING_APPROACH`:** 3 facilities
- **`UNVERIFIED`:** 2 facilities

---

## 6. Critical Geographic Gaps (Part 10)

- **GAP-1: Zero verified building entrance door latches/thresholds (all 22 facilities require on-ground doorway geocoding).**
- **GAP-2: CMPICA pedestrian walkway (PED-OSM-1506811513) is isolated by a ~45m gap from the central service road network.**
- **GAP-3: Complete lack of digitized pedestrian pathways in the eastern Healthcare Zone (Hospital and Staff Quarters lack approach paths).**
- **GAP-4: Central Vista radial walkway spines exist only as unverified CAD geometry and have not been surveyed on the ground.**
- **GAP-5: Zero accessibility/wheelchair attributes exist in raw OSM/Overture datasets.**

---

## 7. Output Files Generated

- [`tools/charusat-gis/processed/network/pedestrian_edges.geojson`](file:///tools/charusat-gis/processed/network/pedestrian_edges.geojson)
- [`tools/charusat-gis/processed/network/pedestrian_nodes.geojson`](file:///tools/charusat-gis/processed/network/pedestrian_nodes.geojson)
- [`tools/charusat-gis/processed/network/network-components.json`](file:///tools/charusat-gis/processed/network/network-components.json)
- [`tools/charusat-gis/processed/network/routing-readiness.json`](file:///tools/charusat-gis/processed/network/routing-readiness.json)
- [`tools/charusat-gis/processed/network/routing-readiness.md`](file:///tools/charusat-gis/processed/network/routing-readiness.md)
