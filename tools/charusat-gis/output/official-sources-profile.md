# CHARUSAT Campus GIS Prototype — Phase 2B: Official Sources Profile

**Generated:** 2026-10-19T12:20:22.840520+00:00
**Phase:** 2B — Official CHARUSAT Source Acquisition & Source Analysis
**AOI:** West `72.815`, South `22.596`, East `72.826`, North `22.607`

> [!NOTE]
> This report profiles authoritative, officially published CHARUSAT University geographic and architectural reference documents acquired in Phase 2B. All files were downloaded directly from the official `charusat.ac.in` domain and are stored locally in `tools/charusat-gis/raw/official/`.

---

## 1. Catalog of Acquired Official Sources

| # | Source Title | File Path | File Size | Source Authority | Format / Resolution | Provenance / URL |
|---|---|---|---|---|---|---|
| 1 | **Official CHARUSAT University Campus & Healthcare Campus Map** | `raw/official/campus-map/charusat_official_campus_map.jpg` | 160.3 KB | `AUTHORITATIVE` | JPEG (1000x642) | [Charotar University of Science and Technology (CHARUSAT)](https://www.charusat.ac.in/_next/static/media/charusat-map.581645ae.jpg) |
| 2 | **CHARUSAT Green Audit Report (NAAC Institutional Criterion VII 7.1.6)** | `raw/official/master-plan/Green_Audit_Report.pdf` | 9.96 MB | `AUTHORITATIVE` | PDF (70 pages) | [CHARUSAT Green Audit Committee / Internal Quality Assurance Cell (IQAC)](https://charusat.ac.in/documents/pdfs/data/7/7-1-6/Green_Audit_Report.pdf) |
| 3 | **Master Plan: Technology & Healthcare Zones, CHARUSAT Campus, Changa** | `raw/official/site-plan/charusat_site_plan_page31_Image181.jpg` | 310.3 KB | `AUTHORITATIVE` | JPEG (1264x1794) | [HCP Design and Project Management Pvt Ltd ('Paritosh', Usmanpura, Ahmedabad)](Extracted from Green_Audit_Report.pdf (Page 31, Fig 11 / Annexure II)) |
| 4 | **Site Plan of CHARUSAT Mentioning Soak Pits, Sampling Points & Road Network** | `raw/official/other/charusat_utilities_soakpits_plan_page22.jpg` | 184.2 KB | `AUTHORITATIVE` | JPEG (1237x1533) | [CHARUSAT Campus Civil & Infrastructure Maintenance Department](Extracted from Green_Audit_Report.pdf (Page 22, Fig 5)) |

---

## 2. Source Details & Geographic Content Breakdown

### Official CHARUSAT University Campus & Healthcare Campus Map
- **Identifier:** `official_campus_map_2024`
- **Local File:** `raw/official/campus-map/charusat_official_campus_map.jpg` (164,153 bytes)
- **SHA-256:** `eebcfd2bd1517dbbb5271ac484969ce060b90fb2cfb9f9c0edbea0119a603d9a`
- **Publisher:** Charotar University of Science and Technology (CHARUSAT)
- **Source URL:** https://www.charusat.ac.in/_next/static/media/charusat-map.581645ae.jpg

**Geographic Checklist:**
- Campus Map: `Yes`
- Master / Site Plan: `No`
- Named Buildings: `Yes`
- Entrances / Gates: `Yes`
- Pedestrian Paths: `Yes`
- Roads: `Yes`
- Campus Boundaries: `Yes`
- Engineering Scale / North Arrow: `No`

**Key Features:**
- Division into Technology Zone (West) and Healthcare Campus (East)
- Central Administrative Building
- Indukaka Ipcowala Institute of Management (IIIM)
- Chandubhai S Patel Institute of Technology (CSPIT)
- Ramanbhai Patel College of Pharmacy (RPCP)
- P D Patel Institute of Applied Sciences (PDPIAS)
- Smt Chandaben Mohanbhai Patel Institute of Computer Applications (CMPICA)
- Hostel Complex: JCP Girls Hostel, Kalsons Kashiba Girls Hostel, Girls Hostel 3
- Charotar Institute of Nursing (MTIN)
- Ashok & Rita Patel Institute of Physiotherapy (ARIP)
- Charusat Hospital (Proposed 450-bed / 150-bed Phase 1)
- Main Entry Gate along Changa-Vadtal Road
- Connecting Ramol Road corridor
- Sports Complex oval & Lakefront Development Zone
- Hari Om Food Plaza & Workshop

**Known Limitations:**
- Stylized/schematic projection without WGS84 coordinates
- Lacks graphic scale bar or numerical scale
- No individual door entrance nodes

### CHARUSAT Green Audit Report (NAAC Institutional Criterion VII 7.1.6)
- **Identifier:** `official_green_audit_report_2021`
- **Local File:** `raw/official/master-plan/Green_Audit_Report.pdf` (10,448,759 bytes)
- **SHA-256:** `3839918bf098094491b4ce506ed59f234f243ceb347a3683bd66ff86d35d0bc1`
- **Publisher:** CHARUSAT Green Audit Committee / Internal Quality Assurance Cell (IQAC)
- **Source URL:** https://charusat.ac.in/documents/pdfs/data/7/7-1-6/Green_Audit_Report.pdf
- **Page Count:** 70 pages

**Geographic Checklist:**
- Campus Map: `Yes`
- Master / Site Plan: `Yes`
- Named Buildings: `Yes`
- Entrances / Gates: `Yes`
- Pedestrian Paths: `Yes`
- Roads: `Yes`
- Campus Boundaries: `Yes`
- Engineering Scale / North Arrow: `Yes`

**Land & Infrastructure Metrics (from Annexure-V):**
- **Total Campus Land Acres:** 120
- **Total Campus Land Sq Meters:** 485,623
- **Total Builtup Sq Meters:** 140,936.53
- **Campus Roads Sq Meters:** 17,235
- **Campus Lake Surface Sq Meters:** 12,140.6
- **Campus Lake Depth Meters:** 2.5
- **Main Sports Ground Sq Meters:** 21,978
- **Main Entrance Gate Area Sq Meters:** 77

**Known Limitations:**
- Compiled in multi-page PDF document
- Tabular built-up schedule lacks coordinates for individual polygon vertices

### Master Plan: Technology & Healthcare Zones, CHARUSAT Campus, Changa
- **Identifier:** `hcp_master_plan_cad_2011`
- **Local File:** `raw/official/site-plan/charusat_site_plan_page31_Image181.jpg` (317,796 bytes)
- **SHA-256:** `e6d474b5f57f28a43bb85089d03e8eb7c0cbb139fc743e119cb8778a89b6771b`
- **Publisher:** HCP Design and Project Management Pvt Ltd ('Paritosh', Usmanpura, Ahmedabad)
- **Origin:** Extracted from Green_Audit_Report.pdf (Page 31, Fig 11 / Annexure II)
- **Scale:** `1:1700`

**Geographic Checklist:**
- Campus Map: `Yes`
- Master / Site Plan: `Yes`
- Named Buildings: `Yes`
- Entrances / Gates: `Yes`
- Pedestrian Paths: `Yes`
- Roads: `Yes`
- Campus Boundaries: `Yes`
- Engineering Scale / North Arrow: `Yes`

**Key Features:**
- Drawn to engineering architectural scale 1:1700
- Explicit true North arrow indicator
- Precise polygon geometry for all institute wings and courtyards
- Internal radial pedestrian paths and central promenade ('CENTRAL VISTA')
- Explicit road width labels: 15m wide road, 10m wide road, 8m wide road
- Information & Security kiosk, Utility Entrance, Bus Bay, Passenger Disembark Area
- Circular sports ground, stormwater catchment lakes, thick grove buffers

**Known Limitations:**
- Does not contain embedded WGS84 geographic coordinates (requires affine GCP georeferencing)
- Master plan reflects 2011 baseline design; subsequent extensions require reconciliation with modern OSM/Overture footprints
- Specific entrance door leaves/latches are not shown as isolated vector points

### Site Plan of CHARUSAT Mentioning Soak Pits, Sampling Points & Road Network
- **Identifier:** `charusat_utilities_site_plan`
- **Local File:** `raw/official/other/charusat_utilities_soakpits_plan_page22.jpg` (188,669 bytes)
- **SHA-256:** `dcc2431e9191ed41447b76715fdc4631d609fdec79e25c98890e5f2f752bf412`
- **Publisher:** CHARUSAT Campus Civil & Infrastructure Maintenance Department
- **Origin:** Extracted from Green_Audit_Report.pdf (Page 22, Fig 5)

**Geographic Checklist:**
- Campus Map: `Yes`
- Master / Site Plan: `Yes`
- Named Buildings: `Yes`
- Entrances / Gates: `Yes`
- Pedestrian Paths: `No`
- Roads: `Yes`
- Campus Boundaries: `Yes`
- Engineering Scale / North Arrow: `No`

**Key Features:**
- Detailed vehicular spine road from Main Gate to Central Roundabout
- Northern loop road servicing hostels and wastewater treatment
- Accurate ground footprint outlines for all Technology Zone buildings
- Solid waste disposal locations and 34 soak pit infrastructure positions

**Known Limitations:**
- Greyscale scan without explicit numeric scale bar
- Restricted to Technology Zone (Healthcare Zone omitted)

---

## 3. Evaluation Answers (Questions 1–13)

### 1. Which official CHARUSAT geographic sources were found?
- Official CHARUSAT University Campus Map (Web asset, charusat.ac.in)
- CHARUSAT Green Audit Report PDF (NAAC Institutional Record, charusat.ac.in)
- HCP Architectural Master Plan CAD Drawing (Dec 2011, 1:1700 scale, from Green Audit Report)
- CHARUSAT Technology Zone Utility & Road Infrastructure Site Plan (from Green Audit Report)

### 2. Which are directly downloadable?
YES. All identified sources are publicly available on charusat.ac.in and have been downloaded to tools/charusat-gis/raw/official/ without authentication barriers.

### 3. Which contain campus maps?
Official Campus Map (charusat_official_campus_map.jpg) and Green Audit Report (Green_Audit_Report.pdf, pages 22, 31, 36).

### 4. Which contain master/site plans?
HCP Master Plan Drawing (charusat_site_plan_page31_Image181.jpg, 1:1700) and Technology Zone Utility Site Plan (charusat_utilities_soakpits_plan_page22.jpg).

### 5. Which contain named buildings?
YES. Both the Official Campus Map and Green Audit Report Annexure-V name all buildings (EE/EC Building-1, DEPSTAR Building-2, ME/CL Building-3, RPCP, PDPIAS, IIIM, CMPICA, ARIP, MTIN, Central Admin, Hostels 1-4, Canteen, etc.).

### 6. Which contain entrances/gates?
Campus perimeter gates are clearly documented ('MAIN ENTRY / MAIN GATE (E.C.C)', 'UTILITY ENTRANCE'). Individual building entrance door leaves are NOT designated as discrete coordinate points.

### 7. Which contain pedestrian paths?
The HCP Master Plan (1:1700) clearly depicts internal radial pedestrian pathways, courtyards, and the central promenade ('CENTRAL VISTA').

### 8. Which contain roads?
YES. Both internal road alignments and surrounding public roads (Changa-Vadtal Road, Ramol Road, internal 15m/10m/8m wide roads) are documented with exact widths and aggregate surface area (17,235 sq. m.).

### 9. Which contain campus boundaries?
YES. The complete 120-acre (485,623 sq. m.) perimeter boundary is clearly demarcated in the HCP Master Plan and Green Audit Report schedule.

### 10. Which sources contain a scale, coordinate system, dimensions, or other georeferencing information?
- **Architectural Scale:** Master Plan provides explicit architectural scale of 1:1700.
- **Orientation:** Master Plan provides explicit true North orientation arrow.
- **Dimensions:** Master Plan specifies road widths (15m, 10m, 8m); Annexure-V specifies square meter built-up areas for 73 structures.
- **Coordinate System:** NONE. No WGS84 or projected grid coordinates are embedded in official drawings. Georeferencing requires affine control-point alignment.

### 11. Which source appears to be the strongest authoritative reference for building identity?
Combined Green Audit Report Annexure-V Schedule (Pages 28-30) and Official Campus Map (charusat_official_campus_map.jpg). Annexure-V gives institutional legal naming, building numbering, and square meter footprints; the campus map provides definitive spatial placement and institute associations.

### 12. Which source appears to be the strongest reference for campus geometry?
HCP Architectural Master Plan (charusat_site_plan_page31_Image181.jpg) at scale 1:1700 with North arrow, precise building block polygon geometries, radial paths, and road widths.

### 13. What information is still missing after Overture + OSM + official sources?
- 1. Direct WGS84 coordinates on CAD drawings (requires 2D Helmert/Affine georeferencing via GCPs).
- 2. Discrete building entrance door locations (leaf doors/accessible portals).
- 3. Indoor floor plans, room numbering, and multi-level vertical routing.
- 4. As-built changes between 2011 CAD baseline and current 2024 campus construction.
- 5. Walkway surface materials and physical wheelchair accessibility attributes.

---

## 4. Source Authority Hierarchy

| Classification Tier | Description | Source Datasets | Role in CampusNav Pipeline |
|---|---|---|---|
| **`AUTHORITATIVE`** | Official CHARUSAT University published documentation and CAD drawings | <br>• Official Campus Map (charusat.ac.in)<br>• Green Audit Report & Annexure-V Built-up Schedule<br>• HCP Architectural Master Plan (1:1700) | Ground truth for canonical naming, building IDs, property boundaries, and design geometry. |
| **`SECONDARY`** | Crowdsourced and open geographic datasets | <br>• OpenStreetMap (charusat_raw.osm, roads, pedestrian_paths, pois, entrances)<br>• Overture Maps (buildings.geojson, transport_segments.geojson, transport_connectors.geojson) | Real-world WGS84 coordinate anchor points, physical road/path centerlines, and global spatial alignments. |
| **`DERIVED`** | Reconciled GIS layers produced in subsequent phases | <br>• Phase 2C Georeferenced Canonical Buildings Layer<br>• Phase 2C Reconciled Pedestrian & Road Graph | Fused navigation model combining authoritative names/shapes with secondary spatial coordinates. |

---

## 5. Recommended Authoritative Source for Phase 2C Reconciliation

- **Primary Architectural Source:** `hcp_master_plan_cad_2011` (`charusat_site_plan_page31_Image181.jpg`)
- **Paired Tabular Metadata Source:** `official_green_audit_report_2021 (Annexure-V)`
- **Rationale:** The HCP Master Plan is drawn to a true engineering scale (1:1700) with a North arrow and explicit road widths, providing unmatched polygon fidelity for building footprints and walkway corridors. When paired with Annexure-V's 73-item built-up area schedule, it provides 100% authoritative naming and geometric truth.

> [!IMPORTANT]
> Phase 2B is complete. In accordance with strict engineering constraints, no routing graph has been generated, no coordinates fabricated, and no code in `apps/`, `services/`, or `packages/` has been modified. Phase 2C reconciliation will commence only after review.
