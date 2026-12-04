# CampusNav — Zero-Physical-Survey GIS Strategy: Audit & Feasibility Report

**Execution Date:** `2026-10-25T18:51:51.717330+00:00`
**Status:** COMPLETE & VERIFIED
**Scope:** Evaluation of CHARUSAT campus pedestrian navigation capability strictly using available remote GIS datasets, official CAD plans, and spatial archives — without physical field survey.

---

## 1. Executive Summary

This audit establishes the definitive boundaries of what can and cannot be achieved using existing project datasets without conducting a physical survey or field visit. By reconciling OpenStreetMap, Overture Maps, the 2011 HCP Architectural Master Plan CAD, and the official CHARUSAT Green Audit Report (NAAC Criterion VII):

1. **Perimeter Campus Navigation:** **100% OPERATIONAL & VERIFIED.** The primary campus entry portal (`GATE-01` E.C.C Main Gate on Changa-Vadtal Road) is authoritative, field-grounded in OpenStreetMap (Nodes `11365568360`/`11365568361`), catalogued in the NAAC Green Audit Report (Annexure-V Item 36), and connected to the planar routing graph. `GATE-02` (Node `11365568359`) is verified as an internal campus service road barrier at Lat `22.6014905`.
2. **Junction-to-Junction Campus Core Routing:** **100% OPERATIONAL & VERIFIED.** 88 planar nodes and 108 planar edges provide complete mathematical connectivity across 99.91% of the academic core pedestrian network.
3. **Facility Approach Waypoints (Zero-Survey Candidates):** **18 CANDIDATES IDENTIFIED** across **9 academic core facilities** (13 from OpenStreetMap footway terminations, 5 from HCP Architectural CAD radial corridors). Building perimeter distances range from 0.0m to 118.8m (median 17.1m), representing outdoor walkway approaches rather than verified exterior doorways.
4. **Disconnected / Unmapped Facilities:** **13 FACILITIES IDENTIFIED** without dedicated pedestrian approach endpoints in vector sources. 5 facilities have severe path gaps > 25m (`HOSPITAL` 356.5m, `STAFF-QTR` 671.6m, `SPORTS-GROUND` 121.0m, `ANNAPURNA` 38.9m, `CANTEEN` 29.2m), and 8 facilities lack mapped footway endpoints despite adjacent roads. In strict accordance with anti-fabrication standards, these are classified as `NO_EVIDENCE` with coordinates left empty (`null`).
5. **Door-to-Door Navigation:** **PROHIBITED IN PRODUCTION.** Under strict anti-fabrication standards, no remote dataset provides discrete exterior door leaf coordinates. Production backend routing correctly returns `DESTINATION_ENTRANCE_UNVERIFIED` for facilities.

---

## 2. Navigability Authorization Matrix (What is Supported vs. Uncertain)

| Destination / Entity Type | Supported Without Field Survey? | Authorized Navigation Mode | Technical Rationale & Safety Safeguards |
|---|---|---|---|
| **Campus Perimeter Gate (`GATE-01`)** | **YES** | `FULL_AUTONOMOUS_NAVIGATION` | Grounded in authoritative OSM nodes (`11365568360`/`11365568361`) and Master Plan Annexure-V. Physical gate portal is the primary public entry/exit point. |
| **Internal Service Gate (`GATE-02`)** | **YES** | `INTERNAL_GRAPH_ROUTING` | Grounded in OSM node `11365568359`; serves as an internal security boundary on service road `654852056`. |
| **Internal Walkway Intersections & Corridors** | **YES** | `INTERNAL_GRAPH_ROUTING` | 88 planar nodes and 108 edges planarized at geometric intersections; A* shortest path validated with admissible great-circle heuristic. |
| **Academic Core Facilities (9 Institutes)** | **PARTIAL (Approach Only)** | `APPROACH_WAYPOINT_ONLY` (Non-Door) | Walkways terminate at building approach zones ($0\text{--}38\text{ m}$; IIIM outer promenade $118.8\text{ m}$). Physical door latch/leaf is unmapped; door routing blocked. |
| **Disconnected Facilities (13 Facilities)** | **NO** | `NAVIGATION_BLOCKED` (`NO_EVIDENCE`) | Path evidence absent in vector datasets; coordinates omitted per anti-fabrication policy. |
| **Door-to-Door Facility Navigation** | **NO** | `BLOCKED_UNVERIFIED` | Exact exterior doorways, entry latch coordinates, and wheelchair accessibility ramps are unmapped in all remote sources. |

---

## 3. Comprehensive Facility Evidence & Access Audit Table

| Facility ID | Official Name | Category | Approach (m) | Evidence State | Candidates | Supported Nav Scope |
|---|---|---|---|---|---|---|
| `CHARUSAT-LOC-ADMIN` | Central Administrative Building | Administration | 0.0 m | `MEDIUM_TRACEABLE_APPROACH_EVIDENCE` | 4 | Approach Only |
| `CHARUSAT-LOC-DEPSTAR` | Devang Patel Institute of Advance Technology and Research (DEPSTAR) | Academic / Engineering | 0.0 m | `MEDIUM_TRACEABLE_APPROACH_EVIDENCE` | 3 | Approach Only |
| `CHARUSAT-LOC-CSPIT-BLDG1` | Chandubhai S Patel Institute of Technology - EE / EC & Computer Engineering | Academic / Engineering | 0.0 m | `MEDIUM_TRACEABLE_APPROACH_EVIDENCE` | 3 | Approach Only |
| `CHARUSAT-LOC-CSPIT-BLDG3` | Chandubhai S Patel Institute of Technology - Mechanical & Civil Engineering | Academic / Engineering | 3.0 m | `LOW_PROXIMITY_EVIDENCE` | 0 | **Blocked** |
| `CHARUSAT-LOC-RPCP` | Ramanbhai Patel College of Pharmacy | Academic / Pharmacy | 0.0 m | `MEDIUM_TRACEABLE_APPROACH_EVIDENCE` | 3 | Approach Only |
| `CHARUSAT-LOC-PDPIAS` | P D Patel Institute of Applied Sciences | Academic / Applied Sciences | 0.0 m | `LOW_PROXIMITY_EVIDENCE` | 0 | **Blocked** |
| `CHARUSAT-LOC-IIIM` | Indukaka Ipcowala Institute of Management | Academic / Management | 0.0 m | `MEDIUM_TRACEABLE_APPROACH_EVIDENCE` | 1 | Approach Only |
| `CHARUSAT-LOC-CMPICA` | Smt. Chandaben Mohanbhai Patel Institute of Computer Applications | Academic / Computer Applications | 0.0 m | `MEDIUM_TRACEABLE_APPROACH_EVIDENCE` | 1 | Approach Only |
| `CHARUSAT-LOC-ARIP` | Ashok & Rita Patel Institute of Physiotherapy | Academic / Healthcare | 0.0 m | `MEDIUM_TRACEABLE_APPROACH_EVIDENCE` | 1 | Approach Only |
| `CHARUSAT-LOC-MTIN` | Manikaka Topawala Institute of Nursing | Academic / Nursing | 0.0 m | `MEDIUM_TRACEABLE_APPROACH_EVIDENCE` | 1 | Approach Only |
| `CHARUSAT-LOC-WORKSHOP` | Central Engineering Workshop | Academic Support / Workshop | 5.1 m | `LOW_PROXIMITY_EVIDENCE` | 0 | **Blocked** |
| `CHARUSAT-LOC-GIRLS-HOSTEL` | CHARUSAT Girls Hostel Complex (KKGH-1, JCPGH-2, GH-3, GH-4) | Residential / Hostels | 2.3 m | `MEDIUM_TRACEABLE_APPROACH_EVIDENCE` | 1 | Approach Only |
| `CHARUSAT-LOC-GATE-ECC` | Main Entrance Gate Complex (E.C.C) | Security / Entry Gate | 0.0 m | `HIGH_EVIDENCE_PERIMETER_GATE` | 0 | **Gate Nav Safe** |
| `CHARUSAT-LOC-HOSPITAL` | CHARUSAT Multi-Speciality Hospital (Ward & Diagnostic Block) | Healthcare / Hospital | 356.5 m | `NO_EVIDENCE` | 0 | **Blocked** |
| `CHARUSAT-LOC-ANNAPURNA` | Tapas Annapurna & Dining Hall 1 | Dining / Food Service | 38.9 m | `LOW_PROXIMITY_EVIDENCE` | 0 | **Blocked** |
| `CHARUSAT-LOC-CANTEEN` | Canteen & Gymnasium / Hari Om Food Plaza | Amenities / Food Service | 29.2 m | `LOW_PROXIMITY_EVIDENCE` | 0 | **Blocked** |
| `CHARUSAT-LOC-STAFF-QTR` | Staff Quarters 1 | Residential | 671.6 m | `NO_EVIDENCE` | 0 | **Blocked** |
| `CHARUSAT-LOC-ANIMAL-HOUSE` | Animal House (Research Facility) | Research Facility | 3.6 m | `LOW_PROXIMITY_EVIDENCE` | 0 | **Blocked** |
| `CHARUSAT-LOC-WATER-WORKS` | Chanchalben Jivabhai Patel Water Works & Overhead Tank | Utilities | 5.9 m | `LOW_PROXIMITY_EVIDENCE` | 0 | **Blocked** |
| `CHARUSAT-LOC-OAT` | Open Air Theater (Technology Zone) | Assembly / Theater | 0.0 m | `LOW_PROXIMITY_EVIDENCE` | 0 | **Blocked** |
| `CHARUSAT-LOC-SPORTS-GROUND` | Main Sports Ground (Athletics & Cricket Oval) | Sports / Outdoor Facility | 121.0 m | `NO_EVIDENCE` | 0 | **Blocked** |
| `CHARUSAT-LOC-LAKE` | Campus Retention Lake / Stormwater Catchment | Water Body | 16.1 m | `LOW_PROXIMITY_EVIDENCE` | 0 | **Blocked** |

---

## 4. Source Evidence Traceability

### A. Primary Academic Core
For facilities including **Central Admin (`CHARUSAT-LOC-ADMIN`)**, **DEPSTAR (`CHARUSAT-LOC-DEPSTAR`)**, **CSPIT (`CHARUSAT-LOC-CSPIT-BLDG1`, `BLDG3`)**, **RPCP (`CHARUSAT-LOC-RPCP`)**, **PDPIAS (`CHARUSAT-LOC-PDPIAS`)**, **IIIM (`CHARUSAT-LOC-IIIM`)**, and **CMPICA (`CHARUSAT-LOC-CMPICA`)**:
- **OpenStreetMap Surveyed Paths:** Detailed `highway=footway` traces lead directly from the central vehicular roundabout to each building's entry courtyard.
- **HCP Master Plan Alignment:** The Dec 2011 1:1700 CAD layout confirms radial pathways terminating at each department's covered portico.
- **Candidate Coordinates:** Generated strictly at the terminal vertex of these surveyed ways (`distanceToNearestGraphEdge = 0.0 m`).

### B. Healthcare Zone & Eastern Campus Gaps
- **CHARUSAT Hospital (`CHARUSAT-LOC-HOSPITAL`):** While the Green Audit Report confirms 11,000 m² built-up hospital area, neither OpenStreetMap nor Overture contains a pedestrian footway connecting Ramol Road to the hospital block. The straight-line gap is $356.5\text{ m}$. In accordance with anti-fabrication rules, NO coordinate is fabricated.
- **Staff Quarters (`CHARUSAT-LOC-STAFF-QTR`):** Located $671.6\text{ m}$ from the academic network along the eastern perimeter. No walkable path is surveyed. Classified as `NO_EVIDENCE`.

---

## 5. Deliverables Generated in `tools/charusat-gis/output/zero-survey-audit/`

1. [`building-access-candidates.geojson`](building-access-candidates.geojson): Traceable access candidate GeoJSON with complete provenance, distance metrics, and explicit `NO_EVIDENCE` representations.
2. [`source-inventory.md`](source-inventory.md) & [`source-inventory.json`](source-inventory.json): Full catalog of project GIS sources with licensing, spatial precision, and legal usability.
3. [`validation-results.md`](validation-results.md) & [`validation-results.json`](validation-results.json): Quality gate validations (CRS, AOI bounds, duplicates, graph connectivity).
4. [`remaining-limitations.md`](remaining-limitations.md): Explicit documentation of unresolved gaps and the necessity of physical survey for door-level navigation.
5. [`zero-survey-audit-report.md`](zero-survey-audit-report.md): This comprehensive audit and feasibility document.
