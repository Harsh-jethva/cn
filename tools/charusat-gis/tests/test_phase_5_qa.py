"""
CampusNav Phase 5 — Zero-Survey GIS Production-Readiness QA Test Suite.
Verifies routing continuity, node membership, component isolation, CRS validity,
edge lengths, gate policies, spatial roles, wheelchair unverified flags, and determinism.
"""

import json
import sys
import warnings
from pathlib import Path
import pytest
from shapely.geometry import shape, Point
import pyproj

warnings.filterwarnings("ignore", category=DeprecationWarning)

BASE_DIR = Path(__file__).resolve().parent.parent
OUTPUT_DIR = BASE_DIR / "output" / "zero-survey-audit"
PROCESSED_DIR = BASE_DIR / "processed"
SRC_DIR = BASE_DIR / "src"

sys.path.insert(0, str(SRC_DIR))

from routing import (
    AStarRouter,
    PlanarGraph,
    RoutingProfile,
    RoutingStatus,
)

transformer = pyproj.Transformer.from_crs("EPSG:4326", "EPSG:32643", always_xy=True)

def project_geom(geom):
    from shapely.ops import transform
    return transform(transformer.transform, geom)

@pytest.fixture(scope="module")
def campus_router():
    nodes_file = PROCESSED_DIR / "graph" / "planarized" / "planarized-nodes.geojson"
    edges_file = PROCESSED_DIR / "graph" / "planarized" / "planarized-edges.geojson"
    graph = PlanarGraph.from_geojson_files(nodes_file, edges_file)
    return AStarRouter(graph)


def test_route_continuity_between_consecutive_edges(campus_router):
    """Routing Quality 1: Adjacent edges in a computed route must share a connecting node."""
    # Route from GATE-01 to CMPICA junction
    result = campus_router.find_route("PLANAR-NODE-GATE-01", "PLANAR-NODE-0031", RoutingProfile.DEFAULT)
    assert result.status == RoutingStatus.ROUTE_FOUND
    assert len(result.nodePath) > 1
    assert len(result.edgePath) >= 1

    # In a continuous route, adjacent nodes must be connected by edges in the graph
    graph = campus_router.graph
    for i in range(len(result.nodePath) - 1):
        u = result.nodePath[i]
        v = result.nodePath[i + 1]
        neighbors = graph.get_neighbors(u)
        assert any(neighbor_nid == v for neighbor_nid, _, _ in neighbors), f"Discontinuity between {u} and {v}"


def test_source_and_destination_node_membership(campus_router):
    """Routing Quality 2: Router must reject non-existent origin/destination nodes gracefully."""
    # Invalid origin
    res_inv_orig = campus_router.find_route("INVALID-ORIGIN-NODE", "PLANAR-NODE-GATE-01", RoutingProfile.DEFAULT)
    assert res_inv_orig.status == RoutingStatus.INVALID_ORIGIN

    # Invalid destination
    res_inv_dest = campus_router.find_route("PLANAR-NODE-GATE-01", "INVALID-DEST-NODE", RoutingProfile.DEFAULT)
    assert res_inv_dest.status == RoutingStatus.INVALID_DESTINATION


def test_disconnected_components_and_unreachable_facilities(campus_router):
    """Routing Quality 3: Router must reject cross-component queries between Component 1 and 2."""
    # PLANAR-NODE-0072 is on Component 2 (ROAD-OSM-922536943)
    result = campus_router.find_route("PLANAR-NODE-GATE-01", "PLANAR-NODE-0072", RoutingProfile.DEFAULT)
    assert result.status in [RoutingStatus.COMPONENT_MISMATCH, RoutingStatus.NO_ROUTE]


def test_valid_geometry_and_crs():
    """Routing Quality 4: Verify coordinates are within AOI and geometries are valid."""
    nodes_file = PROCESSED_DIR / "graph" / "planarized" / "planarized-nodes.geojson"
    with open(nodes_file, encoding="utf-8") as f:
        nodes = json.load(f)["features"]

    for n in nodes:
        lon, lat = n["geometry"]["coordinates"]
        assert 72.815 <= lon <= 72.8315, f"Node {n['properties']['nodeId']} lon out of bounds"
        assert 22.596 <= lat <= 22.6095, f"Node {n['properties']['nodeId']} lat out of bounds"

    edges_file = PROCESSED_DIR / "graph" / "planarized" / "planarized-edges.geojson"
    with open(edges_file, encoding="utf-8") as f:
        edges = json.load(f)["features"]

    for e in edges:
        geom = shape(e["geometry"])
        assert geom.is_valid, f"Edge {e['properties']['edgeId']} geometry invalid"
        assert geom.geom_type == "LineString"
        assert len(geom.coords) >= 2

    bldgs_file = PROCESSED_DIR / "reconciliation" / "canonical_buildings.geojson"
    with open(bldgs_file, encoding="utf-8") as f:
        bldgs = json.load(f)["features"]

    for b in bldgs:
        geom = shape(b["geometry"])
        assert geom.is_valid, f"Building {b['properties']['canonicalLocationId']} invalid"
        assert geom.geom_type in ["Polygon", "MultiPolygon"]


def test_edge_lengths_and_route_distances(campus_router):
    """Routing Quality 5: Projected edge lengths must match attributes within 0.1m, and route distance equals sum."""
    edges_file = PROCESSED_DIR / "graph" / "planarized" / "planarized-edges.geojson"
    with open(edges_file, encoding="utf-8") as f:
        edges = json.load(f)["features"]

    for e in edges:
        geom_proj = project_geom(shape(e["geometry"]))
        calc_len = geom_proj.length
        rec_len = e["properties"]["distanceMeters"]
        assert abs(calc_len - rec_len) < 0.1, f"Mismatch in edge {e['properties']['edgeId']}: calc={calc_len}, rec={rec_len}"

    # Verify route distance equals sum of traversed edges
    result = campus_router.find_route("PLANAR-NODE-GATE-01", "PLANAR-NODE-GATE-02", RoutingProfile.DEFAULT)
    assert result.status == RoutingStatus.ROUTE_FOUND
    edge_sum = sum(campus_router.graph.get_edge(eid).distanceMeters for eid in result.edgePath)
    assert abs(result.distanceMeters - edge_sum) < 0.01
    assert round(result.distanceMeters, 2) == 527.12


def test_gate_classification_and_public_entry_policy():
    """Routing Quality 6: GATE-02 must be an internal service gate, NEVER the default public entry."""
    gates_file = PROCESSED_DIR / "reconciliation" / "gates.geojson"
    with open(gates_file, encoding="utf-8") as f:
        gates = {g["properties"]["gateId"]: g["properties"] for g in json.load(f)["features"]}

    # GATE-01 must be the main public entrance
    assert gates["GATE-01"]["type"] == "main_campus_entrance"
    assert gates["GATE-01"]["access"] == "pedestrian_and_vehicular"

    # GATE-02 must be an internal service gate
    assert gates["GATE-02"]["type"] == "service_gate"
    assert gates["GATE-02"]["access"] == "authorized_service_vehicles"

    # In capability registry, public ingress gate is strictly GATE-01
    reg_file = OUTPUT_DIR / "facility-capability-registry.json"
    with open(reg_file, encoding="utf-8") as f:
        reg = json.load(f)

    for fac in reg["facilities"]:
        if fac["capabilityStatus"] in ["REACHABLE_APPROACH", "REACHABLE_OUTER_WAYPOINT"]:
            assert fac["publicIngressGate"] == "GATE-01"
            assert fac["internalServiceGate"] == "GATE-02"
        else:
            assert fac["publicIngressGate"] is None


def test_candidate_spatial_roles_and_unverified_status():
    """Routing Quality 7: Verify spatial roles, unverified door status, and unknown accessibility."""
    reg_file = OUTPUT_DIR / "facility-capability-registry.json"
    with open(reg_file, encoding="utf-8") as f:
        reg = json.load(f)

    meta = reg["registryMetadata"]
    assert meta["totalCanonicalFacilities"] == 22
    assert meta["reachableApproachCount"] == 8
    assert meta["reachableOuterWaypointCount"] == 1
    assert meta["blockedCount"] == 13
    assert meta["doorToDoorAuthorizedCount"] == 0
    assert meta["wheelchairAccessibleCount"] == 0

    for fac in reg["facilities"]:
        assert fac["doorToDoorAuthorization"] is False
        assert fac["wheelchairAccessibility"] == "UNKNOWN"

        status = fac["capabilityStatus"]
        if status == "REACHABLE_APPROACH":
            assert fac["allowedNavigationModes"] == ["OUTDOOR_APPROACH_GUIDANCE"]
            assert fac["primaryAccessPoint"]["spatialRole"] == "FACILITY_APPROACH_CANDIDATE"
        elif status == "REACHABLE_OUTER_WAYPOINT":
            assert fac["allowedNavigationModes"] == ["ZONAL_PROMENADE_WAYPOINT_GUIDANCE"]
            assert fac["facilityId"] == "CHARUSAT-LOC-IIIM"
            assert fac["primaryAccessPoint"]["spatialRole"] == "OUTER_PROMENADE_WAYPOINT"
            assert fac["primaryAccessPoint"]["distanceToBuildingFacadeMeters"] == 118.75
        elif status == "BLOCKED_NO_TRACEABLE_PATH":
            assert fac["allowedNavigationModes"] == []
            assert fac["primaryAccessPoint"]["spatialRole"] == "NO_EVIDENCE"
            assert fac["primaryAccessPoint"]["coordinates"] is None


def test_deterministic_results_for_repeated_queries(campus_router):
    """Routing Quality 8: Repeated queries must produce byte-for-byte identical routes."""
    test_pairs = [
        ("PLANAR-NODE-GATE-01", "PLANAR-NODE-GATE-02"),
        ("PLANAR-NODE-GATE-01", "PLANAR-NODE-0031"),
        ("PLANAR-NODE-GATE-01", "PLANAR-NODE-0043"),
        ("PLANAR-NODE-GATE-02", "PLANAR-NODE-0058"),
    ]

    for orig, dest in test_pairs:
        first_res = campus_router.find_route(orig, dest, RoutingProfile.DEFAULT)
        assert first_res.status == RoutingStatus.ROUTE_FOUND

        for _ in range(10):
            res = campus_router.find_route(orig, dest, RoutingProfile.DEFAULT)
            assert res.status == first_res.status
            assert res.distanceMeters == first_res.distanceMeters
            assert res.nodePath == first_res.nodePath
            assert res.edgePath == first_res.edgePath


def test_phase_5_deliverables_exist():
    """Verify Phase 5 QA deliverables exist and have valid structure."""
    report_file = OUTPUT_DIR / "phase-5-qa-report.md"
    assert report_file.exists()
    content = report_file.read_text(encoding="utf-8")
    assert "# CampusNav Phase 5 — Zero-Survey GIS Production-Readiness QA Report" in content
    assert "Tri-Partite Triangulation" in content
    assert "Routing-Quality QA Audits & Verified Invariants" in content
    assert "facility-capability-registry.json" in content
