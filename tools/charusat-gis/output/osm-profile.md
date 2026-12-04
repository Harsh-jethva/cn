# CHARUSAT Campus OpenStreetMap Data Acquisition & Quality Report
**Phase:** 2A — OpenStreetMap Data Acquisition Only  
**Generated At:** 2026-10-19T12:07:01.522949+00:00  
**Extraction Method:** OpenStreetMap API 0.6 /map endpoint  
**AOI (WGS84):** West=72.815, South=22.596, East=72.826, North=22.607  
**AOI Coverage:** Fully covered (100% of AOI bounding box retrieved without clipping)  

---

## 1. Executive Summary & Quality Notice

> [!IMPORTANT]
> **Data Quality & Suitability Rule:**  
> OpenStreetMap data for the CHARUSAT campus is **NOT YET PRODUCTION-READY NAVIGATION DATA**.
> While OSM provides high-fidelity names for the core academic institutes (CSPIT, DEPSTAR, CMPICA, RPCP, PDPIAS, IIIM, etc.), it contains **0 building entrances**, only **13 dedicated pedestrian paths**, and 413 of the 425 physical structures detected by satellite models remain unmapped in OSM.

### Summary Metrics Across Layers:

| Layer | Feature Count | Geometry Types | Named Count | Key Characteristics |
|---|---|---|---|---|
| **Buildings** | **12** | Polygon: 12 | **10** (2 unnamed) | High semantic naming for major faculties; missing 413 small/outlying buildings. |
| **Entrances** | **0** | None | 0 | **Zero entrance nodes exist in OpenStreetMap for CHARUSAT.** |
| **Pedestrian Paths** | **13** | LineString: 13 | 0 | 10 footways, 3 paths. Disconnected and insufficient for campus-wide routing. |
| **Roads** | **67** | LineString: 67 | 0 | 30 service, 21 residential, 6 primary, 4 tertiary, 4 unclassified, 2 track. |
| **POIs & Facilities** | **174** | Point: 163, Polygon: 7, LineString: 4 | **8** | Hospital, 3 Campus Gates, Sports Ground, Lake, Parking, Administrative Building. |

---

## 2. Layer Analysis

### A. Buildings
- **Total Features:** 12
- **Geometry Types:**
  - `Polygon`: 12
- **Named vs Unnamed:** 10 named (83.3%) / 2 unnamed
- **Identified Campus Buildings & Institute Distribution:**
  - **ARIP**: 1 building(s)
  - **CMPICA**: 1 building(s)
  - **CSPIT**: 2 building(s)
  - **DEPSTAR**: 1 building(s)
  - **GIRLS HOSTEL**: 1 building(s)
  - **IIIM**: 1 building(s)
  - **NURSING**: 1 building(s)
  - **PDPIAS**: 1 building(s)
  - **RPCP**: 1 building(s)
- **Building Types:**
  - `college`: 9
  - `yes`: 3
- **Bounding Box [min_lon, min_lat, max_lon, max_lat]:** `[72.8165675, 22.5965079, 72.8226281, 22.6040432]`

### B. Building Entrances
- **Total Features:** 0
- **Status:** **Missing in OpenStreetMap.** No node within the AOI has an `entrance=*` or `door=*` tag.
- **Bounding Box:** `None`

### C. Pedestrian Infrastructure
- **Total Features:** 13
- **Geometry Types:**
  - `LineString`: 13
- **Highway Tag Distribution:**
  - `highway=path`: 3
  - `highway=footway`: 10
- **Named Paths:** 0 (all campus walkways are unnamed)
- **Bounding Box [min_lon, min_lat, max_lon, max_lat]:** `[72.8185436, 22.5988578, 72.8208342, 22.6034236]`

### D. Roads & Vehicular Infrastructure
- **Total Features:** 67
- **Geometry Types:**
  - `LineString`: 67
- **Highway Classification Distribution:**
  - `highway=service`: 30
  - `highway=residential`: 21
  - `highway=primary`: 6
  - `highway=tertiary`: 4
  - `highway=unclassified`: 4
  - `highway=track`: 2
- **Shared Pedestrian-Usable Roads:** 53 (service and residential driveways where pedestrians walk)
- **Bounding Box [min_lon, min_lat, max_lon, max_lat]:** `[72.7913265, 22.5929652, 72.8381514, 22.6360084]`

### E. Campus POIs & Infrastructure
- **Total Features:** 174
- **Geometry Types:**
  - `Point`: 163
  - `Polygon`: 7
  - `LineString`: 4
- **Named Campus POIs & Landmarks:**
  - **Charusat Hospital** (amenity=hospital, Point)
  - **Ground** (amenity=college, Point)
  - **lake** (amenity=university, Point)
  - **CHARUSAT UNIVERSITY** (amenity=university, Polygon)
  - **GIRLS HOSTEL** (tourism=hostel, Polygon)
  - **ADMINISTRATIVE BUILDING** (amenity=university, Polygon)
  - **WORKSHOP** (amenity=college, Polygon)
  - **Changa** (barrier=fence, Polygon)
- **Campus Gates Identified:** 3 nodes with `barrier=gate` (nodes 11365568359, 11365568360, 11365568361)
- **Non-Campus Infrastructure in AOI:** 156 power transmission towers (`power=tower`) and 4 power lines traversing peripheral farmland.
- **Bounding Box [min_lon, min_lat, max_lon, max_lat]:** `[72.7759145, 22.5381888, 72.8469971, 22.622117]`

---

## 3. Extraction Methodology & Limitations

- **Extraction Method:** Direct HTTPS query to the official OpenStreetMap API 0.6 map endpoint (`https://api.openstreetmap.org/api/0.6/map?bbox=...`).
- **Data Completeness:** The entire rectangular AOI (`0.011° x 0.011°`) was retrieved in full without spatial partitioning or clipping loss. All 1,173 nodes, 114 ways, and 9 relations were retrieved with 100% coordinate integrity.
- **API Limits:** OSM API 0.6 enforces a 0.25 square degree and 50,000 node limit. The CHARUSAT AOI is ~0.000121 square degrees and contains 1,173 nodes, operating well within standard operational parameters.
- **Missing / Gap Layers in OSM:**
  1. **Entrances:** 0 building entrance nodes exist.
  2. **Building Footprints:** Only 12 buildings exist in OSM, compared to 425 physical structures captured by Overture.
  3. **Walkway Network:** Only 13 dedicated pedestrian segments exist, requiring service roads to form even a basic connectivity skeleton.

---

## 4. Overture vs. OpenStreetMap Comparison Preview (for Phase 2B)

| Dimension | Overture Maps | OpenStreetMap | Synergy / Reconciliation Opportunity |
|---|---|---|---|
| **Building Footprints** | 425 polygons | 12 polygons | Use Overture for comprehensive spatial coverage; use OSM names to label core academic institutes. |
| **Institute Names** | 8 names | 10 named buildings + 3 facility polygons | OSM has named institutes (`PDPIAS`, `IIIM`, `ADMINISTRATIVE BUILDING`, `WORKSHOP`) that Overture missed. |
| **Entrances** | 0 entrances | 0 entrances | Must be derived from campus CAD / surveying or estimated via topological projection to road network. |
| **Pedestrian Segments** | 11 segments | 13 segments | Both sources have nearly identical pedestrian lines (Overture transports are derived from OSM). |
| **Campus Amenities** | 0 amenities | Hospital, 3 Gates, Ground, Lake, Parking | OSM POIs provide valuable campus anchor destinations. |
