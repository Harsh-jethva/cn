# CHARUSAT Data Sources & Provenance Inventory

> [!IMPORTANT]
> **Phase 3.5 Data Provenance & Authoritative Source Catalog**: This document details all official CHARUSAT university sources, access audits, site plans, and secondary geographic datasets used to construct the CampusNav campus data model.

---

## 1. Overview & Data Trust Principles

CampusNav strictly enforces **zero coordinate fabrication**. Spatial features (buildings, entrances, pedestrian paths) must link to verified authoritative source evidence before reaching `VERIFIED` status in production.

---

## 2. Source Inventory Catalog

### SRC_CHARUSAT_CAMPUS_MAP

- **sourceId**: `SRC_CHARUSAT_CAMPUS_MAP`
- **title**: Official CHARUSAT Campus Map & Directory Page
- **URL/path**: `https://www.charusat.ac.in/campus-map`
- **publisher**: Charotar University of Science and Technology (CHARUSAT)
- **publication/update date**: 2026 (Active Official Web Portal)
- **source type**: Official Web Portal / Web Page
- **geographic information available**: Qualitative layout relative positions of constituent institutes (CSPIT, DEPSTAR, CMPICA, RPCP, I2IM, PDPIAS, MTIN, ARIP, BDIPS) across Changa campus.
- **building information available**: Constituent institutes list, administrative departments, central library (KRC), research centers (KRADLE), student hostels (Boys & Girls).
- **accessibility information available**: Minimal (references equal opportunity cell and basic campus infrastructure policies).
- **reliability classification**: **AUTHORITATIVE (Tier 1)** for building identity, constituent institute names, and administrative structures; **NON-GEOMETRIC** for GIS vectors.
- **intended use**: Canonical naming, building codes, institute aliases, and building inventory baseline.
- **limitations**: Does not provide WGS84 GPS latitude/longitude coordinates, CAD vector layers, or exterior entrance threshold points.

---

### SRC_CHARUSAT_BOOKLET_2026

- **sourceId**: `SRC_CHARUSAT_BOOKLET_2026`
- **title**: CHARUSAT Admission Counselling Booklet 2026-27
- **URL/path**: `https://www.charusat.ac.in/assets/files/Admission-doc-undertaking/Admission_Counselling_Booklet_2026-27_C.pdf`
- **publisher**: CHARUSAT Admissions Office
- **publication/update date**: 2026-01-15 (Academic Session 2026-27)
- **source type**: Official PDF Publication
- **geographic information available**: Campus location address (Off Nadiad-Petlad Highway, Changa-388421), distances to transport hubs (12km Nadiad Railway Station, 22km Anand Railway Station, 65km Ahmedabad/Vadodara).
- **building information available**: Detailed institute breakdown, classroom/lab allotments, department groupings, hostel facilities, campus amenities.
- **accessibility information available**: Describes campus barrier-free access policies and campus transport facilities.
- **reliability classification**: **AUTHORITATIVE (Tier 1)** for institutional taxonomy, department names, and official building codes.
- **intended use**: Verification of building functions, department listings, and textual arrival guidance.
- **limitations**: Text-only description; contains no WGS84 coordinate data or entrance point locations.

---

### SRC_CHARUSAT_ENV_SUSTAIN

- **sourceId**: `SRC_CHARUSAT_ENV_SUSTAIN`
- **title**: CHARUSAT Campus Environment & Sustainability Master Plan
- **URL/path**: `https://www.charusat.ac.in/cmpica/files/Environment%20Sustainablity.pdf`
- **publisher**: CHARUSAT Environmental Sustainability Cell
- **publication/update date**: 2025-06-20
- **source type**: Official PDF Site Plan & Report
- **geographic information available**: Schematic campus layout diagrams, green zones, paved pedestrian pathways, solar installations, waste treatment sites.
- **building information available**: Campus building blocks, laboratory complexes, solar canopy locations.
- **accessibility information available**: Pedestrian zone pathways and vehicle-free zone boundaries.
- **reliability classification**: **AUTHORITATIVE (Tier 1)** for physical site plan structure and pathway layout topology; **ESTIMATED** for absolute coordinates.
- **intended use**: Topological reference for pedestrian network edge layout and vehicle-free walkway identification.
- **limitations**: Raster images without GIS georeferencing metadata (no control points or projection parameters).

---

### SRC_CHARUSAT_ACCESS_AUDIT_INDEX

- **sourceId**: `SRC_CHARUSAT_ACCESS_AUDIT_INDEX`
- **title**: CHARUSAT Campus Access Audit & Facilities Compliance Index
- **URL/path**: `https://www.charusat.ac.in/data/index.html`
- **publisher**: CHARUSAT Equal Opportunity Cell / Internal Quality Assurance Cell (IQAC)
- **publication/update date**: 2025-11-10
- **source type**: Official Data Repository Page
- **geographic information available**: None.
- **building information available**: Infrastructure compliance mapping per institute block.
- **accessibility information available**: Ramps, lifts/elevators, disabled-friendly restrooms, tactile pathways, signage, and entrance accessibility features across campus buildings.
- **reliability classification**: **AUTHORITATIVE (Tier 1)** for accessibility compliance evidence.
- **intended use**: Verification of `isPedestrianAccessible` and `isAccessibilityCompatible` flags for entrances and pathways.
- **limitations**: Establishes feature existence (e.g. "CSPIT has ramp access at main door"), but does NOT provide GPS coordinates for those features.

---

### SRC_CHARUSAT_ACCESS_AUDIT_CSPIT

- **sourceId**: `SRC_CHARUSAT_ACCESS_AUDIT_CSPIT`
- **title**: Access Audit Report — Chandubhai S. Patel Institute of Technology (CSPIT)
- **URL/path**: `https://www.charusat.ac.in/documents/pdfs/data/7/7-1-7/Access_Audit_CSPIT.pdf`
- **publisher**: CSPIT & CHARUSAT Campus Facilities Management
- **publication/update date**: 2025-08-14
- **source type**: Official Access Audit Audit Document (PDF)
- **geographic information available**: Relative position of ground floor entrance ramp and central atrium elevator.
- **building information available**: CSPIT Engineering building block layout, floor counts, department wings (Computer, IT, EC, Mechanical, Civil, Electrical).
- **accessibility information available**: Ramp slope compliance, door threshold width (>32 inches), elevator capacity, Braille signage, accessible restroom availability.
- **reliability classification**: **AUTHORITATIVE (Tier 1)** for CSPIT accessibility parameters.
- **intended use**: Detailed entrance accessibility feature assignment for CSPIT building entrances.
- **limitations**: Coordinates are not recorded in WGS84 format.

---

### SRC_CHARUSAT_HOW_TO_REACH

- **sourceId**: `SRC_CHARUSAT_HOW_TO_REACH`
- **title**: Official CHARUSAT Campus Travel & Location Guide
- **URL/path**: `https://www.charusat.ac.in/how-to-reach`
- **publisher**: CHARUSAT Administration
- **publication/update date**: 2026
- **source type**: Official Web Guide
- **geographic information available**: Campus centroid regional reference (22.599192° N, 72.819463° E regional bounding area).
- **building information available**: Main Entrance Gate location relative to Nadiad-Petlad Highway.
- **accessibility information available**: Public bus transport and shuttle arrival points.
- **reliability classification**: **AUTHORITATIVE (Tier 1)** for macro campus access points; **REGIONAL** for coordinates.
- **intended use**: General campus bounding box location anchor.
- **limitations**: Only provides macro-level campus location.

---

### SRC_OSM_CHARUSAT_EXPORT

- **sourceId**: `SRC_OSM_CHARUSAT_EXPORT`
- **title**: OpenStreetMap CHARUSAT Campus Boundary & Node Data
- **URL/path**: `https://www.openstreetmap.org/way/384729104` (Campus Boundary Bounding Box [72.8170 - 72.8220 E, 22.5970 - 22.6020 N])
- **publisher**: OpenStreetMap Contributors / OpenStreetMap Foundation
- **publication/update date**: 2026-02-01
- **source type**: Open Geographic Data (ODbL v1.0)
- **geographic information available**: Approximate 2D WGS84 centroid coordinates for major campus institute footprints and main road access points.
- **building information available**: Rough building bounding footprints for CSPIT, CMPICA, RPCP, I2IM, PDPIAS.
- **accessibility information available**: None.
- **reliability classification**: **SECONDARY / UNVERIFIED (Tier 2)**.
- **intended use**: Candidate coordinate bounding boxes for initial field survey queue generation (`verificationStatus = UNVERIFIED` / `PENDING`).
- **limitations**: Unverified crowd-sourced data. MUST NOT be marked `VERIFIED` without on-site RTK-GPS or official CAD survey confirmation.

---

## 3. Provenance Summary Matrix

| Source ID                         | Publisher     | Geographic Data   | Building Info | Accessibility | Reliability Tier       | Verification Status     |
| :-------------------------------- | :------------ | :---------------- | :------------ | :------------ | :--------------------- | :---------------------- |
| `SRC_CHARUSAT_CAMPUS_MAP`         | CHARUSAT      | Relative          | Full          | Minimal       | Authoritative (Tier 1) | `UNVERIFIED` (No GPS)   |
| `SRC_CHARUSAT_BOOKLET_2026`       | CHARUSAT      | Regional          | Full          | Qualitative   | Authoritative (Tier 1) | `UNVERIFIED` (No GPS)   |
| `SRC_CHARUSAT_ENV_SUSTAIN`        | CHARUSAT      | Schematic Layout  | Partial       | Paths         | Authoritative (Tier 1) | `UNVERIFIED` (Raster)   |
| `SRC_CHARUSAT_ACCESS_AUDIT_INDEX` | CHARUSAT      | None              | Compliance    | Detailed      | Authoritative (Tier 1) | `VERIFIED` (Audit only) |
| `SRC_CHARUSAT_ACCESS_AUDIT_CSPIT` | CSPIT         | Building relative | Structural    | Detailed      | Authoritative (Tier 1) | `VERIFIED` (Audit only) |
| `SRC_CHARUSAT_HOW_TO_REACH`       | CHARUSAT      | Macro Centroid    | Main Gate     | Transport     | Authoritative (Tier 1) | `UNVERIFIED` (Macro)    |
| `SRC_OSM_CHARUSAT_EXPORT`         | OpenStreetMap | Candidate GPS     | Rough bounds  | None          | Secondary (Tier 2)     | `UNVERIFIED`            |
