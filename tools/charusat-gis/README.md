# CampusNav — CHARUSAT GIS Data Acquisition & Profiling Prototype
**Phase:** Data Acquisition Only  
**Scope:** Geographic Data Acquisition, Schema Inspection & Quality Profiling

---

## Overview

This standalone prototype acquires, inspects, and profiles geographic data for the **CHARUSAT (Charotar University of Science and Technology)** campus located in Changa, Anand, Gujarat, India.

> [!IMPORTANT]
> **Data Quality & Suitability Notice:**  
> The current Overture Maps dataset for CHARUSAT provides building polygon footprints from ML models, but **is NOT yet suitable for autonomous pedestrian navigation**. Over 98% of buildings lack names, zero buildings contain floor/elevation data, and the pedestrian walkway network is sparse and disconnected. Supplemental mapping (OSM + Official Campus CAD) is required before graph compilation.

---

## Area of Interest (AOI)

| Boundary | Coordinate (WGS84) |
|---|---|
| **West (min_lon)** | `72.815` |
| **South (min_lat)** | `22.596` |
| **East (max_lon)** | `72.826` |
| **North (max_lat)** | `22.607` |

---

## Directory Structure

```text
tools/charusat-gis/
├── raw/
│   ├── overture/                      # Official Overture Maps GeoJSON files & state metadata
│   ├── osm/                           # Official OpenStreetMap API 0.6 GeoJSON & XML
│   └── official/                      # Authoritative CHARUSAT campus maps & architectural plans
├── processed/                         # Processed/normalized GeoJSON layers
│   ├── reconciliation/                # Phase 2C Canonical Reconciled Layers
│   │   ├── canonical_buildings.geojson
│   │   ├── canonical_roads.geojson
│   │   ├── canonical_pedestrian_corridors.geojson
│   │   ├── canonical_campus_boundary.geojson
│   │   ├── gates.geojson
│   │   ├── entrance_candidates.geojson
│   │   ├── reconciliation-report.json
│   │   └── reconciliation-report.md
│   ├── network/                       # Phase 3A Pedestrian Network & Routing Audit
│   │   ├── pedestrian_edges.geojson
│   │   ├── pedestrian_nodes.geojson
│   │   ├── network-components.json
│   │   ├── routing-readiness.json
│   │   └── routing-readiness.md
│   └── graph/                         # Phase 3B Routing Graph Assembly & Topology Repair
│       ├── graph-nodes.geojson
│       ├── graph-edges.geojson
│       ├── graph-components.json
│       ├── graph-quality-report.md
│       ├── graph-routing-readiness.json
│       ├── graph-routing-readiness.md
│       ├── topology-issues.json
│       ├── astar-validation-report.md # Phase 3C Real Campus Validation
│       └── planarized/                # Phase 3C Planarized Routing Graph
│           ├── planarized-nodes.geojson
│           ├── planarized-edges.geojson
│           ├── planarized-components.json
│           ├── planarization-report.md
│           └── planarization-issues.json
│   └── entrances/                     # Phase 3D Real Entrance & Verification Foundation
│       ├── entrance-registry.json
│       ├── entrance-candidates.geojson
│       ├── entrance-verification-schema.json
│       ├── entrance-verification-guide.md
│       ├── field-survey-template.csv
│       ├── field-survey-template.schema.json
│       ├── entrance-quality-report.md
│       ├── entrance-readiness.json
│       ├── entrance-readiness.md
│       └── entrance-field-checklist.md
├── src/
│   └── routing/                       # Phase 3C Production A* Routing Engine
│       ├── __init__.py
│       ├── types.py
│       ├── graph.py
│       └── astar.py
├── tests/
│   ├── fixtures/
│   │   └── synthetic_graph.json       # SYNTHETIC_TEST_FIXTURE for deterministic tests
│   ├── test_routing_engine.py         # 17-scenario deterministic routing test suite
│   └── test_entrance_foundation.py    # Phase 3D entrance dataset & survey validator tests
├── scripts/
│   ├── download_overture.py           # Overture Maps CLI download orchestration
│   ├── profile_overture.py            # Overture Maps quality analysis and report generator
│   ├── extract_osm.py                 # OpenStreetMap API 0.6 extraction & GeoJSON layer builder
│   ├── profile_osm.py                 # OpenStreetMap quality analysis and report generator
│   ├── profile_official.py            # Authoritative CHARUSAT source cataloguer & profiler
│   ├── reconcile_gis.py               # Phase 2C Canonical multi-source GIS reconciler
│   ├── audit_pedestrian_network.py    # Phase 3A Pedestrian network & routing-readiness auditor
│   ├── assemble_routing_graph.py      # Phase 3B Routing graph assembler & topology repairer
│   ├── planarize_graph.py             # Phase 3C Planarization pipeline
│   ├── validate_campus_routing.py     # Phase 3C Real campus routing validation runner
│   ├── prepare_entrance_foundation.py # Phase 3D Entrance foundation & field framework generator
│   └── validate_entrance_survey.py    # Phase 3D Ground survey CSV validation CLI
├── output/
│   ├── overture-profile.json          # Machine-readable Overture profile metrics
│   ├── overture-profile.md            # Human-readable Overture profile evaluation report
│   ├── osm-profile.json               # Machine-readable OpenStreetMap profile metrics
│   ├── osm-profile.md                 # Human-readable OpenStreetMap profile evaluation report
│   ├── official-sources-profile.json  # Machine-readable official sources profile metrics
│   └── official-sources-profile.md    # Human-readable official sources profile report
└── README.md                          # Documentation and usage guide
```

---

## Prerequisites & Installation

The acquisition uses the official Overture Maps Python CLI (`overturemaps`), which interfaces directly with the Overture Maps STAC catalog hosted on AWS S3.

### Using `uvx` (Recommended, Zero-Setup)
```bash
# Verify CLI availability
uvx overturemaps --help
```

### Or Installing with `pip`
```bash
pip install overturemaps
```

---

## Running the Acquisition & Profiler

### 1. Download Datasets
Run the automated acquisition script:
```bash
python tools/charusat-gis/scripts/download_overture.py
```
Or execute manual Overture CLI commands:
```bash
# Buildings
uvx overturemaps download --bbox 72.815,22.596,72.826,22.607 -f geojson -t building -o tools/charusat-gis/raw/overture/buildings.geojson

# Transportation Segments
uvx overturemaps download --bbox 72.815,22.596,72.826,22.607 -f geojson -t segment -o tools/charusat-gis/raw/overture/transport_segments.geojson

# Transportation Connectors
uvx overturemaps download --bbox 72.815,22.596,72.826,22.607 -f geojson -t connector -o tools/charusat-gis/raw/overture/transport_connectors.geojson
```

### 2. Run Data Quality Profiler (Overture)
```bash
python tools/charusat-gis/scripts/profile_overture.py
```
This script computes statistics and updates:
- [`tools/charusat-gis/output/overture-profile.json`](output/overture-profile.json)
- [`tools/charusat-gis/output/overture-profile.md`](output/overture-profile.md)

### 3. Extract OpenStreetMap Data (Phase 2A)
```bash
python tools/charusat-gis/scripts/extract_osm.py
```
Extracts raw OSM XML from OpenStreetMap API 0.6 and builds GeoJSON layers in `tools/charusat-gis/raw/osm/`.

### 4. Run Data Quality Profiler (OpenStreetMap)
```bash
python tools/charusat-gis/scripts/profile_osm.py
```
Generates:
- [`tools/charusat-gis/output/osm-profile.json`](output/osm-profile.json)
- [`tools/charusat-gis/output/osm-profile.md`](output/osm-profile.md)

### 5. Profile Official CHARUSAT Sources (Phase 2B)
```bash
python tools/charusat-gis/scripts/profile_official.py
```
Generates:
- [`tools/charusat-gis/output/official-sources-profile.json`](output/official-sources-profile.json)
- [`tools/charusat-gis/output/official-sources-profile.md`](output/official-sources-profile.md)

### 6. Run Canonical GIS Reconciliation (Phase 2C)
```bash
python tools/charusat-gis/scripts/reconcile_gis.py
```
Generates in `tools/charusat-gis/processed/reconciliation/`:
- [`canonical_buildings.geojson`](processed/reconciliation/canonical_buildings.geojson) (22 authoritative facilities)
- [`canonical_roads.geojson`](processed/reconciliation/canonical_roads.geojson) (67 reconciled segments, railway excluded)
- [`canonical_pedestrian_corridors.geojson`](processed/reconciliation/canonical_pedestrian_corridors.geojson) (18 preliminary walkways)
- [`canonical_campus_boundary.geojson`](processed/reconciliation/canonical_campus_boundary.geojson) (120-acre official vs 114.57-acre OSM)
- [`gates.geojson`](processed/reconciliation/gates.geojson) (3 reconciled entrance gates)
- [`entrance_candidates.geojson`](processed/reconciliation/entrance_candidates.geojson) (18 unverified approach nodes, entrances MISSING)
- [`reconciliation-report.json`](processed/reconciliation/reconciliation-report.json)
- [`reconciliation-report.md`](processed/reconciliation/reconciliation-report.md)

### 7. Run Pedestrian Network & Routing Audit (Phase 3A)
```bash
python tools/charusat-gis/scripts/audit_pedestrian_network.py
```
Generates in `tools/charusat-gis/processed/network/`:
- [`pedestrian_edges.geojson`](processed/network/pedestrian_edges.geojson) (43 candidate walkable edges)
- [`pedestrian_nodes.geojson`](processed/network/pedestrian_nodes.geojson) (192 topological intersections & endpoints)
- [`network-components.json`](processed/network/network-components.json) (3 connected components)
- [`routing-readiness.json`](processed/network/routing-readiness.json) & [`routing-readiness.md`](processed/network/routing-readiness.md)

### 8. Assemble Routing Graph & Repair Topology (Phase 3B)
```bash
python tools/charusat-gis/scripts/assemble_routing_graph.py
```
Generates in `tools/charusat-gis/processed/graph/`:
- [`graph-nodes.geojson`](processed/graph/graph-nodes.geojson) (88 normalized junction, endpoint & gate nodes)
- [`graph-edges.geojson`](processed/graph/graph-edges.geojson) (44 normalized graph edges with fromNode/toNode)
- [`graph-components.json`](processed/graph/graph-components.json) (2 components, 99.91% in main academic core)
- [`graph-quality-report.md`](processed/graph/graph-quality-report.md) (Quality gates & topological validation)
- [`graph-routing-readiness.json`](processed/graph/graph-routing-readiness.json) & [`graph-routing-readiness.md`](processed/graph/graph-routing-readiness.md)
- [`topology-issues.json`](processed/graph/topology-issues.json) (Audit of self-loops, interior crossings & unresolved gaps)

### 9. Planarize Graph & Bsect Crossings (Phase 3C)
```bash
python tools/charusat-gis/scripts/planarize_graph.py
```
Generates in `tools/charusat-gis/processed/graph/planarized/`:
- [`planarized-nodes.geojson`](processed/graph/planarized/planarized-nodes.geojson) (88 nodes)
- [`planarized-edges.geojson`](processed/graph/planarized/planarized-edges.geojson) (108 routable edge segments)
- [`planarized-components.json`](processed/graph/planarized/planarized-components.json) (2 components)
- [`planarization-report.md`](processed/graph/planarized/planarization-report.md) & [`planarization-issues.json`](processed/graph/planarized/planarization-issues.json)

### 10. Run Deterministic A* Unit Test Suite (Phase 3C)
```bash
python -m unittest tools/charusat-gis/tests/test_routing_engine.py
```
Runs 17 deterministic tests against synthetic fixtures covering heuristics, edge cases, dead-ends, and profiles.

### 11. Run Real Campus Routing Validation (Phase 3C)
```bash
python tools/charusat-gis/scripts/validate_campus_routing.py
```
Generates:
- [`astar-validation-report.md`](processed/graph/astar-validation-report.md) (Validates routes between GATE-01, GATE-02, and campus institutes)

### 12. Prepare Exterior Entrance & Approach Verification Foundation (Phase 3D)
```bash
python tools/charusat-gis/scripts/prepare_entrance_foundation.py
```
Generates in `tools/charusat-gis/processed/entrances/`:
- [`entrance-registry.json`](processed/entrances/entrance-registry.json) (Authoritative catalog of all 22 facilities, prioritized for ground survey)
- [`entrance-candidates.geojson`](processed/entrances/entrance-candidates.geojson) (18 preliminary walkway termination points, explicitly flagged `UNVERIFIED_CANDIDATE`)
- [`entrance-verification-schema.json`](processed/entrances/entrance-verification-schema.json) (JSON Schema for verified door coordinates and accessibility metadata)
- [`field-survey-template.csv`](processed/entrances/field-survey-template.csv) & [`field-survey-template.schema.json`](processed/entrances/field-survey-template.schema.json) (Ground survey import template and validation schema)
- [`entrance-verification-guide.md`](processed/entrances/entrance-verification-guide.md) & [`entrance-field-checklist.md`](processed/entrances/entrance-field-checklist.md) (Survey protocol, GPS accuracy specs, and physical checklist)
- [`entrance-readiness.json`](processed/entrances/entrance-readiness.json), [`entrance-readiness.md`](processed/entrances/entrance-readiness.md), and [`entrance-quality-report.md`](processed/entrances/entrance-quality-report.md)

### 13. Audit & Validate Ground Survey CSV Records (Phase 3D)
```bash
python tools/charusat-gis/scripts/validate_entrance_survey.py [path-to-survey.csv]
```
Validates ground survey data against canonical IDs, campus bounding box, GPS precision, and distance-to-building polygon thresholds.

### 14. Run Full Python Test Suite (Phases 3C & 3D)
```bash
pytest tools/charusat-gis/tests
```
Runs 23 deterministic tests covering planar graph routing, synthetic edge cases, heuristic consistency, and entrance data validation.

### 15. Run Production Backend Routing API Tests (Phase 3E)
```bash
npm --prefix services/api test tests/navigation-routing.test.ts
npm --prefix packages/navigation test
```
Runs 25 backend integration tests verifying authenticated routing endpoints (`POST /api/v1/navigation/routes` and `POST /api/v1/navigation/route`), strict anti-fabrication enforcement (`DESTINATION_ENTRANCE_UNVERIFIED` for 22 facilities), GPS snapping, and privacy redaction.

---

## Source Authority Hierarchy

| Tier | Classification | Sources | Role in CampusNav Pipeline |
|---|---|---|---|
| **Tier 1** | **`AUTHORITATIVE`** | Official CHARUSAT Campus Map, Green Audit Report (Annexure-V schedule), HCP Architectural Master Plan CAD (1:1700) | Ground truth for canonical names, institute IDs, legal boundaries, and architectural geometry. |
| **Tier 2** | **`SECONDARY`** | OpenStreetMap (`raw/osm/*`), Overture Maps (`raw/overture/*`) | Global WGS84 spatial anchors, physical road/path centerlines, and GPS coordinate alignment. |
| **Tier 3** | **`DERIVED`** | Phase 2C Reconciled Building Layer, Compiled Pedestrian Graph | Fused spatial navigation model combining authoritative names with secondary GPS coordinates. |

---

## Tri-Source Quality Comparison (Overture vs. OSM vs. Official)

| GIS Layer / Feature | Overture Maps (Phase 1) | OpenStreetMap (Phase 2A) | Official CHARUSAT (Phase 2B) | Canonical Reconciled (Phase 2C) |
|---|---|---|---|---|
| **Building Count** | 425 polygons (ML models) | 26 polygons | 73 structures catalogued with exact ground floor areas | 22 authoritative institutional complexes |
| **Building Names** | 8 named (1.88%) | 22 named (84.6%) | 100% authoritative names, numbers & institute tags | 100% canonical naming, numbers & categories |
| **Geometry Fidelity** | Coarse ML box approximations | Good vector footprints | High-precision architectural CAD (1:1700 scale) | Fused vector footprints + georeferenced CAD |
| **Building Entrances** | 0 entrances | 2 campus gate nodes (0 doors) | Main gates & utility entrances labeled; no door coordinates | **STATUS: MISSING** (18 unverified candidate nodes) |
| **Road Network** | 79 segments | 57 ways (4.5 km) | Explicit road widths (15m, 10m, 8m), 17,235 m² surface area | 67 segments (25 internal, 42 public, rail excluded) |
| **Pedestrian Walkways** | 11 segments (incomplete) | 16 ways (1.4 km) | Radial paths, central promenade & courtyards mapped | 18 corridors (16 surveyed OSM + 5 unverified CAD spines) |
| **Scale & Orientation** | WGS84 implicit | WGS84 implicit | Engineering Scale (1:1700) + True North Arrow | Conformal WGS84 projection (EPSG:4326 / UTM 43N) |
| **Coordinates (WGS84)** | Yes (EPSG:4326) | Yes (EPSG:4326) | None (Requires 2D Affine / GCP georeferencing) | 7-GCP Affine Transformation (RMS Error: 85.53 m) |

---

## Boundary Constraints Compliance

- **apps/mobile**: UNMODIFIED (Zero mobile UI or client changes in GIS / Phase 3E)
- **packages/navigation**: Implemented topological `CharusatPlanarGraph`, `CharusatAStarRouter`, `OriginSnapper`, `EntranceRegistry`, and `ManeuverGenerator` with 28 unit tests passing
- **services/api**: Implemented `POST /api/v1/navigation/routes` with JWT authentication, role authorization, and anti-fabrication gates
- **Existing navigation algorithms**: Preserved legacy router for backward compatibility; new planar engine cleanly scoped to `/routes`
- **Authentication**: Strict Bearer JWT verification (`STUDENT`, `ADMIN` roles required; guests rejected with 401; surveyors rejected with 403)
- **Bottom navigation**: UNMODIFIED
- **Google Maps configuration**: UNMODIFIED
- **Synthetic coordinates / inferred doors**: NONE (Building entrance status = MISSING, door routing refuses to fabricate coordinates)
- **Raw datasets**: UNTOUCHED (Zero modifications to `raw/`)


