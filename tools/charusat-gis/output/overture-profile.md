# CHARUSAT Campus GIS Data Acquisition & Profiling Report
**Generated:** 2026-10-19T11:48:45.711277+00:00  
**Overture Release:** 2026-09-23.1  
**Area of Interest (AOI):** West=72.815, South=22.596, East=72.826, North=22.607  
**Status:** Data Acquisition & Quality Profiling (Phase: Data Acquisition Only)

---

## 1. Executive Summary & Core Question Answers

> [!IMPORTANT]
> **Data Suitability Notice:** The acquired Overture Maps data is **NOT YET SUITABLE** for production pedestrian navigation without supplemental mapping. While building footprints exist from AI/satellite models, 98.1% of buildings lack names, 100% lack floor/height data, and the pedestrian routing graph has significant disconnected gaps.

### Direct Answers to Required Evaluation Criteria:

| # | Question | Answer & Evaluation |
|---|---|---|
| **1** | **How many buildings were obtained?** | **425** building polygon features. |
| **2** | **How many have names?** | **8** buildings (1.88% of total). 417 buildings are completely unnamed. |
| **3** | **How many have height/floor data?** | **0** buildings have height data; **0** buildings have floor/level data (0.0%). |
| **4** | **How many transportation segments were obtained?** | **86** segments. |
| **5** | **What transportation subtypes exist?** | **Road:** 79 segments; **Rail:** 7 segments. |
| **6** | **How many connectors exist?** | **101** point connectors (all sourced from OpenStreetMap). |
| **7** | **Does transportation data cover CHARUSAT campus?** | **Partial Coverage Only.** Peripheral perimeter roads, regional access roads, and major central arteries are captured, but the vast majority of internal walkways, department-to-department paths, and courtyard corridors are unmapped. |
| **8** | **Are there pedestrian-specific segments?** | **Yes, but severely limited:** Exactly **11** segments (9 footways, 2 paths). They form disconnected spurs and cannot provide contiguous graph connectivity between all buildings. |
| **9** | **What geographic gaps or obvious limitations exist?** | **1.** 98.1% unnamed buildings.<br>**2.** Total lack of 3D floor/elevation attributes.<br>**3.** Major disconnected pedestrian network.<br>**4.** Intersecting regional rail lines (Western DFC & High-Speed Rail).<br>**5.** Zero indoor/entrance POI integration. |

---

## 2. Buildings Profile

- **Total Features:** 425
- **Geometry Types:**
  - `Polygon`: 425
- **Named Buildings:** 8 (417 unnamed)
- **Identified Campus Buildings (OpenStreetMap sourced):**
  - **ARIP**
  - **CMPICA**
  - **CSPIT**
  - **DEPSTAR**
  - **GIRLS HOSTEL**
  - **NURSING**
  - **RPCP**
- **Height Availability:** 0 (0.0%)
- **Floor / Level Availability:** 0 (0.0%)
- **Source Breakdown:**
  - **Google Open Buildings**: 219 features
  - **Microsoft ML Buildings**: 193 features
  - **OpenStreetMap**: 13 features
- **Bounding Box [min_lon, min_lat, max_lon, max_lat]:** `[72.8149648, 22.5959159, 72.8262043, 22.6070536]`

---

## 3. Transportation Segments Profile

- **Total Features:** 86
- **Geometry Types:**
  - `LineString`: 86
- **Subtype Distribution:**
  - `rail`: 7
  - `road`: 79
- **Class Distribution:**
  - `service`: 25
  - `residential`: 22
  - `primary`: 9
  - `footway`: 9
  - `unknown`: 8
  - `unclassified`: 4
  - `tertiary`: 3
  - `path`: 2
  - `standard_gauge`: 2
  - `narrow_gauge`: 1
  - `track`: 1
- **Subclass Distribution:**
  - `none`: 86
- **Pedestrian Specific Segments:** 11 (12.79% of total segments)
  - `footway`: 9
  - `path`: 2
- **Named Segments:** 5 (Only regional rail corridors have names; all campus paths are unnamed)
- **Source Breakdown:**
  - **OpenStreetMap**: 303 features
  - **TomTom**: 4 features
- **Bounding Box [min_lon, min_lat, max_lon, max_lat]:** `[72.3676305, 19.0665982, 73.1812229, 24.2156571]`

---

## 4. Transportation Connectors Profile

- **Total Features:** 101
- **Geometry Types:**
  - `Point`: 101
- **Source Breakdown:**
  - **OpenStreetMap**: 101 features
- **Bounding Box [min_lon, min_lat, max_lon, max_lat]:** `[72.8161954, 22.5960686, 72.8256981, 22.60697]`

---

## 5. Architectural Recommendations for Next Phase

1. **Supplemental OpenStreetMap (OSM) Ingestion:** Ingest raw OSM XML/PBF for the AOI to harvest high-density tags (`highway=footway`, `barrier=*`, `entrance=*`, `amenity=*`) that Overture might filter or generalize.
2. **Pedestrian Topological Graph Generation:** Construct an explicit routable pedestrian graph using road segments classified as `service`, `footway`, and `path`, and snap building entrance centroids to the graph.
3. **Official CAD / Campus Master Plan Alignment:** Reconcile the 8 named buildings with the authoritative CHARUSAT building directory to label the remaining 417 unnamed building polygons.
