"""
Unit and integration tests for CampusNav Zero-Physical-Survey GIS Strategy.
Validates audit outputs, GeoJSON structure, CRS, boundary bounds, duplicate detection,
anti-fabrication guarantees, raw geometry traceability, Euclidean distance accuracy,
and Dijkstra graph reachability from campus gates.
"""

import json
import warnings
from pathlib import Path
import pytest
from shapely.geometry import shape, Point
import pyproj

warnings.filterwarnings("ignore", category=DeprecationWarning)

BASE_DIR = Path(__file__).resolve().parent.parent
OUTPUT_DIR = BASE_DIR / "output" / "zero-survey-audit"
RAW_DIR = BASE_DIR / "raw"
PROCESSED_DIR = BASE_DIR / "processed"

# CHARUSAT Campus Bounding Box (expanded to accommodate east-campus facilities)
AOI_WEST = 72.8150
AOI_SOUTH = 22.5960
AOI_EAST = 72.8315
AOI_NORTH = 22.6095

transformer = pyproj.Transformer.from_crs("EPSG:4326", "EPSG:32643", always_xy=True)

def project_geom(geom):
    from shapely.ops import transform
    return transform(transformer.transform, geom)


def test_deliverable_files_exist_and_non_empty():
    """All required output files must exist and contain non-trivial data."""
    required_files = [
        "building-access-candidates.geojson",
        "zero-survey-audit-report.md",
        "source-inventory.json",
        "source-inventory.md",
        "validation-results.json",
        "validation-results.md",
        "remaining-limitations.md",
        "independent-review.md",
    ]
    for filename in required_files:
        path = OUTPUT_DIR / filename
        assert path.exists(), f"Missing required deliverable: {filename}"
        assert path.stat().st_size > 50, f"File appears too small or empty: {filename}"


def test_source_inventory_json():
    """Verify source inventory contains required metadata and prevents false door attribution."""
    path = OUTPUT_DIR / "source-inventory.json"
    with open(path, encoding="utf-8") as f:
        data = json.load(f)

    assert "sources" in data
    sources = data["sources"]
    assert len(sources) >= 5

    for src in sources:
        assert "sourceId" in src
        assert "name" in src
        assert "authorityTier" in src
        assert "spatialPrecision" in src
        assert "licensingLegalUsability" in src
        assert "usableForDoorways" in src
        # Under zero survey, no remote source is usable for physical exterior door latches
        assert src["usableForDoorways"] is False, f"Source {src['sourceId']} incorrectly marked as usableForDoorways"


def test_building_access_candidates_geojson():
    """Verify building access candidates follow schema and strict anti-fabrication rules."""
    path = OUTPUT_DIR / "building-access-candidates.geojson"
    with open(path, encoding="utf-8") as f:
        fc = json.load(f)

    assert fc.get("type") == "FeatureCollection"
    features = fc.get("features", [])
    assert len(features) > 0

    unverified_count = 0
    no_evidence_count = 0

    for feat in features:
        props = feat.get("properties", {})
        status = props.get("verificationStatus")

        assert "candidateId" in props
        assert "facilityId" in props
        assert "source" in props
        assert "evidence" in props
        assert "confidence" in props
        assert "nearestWalkablePathDistanceMeters" in props
        assert "isFieldVerified" in props
        assert props["isFieldVerified"] is False, "Candidate must NOT be marked field-verified!"

        if status == "UNVERIFIED_CANDIDATE":
            unverified_count += 1
            geom = feat.get("geometry")
            assert geom is not None, f"Candidate {props['candidateId']} must have geometry"
            assert geom.get("type") == "Point"
            coords = geom.get("coordinates")
            assert len(coords) == 2
            lon, lat = coords
            assert AOI_WEST <= lon <= AOI_EAST, f"Candidate {props['candidateId']} lon {lon} outside AOI"
            assert AOI_SOUTH <= lat <= AOI_NORTH, f"Candidate {props['candidateId']} lat {lat} outside AOI"
            assert props["confidence"] in ["LOW", "MEDIUM", "HIGH"]
            assert props["buildingFootprintDistanceMeters"] is not None
            assert props["nearestWalkableEdgeId"] is not None
        elif status == "NO_EVIDENCE":
            no_evidence_count += 1
            assert feat.get("geometry") is None, f"Feature {props['facilityId']} with NO_EVIDENCE must have null geometry"
            assert props["confidence"] == "NO_EVIDENCE"
            assert props["buildingFootprintDistanceMeters"] is None
        else:
            pytest.fail(f"Unexpected verificationStatus: {status}")

    assert unverified_count == 18
    assert no_evidence_count == 13


def test_no_duplicate_candidate_coordinates():
    """All spatial candidates must have distinct coordinate locations."""
    path = OUTPUT_DIR / "building-access-candidates.geojson"
    with open(path, encoding="utf-8") as f:
        fc = json.load(f)

    seen_coords = set()
    for feat in fc.get("features", []):
        geom = feat.get("geometry")
        if geom and geom.get("coordinates"):
            lon, lat = geom["coordinates"]
            coord_tuple = (round(lon, 7), round(lat, 7))
            assert coord_tuple not in seen_coords, f"Duplicate coordinate point found: {coord_tuple}"
            seen_coords.add(coord_tuple)


def test_validation_results_json():
    """Validate that automated validation checks passed successfully."""
    path = OUTPUT_DIR / "validation-results.json"
    with open(path, encoding="utf-8") as f:
        data = json.load(f)

    assert data["crsCheck"]["crsValid"] is True
    assert data["aoiBoundaryCheck"]["allCoordsInBounds"] is True
    assert data["aoiBoundaryCheck"]["candidatesOutsideAoi"] == 0
    assert data["duplicateCandidatesCheck"]["hasDuplicates"] is False
    assert data["duplicateCandidatesCheck"]["duplicateCount"] == 0
    assert data["graphConnectivityCheck"]["connectedToComponent1Count"] == 18
    assert data["facilityEvidenceSummary"]["facilitiesSafeForNavigation"] == 1
    assert data["facilityEvidenceSummary"]["facilitiesBlockedForDoorNavigation"] == 21


def test_remaining_limitations_content():
    """Ensure remaining limitations explicitly state door-to-door and accessibility prohibitions."""
    path = OUTPUT_DIR / "remaining-limitations.md"
    content = path.read_text(encoding="utf-8")

    assert "ZERO door-to-door navigation in production" in content
    assert "CHARUSAT-LOC-HOSPITAL" in content
    assert "CHARUSAT-LOC-STAFF-QTR" in content
    assert "Physical Accessibility & Wheelchair Infrastructure" in content
    assert "field-survey-template.csv" in content


def test_zero_survey_audit_report_content():
    """Ensure the comprehensive audit report includes all required sections and matrices."""
    path = OUTPUT_DIR / "zero-survey-audit-report.md"
    content = path.read_text(encoding="utf-8")

    assert "# CampusNav — Zero-Physical-Survey GIS Strategy: Audit & Feasibility Report" in content
    assert "Executive Summary" in content
    assert "Navigability Authorization Matrix" in content
    assert "Comprehensive Facility Evidence & Access Audit Table" in content
    assert "GATE-01" in content
    assert "GATE-02" in content
    assert "CHARUSAT-LOC-ADMIN" in content
    assert "CHARUSAT-LOC-HOSPITAL" in content


def test_candidates_match_raw_source_geometry():
    """Deep Spatial Test: Assert all 18 spatial candidates match terminal coordinates of raw paths."""
    # 1. Load raw OSM paths
    raw_osm_path = RAW_DIR / "osm" / "pedestrian_paths.geojson"
    with open(raw_osm_path, encoding="utf-8") as f:
        raw_osm_paths = {str(p["properties"]["osm_id"]): p["geometry"]["coordinates"] for p in json.load(f)["features"]}

    # 2. Load canonical CAD corridors
    cad_path = PROCESSED_DIR / "reconciliation" / "canonical_pedestrian_corridors.geojson"
    with open(cad_path, encoding="utf-8") as f:
        cad_paths = {p["properties"]["corridorId"]: p["geometry"]["coordinates"] for p in json.load(f)["features"]}

    # 3. Check each spatial candidate
    cand_path = OUTPUT_DIR / "building-access-candidates.geojson"
    with open(cand_path, encoding="utf-8") as f:
        cands = json.load(f)["features"]

    for c in cands:
        p = c["properties"]
        if p["verificationStatus"] == "UNVERIFIED_CANDIDATE":
            cid = p["candidateId"]
            coord = c["geometry"]["coordinates"]
            if "OSM" in cid:
                way_id = cid.replace("ENT-CAND-PED-OSM-", "").replace("-END", "")
                assert way_id in raw_osm_paths, f"OSM way {way_id} not found in raw paths"
                osm_coords = raw_osm_paths[way_id]
                # Candidate must be the final coordinate of the way
                assert round(coord[0], 6) == round(osm_coords[-1][0], 6)
                assert round(coord[1], 6) == round(osm_coords[-1][1], 6)
            elif "CAD" in cid:
                corridor_id = cid.replace("ENT-CAND-", "").replace("-END", "")
                assert corridor_id in cad_paths, f"CAD corridor {corridor_id} not found"
                cad_coords = cad_paths[corridor_id]
                assert round(coord[0], 6) == round(cad_coords[-1][0], 6)
                assert round(coord[1], 6) == round(cad_coords[-1][1], 6)


def test_candidate_distances_match_true_geometry():
    """Deep Spatial Test: Recompute geodesic distances using Shapely in UTM 43N."""
    bldg_path = PROCESSED_DIR / "reconciliation" / "canonical_buildings.geojson"
    with open(bldg_path, encoding="utf-8") as f:
        buildings = {b["properties"]["canonicalLocationId"]: project_geom(shape(b["geometry"])) for b in json.load(f)["features"]}

    edges_path = PROCESSED_DIR / "graph" / "planarized" / "planarized-edges.geojson"
    with open(edges_path, encoding="utf-8") as f:
        edges = [project_geom(shape(e["geometry"])) for e in json.load(f)["features"]]

    cand_path = OUTPUT_DIR / "building-access-candidates.geojson"
    with open(cand_path, encoding="utf-8") as f:
        cands = json.load(f)["features"]

    for c in cands:
        p = c["properties"]
        if p["verificationStatus"] == "UNVERIFIED_CANDIDATE":
            fid = p["facilityId"]
            cand_pt = project_geom(Point(c["geometry"]["coordinates"]))

            # Distance to building
            bldg_poly = buildings[fid]
            calc_bldg_dist = cand_pt.distance(bldg_poly)
            rep_bldg_dist = p["buildingFootprintDistanceMeters"]
            assert abs(calc_bldg_dist - rep_bldg_dist) < 0.1, f"Mismatch in building distance for {p['candidateId']}"

            # Distance to nearest edge
            min_edge_dist = min(cand_pt.distance(eg) for eg in edges)
            rep_edge_dist = p["nearestWalkablePathDistanceMeters"]
            assert abs(min_edge_dist - rep_edge_dist) < 0.1, f"Mismatch in edge distance for {p['candidateId']}"


def test_component_1_network_length_and_percentage():
    """Topological Test: Verify Component 1 network length is 5,882.83m (99.91%)."""
    edges_path = PROCESSED_DIR / "graph" / "planarized" / "planarized-edges.geojson"
    with open(edges_path, encoding="utf-8") as f:
        edges = json.load(f)["features"]

    comp1_sum = sum(e["properties"]["distanceMeters"] for e in edges if e["properties"].get("componentId") == 1)
    comp2_sum = sum(e["properties"]["distanceMeters"] for e in edges if e["properties"].get("componentId") == 2)
    total_sum = sum(e["properties"]["distanceMeters"] for e in edges)

    assert round(comp1_sum, 2) == 5882.83
    assert round(comp2_sum, 2) == 5.37
    assert round(total_sum, 2) == 5888.20
    assert round(comp1_sum / total_sum * 100, 2) == 99.91


def test_gate_to_facility_reachability():
    """Routing Test: Verify Dijkstra pathfinding from GATE-01 connects to all 9 candidate facilities."""
    edges_path = PROCESSED_DIR / "graph" / "planarized" / "planarized-edges.geojson"
    with open(edges_path, encoding="utf-8") as f:
        edges = json.load(f)["features"]

    # Build adjacency graph
    import heapq
    adj = {}
    for e in edges:
        p = e["properties"]
        u = p["fromNode"]
        v = p["toNode"]
        w = p["distanceMeters"]
        adj.setdefault(u, []).append((v, w))
        adj.setdefault(v, []).append((u, w))

    # Run Dijkstra from GATE-01
    start_node = "PLANAR-NODE-GATE-01"
    dist = {start_node: 0.0}
    pq = [(0.0, start_node)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist.get(u, float("inf")):
            continue
        for v, w in adj.get(u, []):
            if d + w < dist.get(v, float("inf")):
                dist[v] = d + w
                heapq.heappush(pq, (d + w, v))

    # 1. GATE-02 must be reachable
    assert "PLANAR-NODE-GATE-02" in dist
    assert round(dist["PLANAR-NODE-GATE-02"], 2) == 527.12

    # 2. All 9 facilities with candidates must have reachable nearest nodes
    nodes_path = PROCESSED_DIR / "graph" / "planarized" / "planarized-nodes.geojson"
    with open(nodes_path, encoding="utf-8") as f:
        nodes = json.load(f)["features"]

    cand_path = OUTPUT_DIR / "building-access-candidates.geojson"
    with open(cand_path, encoding="utf-8") as f:
        cands = json.load(f)["features"]

    expected_reachable_facilities = {
        "CHARUSAT-LOC-ADMIN",
        "CHARUSAT-LOC-DEPSTAR",
        "CHARUSAT-LOC-CSPIT-BLDG1",
        "CHARUSAT-LOC-RPCP",
        "CHARUSAT-LOC-IIIM",
        "CHARUSAT-LOC-CMPICA",
        "CHARUSAT-LOC-ARIP",
        "CHARUSAT-LOC-MTIN",
        "CHARUSAT-LOC-GIRLS-HOSTEL",
    }

    found_reachable_facilities = set()
    for c in cands:
        p = c["properties"]
        if p["verificationStatus"] == "UNVERIFIED_CANDIDATE":
            fid = p["facilityId"]
            # Find closest planar node
            cx, cy = c["geometry"]["coordinates"]
            c_pt = project_geom(Point(cx, cy))
            closest_n = min(nodes, key=lambda n: c_pt.distance(project_geom(Point(n["geometry"]["coordinates"]))))
            nid = closest_n["properties"]["nodeId"]
            if nid in dist:
                found_reachable_facilities.add(fid)

    assert found_reachable_facilities == expected_reachable_facilities


def test_independent_review_deliverable():
    """Verify independent review document exists and contains required technical sections."""
    path = OUTPUT_DIR / "independent-review.md"
    assert path.exists()
    content = path.read_text(encoding="utf-8")

    assert "# CampusNav — Zero-Physical-Survey GIS Strategy: Independent Review & Audit Verification" in content
    assert "AUDIT-FINDING-01" in content
    assert "AUDIT-FINDING-02" in content
    assert "AUDIT-FINDING-03" in content
    assert "AUDIT-FINDING-04" in content
    assert "AUDIT-FINDING-05" in content
    assert "AUDIT-FINDING-06" in content
