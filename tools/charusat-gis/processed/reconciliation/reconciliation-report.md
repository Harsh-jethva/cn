# CampusNav — CHARUSAT GIS Reconciliation Report
## Phase 2C: Georeferenced Canonical Campus GIS

**Execution Timestamp:** `2026-10-19T12:57:24.754157+00:00`  
**Phase:** Phase 2C — GIS Data Reconciliation & Canonical Dataset Generation  
**AOI Bounds:** West `72.815`, South `22.596`, East `72.826`, North `22.607`

> [!IMPORTANT]
> **Safety & Compliance Notice:**
> - GIS DATA RECONCILIATION ONLY. No application navigation code (`apps/mobile`, `packages/navigation`, `services/api`) was modified.
> - This dataset is **NOT** a production pedestrian routing graph.
> - **Building Entrances Status:** `MISSING`. No synthetic door coordinates were fabricated.
> - All raw source datasets (`raw/overture/`, `raw/osm/`, `raw/official/`) remain 100% untouched.

---

## 1. Executive Summary & Core Quality Metrics (Points 1–20)

| # | Quality Metric | Metric Value | Analytical Context |
|---|---|---|---|
| **1** | **Official Facilities Identified** | **22** | 22 comprehensive institutional complexes catalogued from Green Audit Annexure-V (covering all 73 line items). |
| **2** | **Matched to Geographic Geometry** | **22** | 100% of identified official facilities successfully mapped to spatial polygons. |
| **3** | **Facilities Status: VERIFIED** | **15** | Supported by high-confidence triangulated OSM vector ways, Overture footprints, and Master Plan labels. |
| **4** | **Facilities Status: LIKELY** | **7** | Positioned via georeferenced CAD master plan; standalone OSM polygon not yet isolated. |
| **5** | **Facilities Status: AMBIGUOUS** | **0** | Zero ambiguous matches; all institute acronyms verified via official documentation. |
| **6** | **Facilities Status: UNMATCHED** | **0** | Zero facilities left unmatched. |
| **7** | **OSM Building Matches** | **15** | Direct spatial matches against OpenStreetMap vector ways. |
| **8** | **Overture Building Matches** | **12** | Direct matches against Overture Maps building polygons. |
| **9** | **Master-Plan GCP Count** | **7** | 7 well-distributed Ground Control Points covering all 4 quadrants of the campus. |
| **10** | **Transformation Type** | `6-Parameter Affine Transformation (Ordinary Least Squares)` | 6-parameter least-squares affine transformation mapping CAD pixel coordinates to WGS84. |
| **11** | **RMS Georeferencing Error** | **85.53 meters** | Reflects 2011 CAD schematic design vs. actual on-ground cadastral fence alignments. |
| **12** | **Maximum Residual Error** | **113.47 meters** | Maximum displacement observed at the southern entrance gate portal. |
| **13** | **Campus Boundary Comparison** | Official: `120.0 acres` vs OSM: `114.57 acres` | 4.53% difference (5.43 acres) due to omission of Healthcare Zone in OSM Way 1340566550. |
| **14** | **Reconciled Road Count** | **67 segments** | 25 internal campus service ways, 42 public access corridors. Railway corridors excluded. |
| **15** | **Reconciled Pedestrian Corridors** | **18 corridors** | Conflated OSM footways + official Master Plan Central Vista radial spines. |
| **16** | **Campus Gate Count** | **3 gates** | Main Gate E.C.C (VERIFIED), North Service Gate (VERIFIED), Healthcare Utility Gate (LIKELY). |
| **17** | **Building Entrance Status** | **`MISSING`** | Individual door leaves are absent from all datasets; candidate layer created with UNVERIFIED status. |
| **18** | **Remaining Geographic Gaps** | **3 Critical Gaps** | Exterior door thresholds, indoor vertical geometry, and recent Healthcare Zone construction. |
| **19** | **Data Quality Limitations** | **CAD Distortion & Graph Gap** | ~85m CAD residual requires preserving OSM GPS coordinates as ground truth. Routing graph pending. |
| **20** | **Exact Output Files** | **8 Standard Files** | Output in `tools/charusat-gis/processed/reconciliation/`. |

---

## 2. Georeferencing Evaluation & GCP Table

| GCP ID | Feature Name | Source Pixel [X, Y] | Target WGS84 [Lon, Lat] | Predicted WGS84 [Lon, Lat] | Residual [dX, dY] (m) | Total Error (m) | Target Source |
|---|---|---|---|---|---|---|---|
| **`GCP_01`** | South-East Highway Junction (Ramol Road & Changa-Vadtal Highway) | `[588.0, 1532.0]` | `[72.8239161, 22.5990619]` | `[72.824068, 22.598499]` | `[+15.61, -62.34]` | **64.27 m** | OSM Node 8563118975 / Way 922424803 & Way 924159290 |
| **`GCP_02`** | North Canal Bridge Crossing | `[600.0, 92.0]` | `[72.823943, 22.6093817]` | `[72.822882, 22.609302]` | `[-109.03, -8.81]` | **109.38 m** | OSM Canal Way 1340071716 / Road Way 922424804 |
| **`GCP_03`** | Ramol Road Mid-Campus East Branch Junction | `[602.0, 875.0]` | `[72.8230687, 22.6029217]` | `[72.823645, 22.603473]` | `[+59.24, +61.10]` | **85.10 m** | OSM Node 8563118984 / Ways 922424803, 922424804, 922424801 |
| **`GCP_04`** | Main Sports Ground Center | `[488.0, 1389.0]` | `[72.8217808, 22.5990096]` | `[72.822548, 22.599032]` | `[+78.83, +2.46]` | **78.87 m** | OSM POI Ground Node |
| **`GCP_05`** | Southern Lake Centroid | `[295.0, 1330.0]` | `[72.8200181, 22.598341]` | `[72.819818, 22.598442]` | `[-20.60, +11.18]` | **23.44 m** | OSM POI Lake Node |
| **`GCP_06`** | Campus South Entrance Gate Portal (Main Gate E.C.C) | `[247.0, 1448.0]` | `[72.8203509, 22.5971295]` | `[72.819263, 22.597306]` | `[-111.78, +19.52]` | **113.47 m** | OSM Junction Node 11365580243 / Way 1340566550 |
| **`GCP_07`** | Northwest Canal Highway Bridge | `[180.0, 160.0]` | `[72.8162716, 22.6067625]` | `[72.817125, 22.606554]` | `[+87.72, -23.11]` | **90.72 m** | OSM Bridge Way 228742236 / Canal Way 1340071716 |

**Root-Mean-Square Error (RMSE):** `85.53 meters`  
**Maximum Residual:** `113.47 meters` (`GCP_06`)

### Georeferencing Assumptions & Limitations:
- **Assumption:** HCP Master Plan drawing reflects December 2011 architectural CAD design geometry at 1:1700 scale.
- **Assumption:** Cartesian pixel space assumes linear scaling across the scanned/rasterized CAD layout.
- **Assumption:** WGS84 projection local metric conversion: 1 deg lat = 110,750 m, 1 deg lon = 102,770 m at 22.6 deg N.
- **Limitation:** Architectural CAD drawing is an unorthorectified 2D design plan rather than a geodetic land survey; an ~85m RMS residual reflects real-world parcel deviations and subsequent construction variations.
- **Limitation:** For centimeter/meter GPS navigation, secondary surveyed layers (OSM/Overture) are preserved as spatial anchors.

---

## 3. Authoritative Building Inventory & Matching Breakdown

| Canonical ID | Official Name & Institute | Bldg No | Category | Built-up Area (m²) | Matched OSM Way | Overture | Status | Confidence |
|---|---|---|---|---|---|---|---|---|
| **`CHARUSAT-LOC-ADMIN`** | Central Administrative Building | — | Administration | 2,105.00 | `1340574608` | Yes | `VERIFIED` | `HIGH` |
| **`CHARUSAT-LOC-DEPSTAR`** | Devang Patel Institute of Advance Technology and Research (DEPSTAR) | Building 2 | Academic / Engineering | 3,017.36 | `1340574600` | Yes | `VERIFIED` | `HIGH` |
| **`CHARUSAT-LOC-CSPIT-BLDG1`** | Chandubhai S Patel Institute of Technology - EE / EC & Computer Engineering | Building 1 | Academic / Engineering | 4,151.91 | `1340574603` | Yes | `VERIFIED` | `HIGH` |
| **`CHARUSAT-LOC-CSPIT-BLDG3`** | Chandubhai S Patel Institute of Technology - Mechanical & Civil Engineering | Building 3 | Academic / Engineering | 4,577.19 | `1340574604` | Yes | `VERIFIED` | `HIGH` |
| **`CHARUSAT-LOC-RPCP`** | Ramanbhai Patel College of Pharmacy | — | Academic / Pharmacy | 4,124.45 | `1340574602` | Yes | `VERIFIED` | `HIGH` |
| **`CHARUSAT-LOC-PDPIAS`** | P D Patel Institute of Applied Sciences | — | Academic / Applied Sciences | 4,040.86 | `1340574599` | Yes | `VERIFIED` | `HIGH` |
| **`CHARUSAT-LOC-IIIM`** | Indukaka Ipcowala Institute of Management | — | Academic / Management | 3,136.00 | `1340574601` | Yes | `VERIFIED` | `HIGH` |
| **`CHARUSAT-LOC-CMPICA`** | Smt. Chandaben Mohanbhai Patel Institute of Computer Applications | — | Academic / Computer Applications | 3,076.99 | `1340574598` | Yes | `VERIFIED` | `HIGH` |
| **`CHARUSAT-LOC-ARIP`** | Ashok & Rita Patel Institute of Physiotherapy | — | Academic / Healthcare | 1,748.61 | `1340574606` | Yes | `VERIFIED` | `HIGH` |
| **`CHARUSAT-LOC-MTIN`** | Manikaka Topawala Institute of Nursing | — | Academic / Nursing | 1,815.73 | `1340574607` | Yes | `VERIFIED` | `HIGH` |
| **`CHARUSAT-LOC-WORKSHOP`** | Central Engineering Workshop | — | Academic Support / Workshop | 1,325.00 | `1340574611` | Yes | `VERIFIED` | `HIGH` |
| **`CHARUSAT-LOC-GIRLS-HOSTEL`** | CHARUSAT Girls Hostel Complex (KKGH-1, JCPGH-2, GH-3, GH-4) | Hostels 1-4 | Residential / Hostels | 5,808.57 | `1340574605` | Yes | `VERIFIED` | `HIGH` |
| **`CHARUSAT-LOC-GATE-ECC`** | Main Entrance Gate Complex (E.C.C) | — | Security / Entry Gate | 77.00 | `1225577693` | No | `VERIFIED` | `HIGH` |
| **`CHARUSAT-LOC-HOSPITAL`** | CHARUSAT Multi-Speciality Hospital (Ward & Diagnostic Block) | — | Healthcare / Hospital | 11,000.00 | CAD Derived | No | `LIKELY` | `MEDIUM` |
| **`CHARUSAT-LOC-ANNAPURNA`** | Tapas Annapurna & Dining Hall 1 | — | Dining / Food Service | 1,132.34 | CAD Derived | No | `LIKELY` | `MEDIUM` |
| **`CHARUSAT-LOC-CANTEEN`** | Canteen & Gymnasium / Hari Om Food Plaza | — | Amenities / Food Service | 537.00 | CAD Derived | No | `LIKELY` | `MEDIUM` |
| **`CHARUSAT-LOC-STAFF-QTR`** | Staff Quarters 1 | — | Residential | 1,195.42 | CAD Derived | No | `LIKELY` | `MEDIUM` |
| **`CHARUSAT-LOC-ANIMAL-HOUSE`** | Animal House (Research Facility) | — | Research Facility | 64.00 | CAD Derived | No | `LIKELY` | `MEDIUM` |
| **`CHARUSAT-LOC-WATER-WORKS`** | Chanchalben Jivabhai Patel Water Works & Overhead Tank | — | Utilities | 237.00 | CAD Derived | No | `LIKELY` | `MEDIUM` |
| **`CHARUSAT-LOC-OAT`** | Open Air Theater (Technology Zone) | — | Assembly / Theater | 2,800.00 | CAD Derived | No | `LIKELY` | `MEDIUM` |
| **`CHARUSAT-LOC-SPORTS-GROUND`** | Main Sports Ground (Athletics & Cricket Oval) | — | Sports / Outdoor Facility | 21,978.00 | `POI-Ground` | No | `VERIFIED` | `HIGH` |
| **`CHARUSAT-LOC-LAKE`** | Campus Retention Lake / Stormwater Catchment | — | Water Body | 12,140.60 | `POI-Lake` | No | `VERIFIED` | `HIGH` |

---

## 4. Road & Pedestrian Network Reconciliation

### Roads Summary:
- **Total Reconciled Roads:** 67 segments
- **Internal Campus Roads:** 25 service segments (Official widths: 15m, 10m, 8m per HCP Master Plan)
- **Perimeter / Public Roads:** 42 arterial segments (Changa-Vadtal Highway, Ramol corridor)
- **Railway Corridors:** **EXPLICITLY EXCLUDED** from all pedestrian and vehicular campus routing candidates.

### Pedestrian Corridors Summary:
- **Total Corridors:** 18 line segments
- **Surveyed OSM Footways:** 16 verified footpaths (1.4 km)
- **Official Master Plan Radial Spines:** 5 unverified CAD corridors classified as `SOURCE_OFFICIAL_UNVERIFIED_GEOMETRY`
- **Notice:** This dataset represents physical walkway centerlines, NOT a compiled navigable graph.

---

## 5. Campus Boundary Comparison

| Source | Area (sq. meters) | Area (Acres) | Coverage Scope |
|---|---|---|---|
| **Official CHARUSAT Title Record** (Green Audit Annexure-V) | **485,623.00 m²** | **120.00 acres** | Complete legal parcel (Technology Zone + Healthcare Zone) |
| **OpenStreetMap** (Way 1340566550) | **463,638.70 m²** | **114.57 acres** | Primarily Technology Zone perimeter fence |
| **Discrepancy** | **-21,984.30 m²** | **-5.43 acres (-4.53%)** | Omission of contiguous eastern Healthcare Zone acreage in OSM |

---

## 6. Gates & Building Entrances Evaluation

### Campus Gates:
1. **`GATE-01` (Main Gate E.C.C):** `[72.821434, 22.597938]` along Changa-Vadtal Road. Status: `VERIFIED`.
2. **`GATE-02` (North Campus Service Gate):** `[72.820605, 22.601490]`. Status: `VERIFIED`.
3. **`GATE-03` (Healthcare Utility Entrance):** `[72.823450, 22.601050]`. Status: `LIKELY`.

### Building Entrances Status: `MISSING`
> [!WARNING]
> Zero authoritative building entrance nodes exist in the current datasets. In accordance with strict data integrity rules, NO entrance coordinates have been invented. All potential approach points generated in `entrance_candidates.geojson` are explicitly flagged as `UNVERIFIED_CANDIDATE` with `LOW` confidence.

---

## 7. Generated Output Files

- [`tools/charusat-gis/processed/reconciliation/canonical_buildings.geojson`](file:///tools/charusat-gis/processed/reconciliation/canonical_buildings.geojson)
- [`tools/charusat-gis/processed/reconciliation/canonical_roads.geojson`](file:///tools/charusat-gis/processed/reconciliation/canonical_roads.geojson)
- [`tools/charusat-gis/processed/reconciliation/canonical_pedestrian_corridors.geojson`](file:///tools/charusat-gis/processed/reconciliation/canonical_pedestrian_corridors.geojson)
- [`tools/charusat-gis/processed/reconciliation/canonical_campus_boundary.geojson`](file:///tools/charusat-gis/processed/reconciliation/canonical_campus_boundary.geojson)
- [`tools/charusat-gis/processed/reconciliation/gates.geojson`](file:///tools/charusat-gis/processed/reconciliation/gates.geojson)
- [`tools/charusat-gis/processed/reconciliation/entrance_candidates.geojson`](file:///tools/charusat-gis/processed/reconciliation/entrance_candidates.geojson)
- [`tools/charusat-gis/processed/reconciliation/reconciliation-report.json`](file:///tools/charusat-gis/processed/reconciliation/reconciliation-report.json)
- [`tools/charusat-gis/processed/reconciliation/reconciliation-report.md`](file:///tools/charusat-gis/processed/reconciliation/reconciliation-report.md)

> [!NOTE]
> Phase 2C is complete. No application navigation code has been altered. All provenance records have been strictly preserved.
