# CampusNav — Zero-Survey Candidate Validation Results

**Validation Timestamp:** `2026-10-25T18:51:51.705656+00:00`

## 1. Quality Gates & Validation Metrics

| Validation Gate | Target Expectation | Observed Value | Status |
|---|---|---|---|
| **Coordinate Reference System** | EPSG:4326 input/output, UTM 43N projected | WGS84 + UTM 32643 | **PASS** |
| **AOI Boundary Containment** | 100% of spatial candidates inside AOI | 18/18 inside | **PASS** |
| **Duplicate Candidate Check** | 0 duplicate coordinate points | 0 duplicates | **PASS** |
| **Graph Component 1 Connectivity** | >= 90% of candidates on Component 1 | 18/18 (100.0%) | **PASS** |
| **No-Evidence Gaps Explicitly Logged** | Facilities without paths recorded | 13 facilities | **PASS** |

---

## 2. Distance Calculations (Conformal UTM Zone 43N)

All geodesic distances between candidates, building perimeters, and planar graph edges were calculated using `shapely.geometry` operations projected into **EPSG:32643 (UTM Zone 43N, Gujarat)**.

- **Distance to Building Perimeter:** Measures exact perpendicular Euclidean distance from candidate to closest vertex or edge of the canonical building polygon.
- **Distance to Walkable Network:** Measures exact distance to the closest segment in `planarized-edges.geojson`.
