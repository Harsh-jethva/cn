# CampusNav — CHARUSAT GIS Source Inventory & Usability Analysis

**Generated:** `2026-10-25T18:51:51.713956+00:00`
**Phase:** Zero-Physical-Survey Strategy Audit
**Scope:** Comprehensive legal, provenance, and spatial precision catalog of all campus geographic source files.

---

## 1. Summary of Available Sources

| Source ID | Title | Authority | Format / Size | Spatial Precision | Usable for Door Latches? |
|---|---|---|---|---|---|
| `SRC-OFFICIAL-MAP` | Official CHARUSAT University Campus & Healthcare Campus Map | **Tier 1 (Authoritative)** | JPEG (1000x642) | Macro / Zonal (~10-25m schematic error) | **NO** |
| `SRC-OFFICIAL-GREEN-AUDIT` | CHARUSAT Green Audit Report (NAAC Institutional Criterion VII 7.1.6) | **Tier 1 (Authoritative)** | PDF (70 pages) | Centimeter-level built-up floor areas (Annexure-V); 1:1700 engineering scale for Fig 11 | **NO** |
| `SRC-OFFICIAL-CAD-MASTERPLAN` | HCP Architectural Master Plan: Technology & Healthcare Zones (Fig 11) | **Tier 1 (Authoritative)** | Rasterized CAD JPEG (1264x1794, 1:1700 scale) | 1:1700 engineering architectural design scale; RMS georeferencing residual = 85.53m against cadastral fences | **NO** |
| `SRC-OSM-VECTOR` | OpenStreetMap Vector Dataset (Nodes, Ways, Relations) | **Tier 2 (Secondary)** | OSM XML 0.6 & GeoJSON (EPSG:4326) | GPS ground-survey precision (~2-5m for surveyed footways and gates) | **NO** |
| `SRC-OVERTURE-MAPS` | Overture Maps Foundation Release (Buildings & Transport) | **Tier 2 (Secondary)** | GeoJSON (EPSG:4326) | Coarse ML building footprint approximations (~5-15m accuracy) | **NO** |

---

## 2. Detailed Source Profiles & Legal Usability

### Official CHARUSAT University Campus & Healthcare Campus Map (`SRC-OFFICIAL-MAP`)

- **Local File Path:** [`raw/official/campus-map/charusat_official_campus_map.jpg`](raw/official/campus-map/charusat_official_campus_map.jpg)
- **Publisher / Authority:** Charotar University of Science and Technology (CHARUSAT) (Tier 1 (Authoritative))
- **Provenance / Origin:** https://www.charusat.ac.in/_next/static/media/charusat-map.581645ae.jpg
- **Coordinate Reference System:** Stylized / Schematic (No embedded CRS; aligned via 2D control)
- **Spatial Precision:** Macro / Zonal (~10-25m schematic error)
- **Campus Coverage:** 100% of campus facilities, Technology Zone & Healthcare Campus
- **Legal Usability / Licensing:** Official institutional publication on official university domain. Freely readable and usable internally for campus administration and official academic positioning under fair academic use.
- **Doorway Evidence Evaluation:** Indicates facility names, institute acronyms, facade facing directions, and primary approach pathways. Does NOT indicate discrete door leaf coordinates or accessibility details.

### CHARUSAT Green Audit Report (NAAC Institutional Criterion VII 7.1.6) (`SRC-OFFICIAL-GREEN-AUDIT`)

- **Local File Path:** [`raw/official/master-plan/Green_Audit_Report.pdf`](raw/official/master-plan/Green_Audit_Report.pdf)
- **Publisher / Authority:** CHARUSAT Green Audit Committee & Internal Quality Assurance Cell (IQAC) (Tier 1 (Authoritative))
- **Provenance / Origin:** https://charusat.ac.in/documents/pdfs/data/7/7-1-6/Green_Audit_Report.pdf
- **Coordinate Reference System:** Tabular architectural built-up schedule + CAD figures
- **Spatial Precision:** Centimeter-level built-up floor areas (Annexure-V); 1:1700 engineering scale for Fig 11
- **Campus Coverage:** 73 distinct architectural structures catalogued across 120.0 acres (485,623 m²)
- **Legal Usability / Licensing:** Official public accreditation submission published under statutory academic transparency. Fully usable for official building names, categories, and areas.
- **Doorway Evidence Evaluation:** Provides exact building dimensions and areas. Annexure-V explicitly catalogues building numbers and gate areas (Main Gate 77 m²), but does not provide exterior latch coordinates.

### HCP Architectural Master Plan: Technology & Healthcare Zones (Fig 11) (`SRC-OFFICIAL-CAD-MASTERPLAN`)

- **Local File Path:** [`raw/official/site-plan/charusat_site_plan_page31_Image181.jpg`](raw/official/site-plan/charusat_site_plan_page31_Image181.jpg)
- **Publisher / Authority:** HCP Design and Project Management Pvt Ltd (Ahmedabad) / CHARUSAT (Tier 1 (Authoritative))
- **Provenance / Origin:** Extracted from Green_Audit_Report.pdf (Page 31)
- **Coordinate Reference System:** Cartesian CAD Local Grid with True North Arrow (Georeferenced to EPSG:4326 / UTM 43N via 7 GCPs)
- **Spatial Precision:** 1:1700 engineering architectural design scale; RMS georeferencing residual = 85.53m against cadastral fences
- **Campus Coverage:** Technology Zone (high detail: courtyards, radial paths, road widths) and Healthcare Zone (schematic block layout)
- **Legal Usability / Licensing:** Official architectural master plan included in university institutional report. Approved for university planning and spatial navigation reference.
- **Doorway Evidence Evaluation:** Depicts building courtyards, radial walkway entries, central promenade porticos, and labeled campus portals ('MAIN ENTRY', 'UTILITY ENTRANCE'). Individual door leaves are omitted at 1:1700 scale.

### OpenStreetMap Vector Dataset (Nodes, Ways, Relations) (`SRC-OSM-VECTOR`)

- **Local File Path:** [`raw/osm/charusat_raw.osm & raw/osm/*.geojson`](raw/osm/charusat_raw.osm & raw/osm/*.geojson)
- **Publisher / Authority:** OpenStreetMap Contributors (Tier 2 (Secondary))
- **Provenance / Origin:** https://api.openstreetmap.org/api/0.6/map?bbox=72.815,22.596,72.826,22.607
- **Coordinate Reference System:** WGS84 (EPSG:4326)
- **Spatial Precision:** GPS ground-survey precision (~2-5m for surveyed footways and gates)
- **Campus Coverage:** 12 named building polygons, 16 pedestrian footway segments, 57 road ways, 2 gate barrier nodes (11365568359, 11365568360/61)
- **Legal Usability / Licensing:** Open Database License (ODbL) 1.0. Legally usable for mapping and navigation with attribution.
- **Doorway Evidence Evaluation:** Audit reveals 0 nodes with tag 'entrance'. Contains 3 nodes with 'barrier=gate' representing perimeter vehicle/pedestrian gates. Contains 10 footways terminating at building porches/courtyards.

### Overture Maps Foundation Release (Buildings & Transport) (`SRC-OVERTURE-MAPS`)

- **Local File Path:** [`raw/overture/buildings.geojson & transport_*.geojson`](raw/overture/buildings.geojson & transport_*.geojson)
- **Publisher / Authority:** Overture Maps Foundation (Linux Foundation) (Tier 2 (Secondary))
- **Provenance / Origin:** Overture Maps STAC catalog (s3://overturemaps-us-west-2/release/)
- **Coordinate Reference System:** WGS84 (EPSG:4326)
- **Spatial Precision:** Coarse ML building footprint approximations (~5-15m accuracy)
- **Campus Coverage:** 425 building polygons (ML predicted), 79 road segments, 75 connectors across AOI
- **Legal Usability / Licensing:** CDLA Permissive 2.0 / ODbL. Openly usable with attribution.
- **Doorway Evidence Evaluation:** Contains zero building entrance points, zero door tags, and zero floor/elevation data. Over 98% of buildings lack names.
