"""
Comprehensive audit and verification script to check the zero-survey-audit deliverables
against raw source data, planarized graph, and canonical buildings.
"""

import json
import math
import xml.etree.ElementTree as ET
from pathlib import Path
from shapely.geometry import shape, Point, LineString, Polygon
from shapely.ops import nearest_points
import pyproj

BASE_DIR = Path("tools/charusat-gis")
OUTPUT_DIR = BASE_DIR / "output" / "zero-survey-audit"
RAW_OSM = BASE_DIR / "raw" / "osm" / "charusat_raw.osm"
RAW_OSM_PATHS = BASE_DIR / "raw" / "osm" / "pedestrian_paths.geojson"
RAW_OSM_ROADS = BASE_DIR / "raw" / "osm" / "roads.geojson"
GATES_GEOJSON = BASE_DIR / "processed" / "reconciliation" / "gates.geojson"
BUILDINGS_GEOJSON = BASE_DIR / "processed" / "reconciliation" / "canonical_buildings.geojson"
PLANAR_EDGES_GEOJSON = BASE_DIR / "processed" / "graph" / "planarized" / "planarized-edges.geojson"
PLANAR_NODES_GEOJSON = BASE_DIR / "processed" / "graph" / "planarized" / "planarized-nodes.geojson"
PLANAR_COMPONENTS_JSON = BASE_DIR / "processed" / "graph" / "planarized" / "planarized-components.json"
CANDIDATES_GEOJSON = OUTPUT_DIR / "building-access-candidates.geojson"

# Transformer for EPSG:4326 -> EPSG:32643
transformer = pyproj.Transformer.from_crs("EPSG:4326", "EPSG:32643", always_xy=True)

def project_geom(geom):
    from shapely.ops import transform
    return transform(transformer.transform, geom)

def run_investigation():
    print("=" * 70)
    print("1. CHECKING GATE VERIFICATION & SOURCE RECORDS")
    print("=" * 70)

    # Parse OSM raw file for gate nodes
    tree = ET.parse(RAW_OSM)
    root = tree.getroot()

    osm_gate_nodes = {}
    for node in root.findall(".//node"):
        nid = node.get("id")
        tags = {tag.get("k"): tag.get("v") for tag in node.findall("tag")}
        if "barrier" in tags or nid in ["11365568359", "11365568360", "11365568361"]:
            osm_gate_nodes[nid] = {
                "lat": float(node.get("lat")),
                "lon": float(node.get("lon")),
                "tags": tags
            }
            print(f"OSM Node {nid}: lat={node.get('lat')}, lon={node.get('lon')}, tags={tags}")

    # Check gates.geojson
    with open(GATES_GEOJSON, encoding="utf-8") as f:
        gates_data = json.load(f)["features"]

    for g in gates_data:
        props = g["properties"]
        geom = g["geometry"]
        print(f"\nGate: {props['gateId']} - {props['name']}")
        print(f"  Coordinates: {geom['coordinates']}")
        print(f"  VerificationStatus: {props['provenance']['verificationStatus']}")
        print(f"  Source: {props['provenance']['source']}")
        print(f"  Description: {props.get('locationDescription')}")

    print("\n" + "=" * 70)
    print("2. GRAPH COMPONENTS & CONNECTIVITY CALCULATION VERIFICATION")
    print("=" * 70)
    with open(PLANAR_COMPONENTS_JSON, encoding="utf-8") as f:
        comp_json = json.load(f)
    print("Reported planarized-components.json:")
    print(f"  totalNodes: {comp_json['totalNodes']}")
    print(f"  totalEdges: {comp_json['totalEdges']}")
    print(f"  totalWalkableLengthMeters: {comp_json['totalWalkableLengthMeters']}")
    print(f"  connectedComponentsCount: {comp_json['connectedComponentsCount']}")
    print(f"  Component 1: {comp_json['componentsBreakdown'][0]}")
    print(f"  Component 2: {comp_json['componentsBreakdown'][1]}")

    # Re-calculate lengths directly from planarized-edges.geojson
    with open(PLANAR_EDGES_GEOJSON, encoding="utf-8") as f:
        edges_data = json.load(f)["features"]

    comp1_len = sum(e["properties"]["distanceMeters"] for e in edges_data if e["properties"].get("componentId") == 1)
    comp2_len = sum(e["properties"]["distanceMeters"] for e in edges_data if e["properties"].get("componentId") == 2)
    total_len = sum(e["properties"]["distanceMeters"] for e in edges_data)
    print(f"\nRecalculated edge lengths:")
    print(f"  Component 1 sum: {comp1_len:.2f} m ({comp1_len/total_len*100:.2f}%)")
    print(f"  Component 2 sum: {comp2_len:.2f} m ({comp2_len/total_len*100:.2f}%)")
    print(f"  Total sum: {total_len:.2f} m")

    # Check node counts per component
    with open(PLANAR_NODES_GEOJSON, encoding="utf-8") as f:
        nodes_data = json.load(f)["features"]

    comp1_nodes = {n["properties"]["nodeId"] for n in nodes_data if n["properties"].get("componentId") == 1}
    comp2_nodes = {n["properties"]["nodeId"] for n in nodes_data if n["properties"].get("componentId") == 2}
    print(f"Recalculated node counts:")
    print(f"  Component 1 nodes: {len(comp1_nodes)}")
    print(f"  Component 2 nodes: {len(comp2_nodes)}")
    print(f"  Total nodes: {len(nodes_data)}")

    # Check where GATE-01 and GATE-02 attach to the graph
    print("\nGate attachment to planar nodes:")
    gate_nodes = {}
    for g in gates_data:
        gid = g["properties"]["gateId"]
        gx, gy = g["geometry"]["coordinates"]
        g_geom = project_geom(Point(gx, gy))
        # Find nearest planar node
        closest_n = None
        min_d = float("inf")
        for n in nodes_data:
            nid = n["properties"]["nodeId"]
            nx, ny = n["geometry"]["coordinates"]
            n_geom = project_geom(Point(nx, ny))
            d = g_geom.distance(n_geom)
            if d < min_d:
                min_d = d
                closest_n = n
        gate_nodes[gid] = (closest_n["properties"]["nodeId"], min_d, closest_n["properties"].get("componentId"))
        print(f"  {gid}: nearest planar node is {closest_n['properties']['nodeId']} at distance {min_d:.2f}m (Component {closest_n['properties'].get('componentId')})")

    print("\n" + "=" * 70)
    print("3. VERIFY ALL 31 CANDIDATES & TRACEABLE SOURCE EVIDENCE")
    print("=" * 70)
    with open(CANDIDATES_GEOJSON, encoding="utf-8") as f:
        cand_fc = json.load(f)

    features = cand_fc["features"]
    print(f"Total candidate features: {len(features)}")

    # Load canonical buildings for distance recalculation
    with open(BUILDINGS_GEOJSON, encoding="utf-8") as f:
        bldg_fc = json.load(f)
    buildings = {b["properties"]["canonicalLocationId"]: project_geom(shape(b["geometry"])) for b in bldg_fc["features"]}

    # Project edges for path distance recalculation
    projected_edges = [(e["properties"]["edgeId"], project_geom(shape(e["geometry"]))) for e in edges_data]

    status_counts = {}
    discrepancies = []

    for feat in features:
        props = feat["properties"]
        cid = props["candidateId"]
        fid = props["facilityId"]
        status = props["verificationStatus"]
        status_counts[status] = status_counts.get(status, 0) + 1

        geom = feat.get("geometry")
        if geom is not None and geom.get("coordinates") is not None:
            cx, cy = geom["coordinates"]
            cand_pt = project_geom(Point(cx, cy))

            # Recalculate distance to facility building polygon
            bldg_poly = buildings.get(fid)
            calc_bldg_dist = None
            if bldg_poly is not None:
                calc_bldg_dist = cand_pt.distance(bldg_poly)

            # Recalculate distance to nearest walkable edge
            min_edge_dist = float("inf")
            nearest_edge_id = None
            for eid, edge_geom in projected_edges:
                ed = cand_pt.distance(edge_geom)
                if ed < min_edge_dist:
                    min_edge_dist = ed
                    nearest_edge_id = eid

            rec_bldg_dist = props.get("buildingFootprintDistanceMeters")
            rec_edge_dist = props.get("nearestWalkablePathDistanceMeters")

            # Compare
            bldg_diff = abs(calc_bldg_dist - rec_bldg_dist) if (calc_bldg_dist is not None and rec_bldg_dist is not None) else 0.0
            edge_diff = abs(min_edge_dist - rec_edge_dist) if (rec_edge_dist is not None) else 0.0

            if bldg_diff > 0.5 or edge_diff > 0.5:
                discrepancies.append({
                    "candidateId": cid,
                    "facilityId": fid,
                    "reportedBldgDist": rec_bldg_dist,
                    "calcBldgDist": round(calc_bldg_dist, 2) if calc_bldg_dist else None,
                    "reportedEdgeDist": rec_edge_dist,
                    "calcEdgeDist": round(min_edge_dist, 2),
                    "reportedEdgeId": props.get("nearestWalkableEdgeId"),
                    "calcEdgeId": nearest_edge_id
                })
        else:
            # NO_EVIDENCE feature
            pass

    print(f"Candidate statuses: {status_counts}")
    print(f"Number of distance discrepancies (> 0.5m): {len(discrepancies)}")

    print("\nDetailed list of all 18 spatial candidates:")
    for feat in features:
        p = feat["properties"]
        if p["verificationStatus"] == "UNVERIFIED_CANDIDATE":
            cid = p["candidateId"]
            fid = p["facilityId"]
            b_dist = p["buildingFootprintDistanceMeters"]
            e_dist = p["nearestWalkablePathDistanceMeters"]
            src_type = "OSM" if "OSM" in cid else "CAD"
            print(f"  {cid:36} | {fid:25} | bldg: {b_dist:6.2f}m | edge: {e_dist:4.1f}m | {src_type}")

    print("\n" + "=" * 70)
    print("4. GRAPH REACHABILITY ANALYSIS FROM CAMPUS GATES")
    print("=" * 70)
    # Build adjacency graph of Component 1
    import heapq
    adj = {}
    edge_weights = {}
    for e in edges_data:
        p = e["properties"]
        u = p["fromNode"]
        v = p["toNode"]
        w = p["distanceMeters"]
        adj.setdefault(u, []).append((v, w))
        adj.setdefault(v, []).append((u, w))

    def dijkstra(start_node):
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
        return dist

    gate1_node = gate_nodes["GATE-01"][0]
    gate2_node = gate_nodes["GATE-02"][0]

    dist_from_g1 = dijkstra(gate1_node)
    dist_from_g2 = dijkstra(gate2_node)

    print(f"GATE-01 ({gate1_node}) reachable nodes count: {len(dist_from_g1)}")
    print(f"GATE-02 ({gate2_node}) reachable nodes count: {len(dist_from_g2)}")
    if gate2_node in dist_from_g1:
        print(f"Distance between GATE-01 and GATE-02: {dist_from_g1[gate2_node]:.2f} m")
    else:
        print("GATE-01 and GATE-02 are NOT connected!")

    # Check which facilities are reachable
    # A facility is reachable if at least one candidate node is connected to the same component as the gate
    # Map candidates to nearest planar node
    cand_nodes = {}
    for feat in features:
        props = feat["properties"]
        fid = props["facilityId"]
        geom = feat.get("geometry")
        if geom and geom.get("coordinates"):
            cx, cy = geom["coordinates"]
            c_pt = project_geom(Point(cx, cy))
            closest_n = None
            min_d = float("inf")
            for n in nodes_data:
                nid = n["properties"]["nodeId"]
                nx, ny = n["geometry"]["coordinates"]
                n_pt = project_geom(Point(nx, ny))
                d = c_pt.distance(n_pt)
                if d < min_d:
                    min_d = d
                    closest_n = nid
            cand_nodes.setdefault(fid, []).append((props["candidateId"], closest_n, min_d))

    print("\nFacility reachability from GATE-01 / GATE-02:")
    all_facilities = sorted(list(buildings.keys()))
    for fid in all_facilities:
        if fid in cand_nodes:
            cands = cand_nodes[fid]
            # check reachability
            reachable_from_g1 = any(cn in dist_from_g1 for _, cn, _ in cands)
            min_dist_g1 = min((dist_from_g1[cn] + d for _, cn, d in cands if cn in dist_from_g1), default=None)
            print(f"  {fid}: REACHABLE ({len(cands)} candidates) - Min dist from GATE-01: {min_dist_g1:.1f}m" if min_dist_g1 is not None else f"  {fid}: UNREACHABLE")
        else:
            print(f"  {fid}: NO CANDIDATE (No walkable approach)")

run_investigation()
