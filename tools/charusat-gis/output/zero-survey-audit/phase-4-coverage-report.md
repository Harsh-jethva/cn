# CampusNav Phase 4 — Zero-Survey Routing Coverage Expansion Report

**Execution Date:** `2026-10-25T19:11:52.169948+00:00`
**Phase:** Phase 4 — Zero-Survey Routing Coverage & Spatial Role Classification
**Scope:** Technical reachability audit, spatial role taxonomy, and unevidenced gap investigation across all 22 CHARUSAT facilities.

---

## 1. Executive Summary

Under the strict **Zero-Physical-Survey Policy**, Phase 4 established a formal taxonomy of campus access candidates, performed an exhaustive spatial investigation of all 13 unreachable facilities across raw OSM, Overture, and CAD layers, and synthesized a machine-readable reachability matrix.

### Key Outcomes:
1. **Spatial Role Taxonomy Applied:** Access candidates were classified into discrete spatial roles:
   - `FACILITY_APPROACH_CANDIDATE` (17 candidates across 8 facilities): Walkway terminations within $0	ext{--}38	ext{ m}$ of the building perimeter.
   - `OUTER_PROMENADE_WAYPOINT` (1 candidate: `ENT-CAND-PED-CAD-RADIAL-IIIM-END`): Located $118.8	ext{ m}$ from the IIIM building at the edge of the central vista green; accurately reclassified to prevent misleading users.
   - `NO_EVIDENCE` (13 facilities): Completely unevidenced facilities preserved with empty (`null`) geometries.
2. **Zero Fabricated Geometry:** All 13 disconnected facilities were investigated against raw OSM ways, Overture segments, and CAD overlays. Because no vector footway or doorway exists in project files, **zero synthetic edges were added**, preventing erroneous navigation to walls or service areas.
3. **Reproducible Routing Metrics:** Exactly 9 facilities are reachable from `GATE-01` (ranging from $177.8	ext{ m}$ to $828.0	ext{ m}$) and `GATE-02` (ranging from $156.3	ext{ m}$ to $368.3	ext{ m}$). Walking distance between `GATE-01` and `GATE-02` is verified at $527.12	ext{ m}$.
4. **Door-to-Door Navigation Status:** Remains strictly `BLOCKED_UNVERIFIED_DOORWAY` for all 22 facilities.

---

## 2. Spatial Role Classification Breakdown

| Spatial Role | Candidate Count | Associated Facilities | Defining Geometric Criteria | Permitted Routing Mode |
|---|---|---|---|---|
| `FACILITY_APPROACH_CANDIDATE` | **17** | `ADMIN`, `DEPSTAR`, `CSPIT-BLDG1`, `RPCP`, `GIRLS-HOSTEL`, `ARIP`, `CMPICA`, `MTIN` | Walkway endpoint terminating adjacent to building courtyard/portico ($0	ext{--}38	ext{ m}$) | Outdoor Approach Guidance Only |
| `OUTER_PROMENADE_WAYPOINT` | **1** | `IIIM` (`ENT-CAND-PED-CAD-RADIAL-IIIM-END`) | Promenade spine terminus located $> 100	ext{ m}$ ($118.75	ext{ m}$) from facility perimeter | Zonal / Promenade Waypoint Only |
| `NO_EVIDENCE` | **13** | 13 Facilities (Hospital, Workshop, Quarters, etc.) | No mapped footway terminus; path gap $> 25	ext{ m}$ or road adjacency without door | Navigation Blocked (Null Coordinates) |

---

## 3. Investigation of Unreachable Facilities (Why They Must Remain Blocked)

### `CHARUSAT-LOC-CSPIT-BLDG3` — Chandubhai S Patel Institute of Technology - Mechanical & Civil Engineering
- **Category:** Academic / Engineering
- **Nearest Evidence-Backed Edge:** `ROAD-OSM-654852062` (3.05 m away)
- **Investigation Finding:** Building perimeter is 3.05m from service road ROAD-OSM-654852062, but no dedicated footway or doorway is mapped in OSM or CAD. Anti-fabrication policy prohibits synthesizing entrances without evidence.
- **Zero-Survey Verdict:** **BLOCKED.** Synthesizing an entrance across the gap without surveyed ground data would violate anti-fabrication standards.

### `CHARUSAT-LOC-PDPIAS` — P D Patel Institute of Applied Sciences
- **Category:** Academic / Applied Sciences
- **Nearest Evidence-Backed Edge:** `PED-OSM-1506811520` (0.0 m away)
- **Investigation Finding:** Footway PED-OSM-1506811520 touches south boundary, but footway terminus is 25.3m away near Girls Hostel. No mapped footway branches to PDPIAS facade.
- **Zero-Survey Verdict:** **BLOCKED.** Synthesizing an entrance across the gap without surveyed ground data would violate anti-fabrication standards.

### `CHARUSAT-LOC-WORKSHOP` — Central Engineering Workshop
- **Category:** Academic Support / Workshop
- **Nearest Evidence-Backed Edge:** `ROAD-OSM-654852060-seg03` (5.15 m away)
- **Investigation Finding:** Central Engineering Workshop is 5.15m from ROAD-OSM-654852060-seg03. No dedicated footway or door mapped.
- **Zero-Survey Verdict:** **BLOCKED.** Synthesizing an entrance across the gap without surveyed ground data would violate anti-fabrication standards.

### `CHARUSAT-LOC-ANIMAL-HOUSE` — Animal House (Research Facility)
- **Category:** Research Facility
- **Nearest Evidence-Backed Edge:** `ROAD-OSM-654852060-seg01` (3.64 m away)
- **Investigation Finding:** Building perimeter is 3.64m from service road ROAD-OSM-654852060-seg01. Dedicated research facility; no public approach path mapped.
- **Zero-Survey Verdict:** **BLOCKED.** Synthesizing an entrance across the gap without surveyed ground data would violate anti-fabrication standards.

### `CHARUSAT-LOC-WATER-WORKS` — Chanchalben Jivabhai Patel Water Works & Overhead Tank
- **Category:** Utilities
- **Nearest Evidence-Backed Edge:** `ROAD-OSM-1506811527` (5.86 m away)
- **Investigation Finding:** Utility pump house and overhead tank 5.86m from service road ROAD-OSM-1506811527. Restricted infrastructure, no pedestrian approach path mapped.
- **Zero-Survey Verdict:** **BLOCKED.** Synthesizing an entrance across the gap without surveyed ground data would violate anti-fabrication standards.

### `CHARUSAT-LOC-GATE-ECC` — Main Entrance Gate Complex (E.C.C)
- **Category:** Security / Entry Gate
- **Nearest Evidence-Backed Edge:** `ROAD-OSM-654852052-seg09` (0.0 m away)
- **Investigation Finding:** Perimeter Gatehouse Complex sits directly on main entrance driveway ROAD-OSM-654852052-seg09 (0.00m). Serves as campus entry portal GATE-01 rather than an institutional destination.
- **Zero-Survey Verdict:** **BLOCKED.** Synthesizing an entrance across the gap without surveyed ground data would violate anti-fabrication standards.

### `CHARUSAT-LOC-OAT` — Open Air Theater (Technology Zone)
- **Category:** Assembly / Theater
- **Nearest Evidence-Backed Edge:** `PED-CAD-LAKE-PROMENADE-seg01` (0.0 m away)
- **Investigation Finding:** Open Air Theater borders CAD promenade corridor PED-CAD-LAKE-PROMENADE-seg01 (0.00m), but promenade terminates at RPCP with no mapped OAT entrance feature.
- **Zero-Survey Verdict:** **BLOCKED.** Synthesizing an entrance across the gap without surveyed ground data would violate anti-fabrication standards.

### `CHARUSAT-LOC-LAKE` — Campus Retention Lake / Stormwater Catchment
- **Category:** Water Body
- **Nearest Evidence-Backed Edge:** `PED-CAD-LAKE-PROMENADE-seg01` (16.07 m away)
- **Investigation Finding:** Stormwater catchment lake retention basin. Shoreline is 16.07m from CAD promenade corridor; no pedestrian access point mapped.
- **Zero-Survey Verdict:** **BLOCKED.** Synthesizing an entrance across the gap without surveyed ground data would violate anti-fabrication standards.

### `CHARUSAT-LOC-CANTEEN` — Canteen & Gymnasium / Hari Om Food Plaza
- **Category:** Amenities / Food Service
- **Nearest Evidence-Backed Edge:** `ROAD-OSM-654852060-seg03` (29.21 m away)
- **Investigation Finding:** Campus canteen is 29.21m across open courtyard from ROAD-OSM-654852060-seg03. No paved footway mapped in vector sources.
- **Zero-Survey Verdict:** **BLOCKED.** Synthesizing an entrance across the gap without surveyed ground data would violate anti-fabrication standards.

### `CHARUSAT-LOC-ANNAPURNA` — Tapas Annapurna & Dining Hall 1
- **Category:** Dining / Food Service
- **Nearest Evidence-Backed Edge:** `ROAD-OSM-1506811527` (38.92 m away)
- **Investigation Finding:** Dining hall is situated 38.92m across open plaza from ROAD-OSM-1506811527. No paved footway mapped in vector sources.
- **Zero-Survey Verdict:** **BLOCKED.** Synthesizing an entrance across the gap without surveyed ground data would violate anti-fabrication standards.

### `CHARUSAT-LOC-SPORTS-GROUND` — Main Sports Ground (Athletics & Cricket Oval)
- **Category:** Sports / Outdoor Facility
- **Nearest Evidence-Backed Edge:** `ROAD-OSM-654852052-seg09` (121.0 m away)
- **Investigation Finding:** Main athletic oval is 121.00m from Component 1 edge ROAD-OSM-654852052-seg09. South boundary touches State Highway SH139, but highway is external to campus fence.
- **Zero-Survey Verdict:** **BLOCKED.** Synthesizing an entrance across the gap without surveyed ground data would violate anti-fabrication standards.

### `CHARUSAT-LOC-HOSPITAL` — CHARUSAT Multi-Speciality Hospital (Ward & Diagnostic Block)
- **Category:** Healthcare / Hospital
- **Nearest Evidence-Backed Edge:** `ROAD-OSM-922536943` (356.54 m away)
- **Investigation Finding:** CHARUSAT Multi-Speciality Hospital is 356.54m from Component 2 (ROAD-OSM-922536943) and 372.15m from Component 1. External Ramol Road is 15.81m away, but lacks connecting pedestrian ways and has a 15.61m gap to campus core.
- **Zero-Survey Verdict:** **BLOCKED.** Synthesizing an entrance across the gap without surveyed ground data would violate anti-fabrication standards.

### `CHARUSAT-LOC-STAFF-QTR` — Staff Quarters 1
- **Category:** Residential
- **Nearest Evidence-Backed Edge:** `ROAD-OSM-922424800-seg01` (671.6 m away)
- **Investigation Finding:** Staff residential quarters located 671.60m from Component 1 edge. Eastern perimeter zone entirely lacking mapped pedestrian walkways in vector datasets.
- **Zero-Survey Verdict:** **BLOCKED.** Synthesizing an entrance across the gap without surveyed ground data would violate anti-fabrication standards.

---

## 4. Gate-to-Facility Reachability Matrix Table

See [`reachability-matrix.md`](reachability-matrix.md) and [`reachability-matrix.json`](reachability-matrix.json) for the full machine-readable datasets.

### Reachable Facilities Summary from Public Gate (`GATE-01`):
- **`CHARUSAT-LOC-ADMIN` (Central Administrative Building):** 217.2 m (REACHABLE_APPROACH)
- **`CHARUSAT-LOC-ARIP` (Ashok & Rita Patel Institute of Physiotherapy):** 718.7 m (REACHABLE_APPROACH)
- **`CHARUSAT-LOC-CMPICA` (Smt. Chandaben Mohanbhai Patel Institute of Computer Applications):** 775.2 m (REACHABLE_APPROACH)
- **`CHARUSAT-LOC-CSPIT-BLDG1` (Chandubhai S Patel Institute of Technology - EE / EC & Computer Engineering):** 296.6 m (REACHABLE_APPROACH)
- **`CHARUSAT-LOC-DEPSTAR` (Devang Patel Institute of Advance Technology and Research (DEPSTAR)):** 339.1 m (REACHABLE_APPROACH)
- **`CHARUSAT-LOC-GIRLS-HOSTEL` (CHARUSAT Girls Hostel Complex (KKGH-1, JCPGH-2, GH-3, GH-4)):** 442.7 m (REACHABLE_APPROACH)
- **`CHARUSAT-LOC-IIIM` (Indukaka Ipcowala Institute of Management):** 697.6 m (REACHABLE_OUTER_WAYPOINT)
- **`CHARUSAT-LOC-MTIN` (Manikaka Topawala Institute of Nursing):** 828.0 m (REACHABLE_APPROACH)
- **`CHARUSAT-LOC-RPCP` (Ramanbhai Patel College of Pharmacy):** 177.8 m (REACHABLE_APPROACH)
