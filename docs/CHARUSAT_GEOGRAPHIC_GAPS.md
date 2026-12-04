# CHARUSAT Campus Spatial Data Geographic Gaps & Survey Requirements

> [!IMPORTANT]
> **Phase 3.5 Geographic Gap Audit**: This document explicitly records all unresolved WGS84 geographic requirements, missing coordinate geometries, and field survey tasks required before CHARUSAT campus data can transition from `UNVERIFIED` / `PENDING` to `VERIFIED`.

---

## 1. Executive Summary

While official CHARUSAT university publications (campus directory, admission booklets, access audit reports) establish the existence, nomenclature, department breakdowns, and accessibility compliance of all constituent institutes (CSPIT, DEPSTAR, CMPICA, RPCP, I2IM, PDPIAS, MTIN, ARIP, BDIPS, KRADLE, KRC, ADMIN), **no official WGS84 GIS vector layers (.geojson, .kml, .shp) or RTK-GPS survey coordinates exist in public university releases**.

To enforce the **Critical Data Trust Rule** ("NEVER invent CHARUSAT coordinates, NEVER mark spatial data VERIFIED without authoritative survey evidence"), all production seed entities are currently marked with `verificationStatus: LocationVerificationStatus.UNVERIFIED`.

---

## 2. Unresolved Geographic Data Gaps

### GAP-01: Building Polygon Footprint Geometries

- **Missing Asset**: 2D GeoJSON Polygon footprints defining exterior building walls for all 14 campus structures.
- **Current State**: Estimated 2D point centroids assigned with `verificationStatus = UNVERIFIED`. Footprint geometry property left `null`/`undefined`.
- **Required Survey**: Access to CHARUSAT Estate / Civil Engineering Office CAD architectural drawings (`.dwg` / `.dxf`) or drone photogrammetry / RTK-GPS survey mapping building corners.
- **Impact**: Navigation routes currently terminate at exterior entrance nodes; building boundary polygon matching is unavailable.

### GAP-02: Exterior Building Entrance Door Threshold Coordinates

- **Missing Asset**: Sub-meter 2D WGS84 Point coordinates located precisely at the ground-level exterior door thresholds of all building entrances (`ent_cspit_main`, `ent_depstar_main`, `ent_cmpica_main`, etc.).
- **Current State**: Door locations estimated relative to building centroids with `verificationStatus = UNVERIFIED`.
- **Required Survey**: On-site RTK-GPS handheld survey mapping exact exterior entrance door thresholds, door swing directions, and threshold step heights.
- **Impact**: Cannot calculate exact final 1-meter arrival distance without ground-verified entrance coordinates.

### GAP-03: Pedestrian Pathway LineString Geometries & Widths

- **Missing Asset**: High-precision LineString vector paths representing paved footpaths, brick walkways, asphalt interior roads, and outdoor staircases across CHARUSAT campus.
- **Current State**: Candidate pedestrian network edges generated with `verificationStatus = UNVERIFIED`.
- **Required Survey**: Handheld GNSS walk trace along all campus footpaths recording surface type (Paved, Asphalt, Brick, Outdoor Stairs), path width (meters), and slope.
- **Impact**: Graph edges must remain `UNVERIFIED` until field verification, blocking production routing unless `allowUnverified: true` is requested during testing.

### GAP-04: Accessibility Feature Coordinates (Ramps & Elevators)

- **Missing Asset**: Direct GPS coordinates for ramp footings, wheelchair lift thresholds, and accessible entrance doors documented in access audits (`Access_Audit_CSPIT.pdf`).
- **Current State**: Access audit evidence establishes accessibility flags (`isPedestrianAccessible: true`, `isAccessibilityCompatible: true`), but geographic coordinate evidence is `UNVERIFIED`.
- **Required Survey**: Field mapping linking access audit entries to audited entrance threshold coordinates.
- **Impact**: Accessibility features are verified in attribute space, but require coordinate coupling during field audit.

---

## 3. Geographic Gap Summary Table

| Entity ID          | Entity Name           | Current Geometry   | Current Status | Missing Evidence            | Resolution Action           |
| :----------------- | :-------------------- | :----------------- | :------------- | :-------------------------- | :-------------------------- |
| `bldg_cspit`       | CSPIT Engineering     | Estimated Centroid | `UNVERIFIED`   | CAD Footprint & RTK Corners | Estate Office CAD Ingestion |
| `bldg_depstar`     | DEPSTAR Tech          | Estimated Centroid | `UNVERIFIED`   | CAD Footprint & RTK Corners | Estate Office CAD Ingestion |
| `bldg_cmpica`      | CMPICA Computer       | Estimated Centroid | `UNVERIFIED`   | CAD Footprint & RTK Corners | Estate Office CAD Ingestion |
| `bldg_rpcp`        | RPCP Pharmacy         | Estimated Centroid | `UNVERIFIED`   | CAD Footprint & RTK Corners | Estate Office CAD Ingestion |
| `bldg_i2im`        | I2IM Management       | Estimated Centroid | `UNVERIFIED`   | CAD Footprint & RTK Corners | Estate Office CAD Ingestion |
| `bldg_pdpias`      | PDPIAS Science        | Estimated Centroid | `UNVERIFIED`   | CAD Footprint & RTK Corners | Estate Office CAD Ingestion |
| `bldg_mtin`        | MTIN Nursing          | Estimated Centroid | `UNVERIFIED`   | CAD Footprint & RTK Corners | Estate Office CAD Ingestion |
| `bldg_arip`        | ARIP Physiotherapy    | Estimated Centroid | `UNVERIFIED`   | CAD Footprint & RTK Corners | Estate Office CAD Ingestion |
| `bldg_krc`         | Central Library       | Estimated Centroid | `UNVERIFIED`   | CAD Footprint & RTK Corners | Estate Office CAD Ingestion |
| `bldg_admin`       | Admin Headquarters    | Estimated Centroid | `UNVERIFIED`   | CAD Footprint & RTK Corners | Estate Office CAD Ingestion |
| `ent_cspit_main`   | CSPIT Main Entrance   | Estimated Point    | `UNVERIFIED`   | Door Threshold GPS Point    | Handheld RTK-GPS Audit      |
| `ent_depstar_main` | DEPSTAR Main Entrance | Estimated Point    | `UNVERIFIED`   | Door Threshold GPS Point    | Handheld RTK-GPS Audit      |
| `ent_cmpica_main`  | CMPICA Main Entrance  | Estimated Point    | `UNVERIFIED`   | Door Threshold GPS Point    | Handheld RTK-GPS Audit      |
| `ent_rpcp_main`    | RPCP Main Entrance    | Estimated Point    | `UNVERIFIED`   | Door Threshold GPS Point    | Handheld RTK-GPS Audit      |
| `ent_i2im_main`    | I2IM Main Entrance    | Estimated Point    | `UNVERIFIED`   | Door Threshold GPS Point    | Handheld RTK-GPS Audit      |
| `ent_pdpias_main`  | PDPIAS Main Entrance  | Estimated Point    | `UNVERIFIED`   | Door Threshold GPS Point    | Handheld RTK-GPS Audit      |
