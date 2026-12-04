#!/usr/bin/env python3
"""
CampusNav — CHARUSAT GIS (A* Routing Engine Deterministic Test Suite)
Phase 3C unit and integration tests covering all 17 required scenarios.
"""

import json
import math
import sys
import unittest
from pathlib import Path

# Add src to python path
SRC_DIR = Path(__file__).resolve().parent.parent / "src"
sys.path.insert(0, str(SRC_DIR))

from routing import (
    AStarRouter,
    EdgeValidationError,
    GraphEdge,
    GraphNode,
    NodeType,
    PlanarGraph,
    RoutingProfile,
    RoutingStatus,
    haversine_distance,
)

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"


class TestAStarRoutingEngine(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        fixture_path = FIXTURES_DIR / "synthetic_graph.json"
        with open(fixture_path, "r", encoding="utf-8") as f:
            cls.fixture = json.load(f)
        cls.graph = PlanarGraph.from_features(
            [{"properties": n, "geometry": {"type": "Point", "coordinates": n["coordinates"]}} for n in cls.fixture["nodes"]],
            [{"properties": e, "geometry": e["geometry"]} for e in cls.fixture["edges"]]
        )
        cls.router = AStarRouter(cls.graph)

    # 1. Straight connected route
    def test_01_straight_connected_route(self):
        res = self.router.find_route("TEST-NODE-01", "TEST-NODE-02")
        self.assertEqual(res.status, RoutingStatus.ROUTE_FOUND)
        self.assertEqual(res.nodePath, ["TEST-NODE-01", "TEST-NODE-02"])
        self.assertEqual(res.edgePath, ["TEST-EDGE-01"])
        self.assertAlmostEqual(res.distanceMeters, 51.42, places=2)

    # 2. Multi-edge route
    def test_02_multi_edge_route(self):
        res = self.router.find_route("TEST-NODE-01", "TEST-NODE-04")
        self.assertEqual(res.status, RoutingStatus.ROUTE_FOUND)
        self.assertEqual(res.nodePath, ["TEST-NODE-01", "TEST-NODE-02", "TEST-NODE-04"])
        self.assertEqual(res.edgePath, ["TEST-EDGE-01", "TEST-EDGE-02-SHORT"])
        self.assertAlmostEqual(res.distanceMeters, 102.84, places=2)

    # 3. Alternative paths existence
    def test_03_alternative_paths_exist(self):
        # Two alternative routes connect TEST-NODE-02 to TEST-NODE-04:
        # Path A: TEST-EDGE-02-SHORT (51.42m)
        # Path B: TEST-EDGE-03-LONG-A + TEST-EDGE-04-LONG-B (88.54m + 102.39m = 190.93m)
        neighbors_02 = [nbr for nbr, eid, _ in self.graph.get_neighbors("TEST-NODE-02")]
        self.assertIn("TEST-NODE-04", neighbors_02)
        self.assertIn("TEST-NODE-03", neighbors_02)

    # 4. Shortest-distance selection
    def test_04_shortest_distance_selection(self):
        res = self.router.find_route("TEST-NODE-02", "TEST-NODE-04")
        self.assertEqual(res.status, RoutingStatus.ROUTE_FOUND)
        self.assertEqual(res.nodePath, ["TEST-NODE-02", "TEST-NODE-04"])
        self.assertEqual(res.edgePath, ["TEST-EDGE-02-SHORT"])
        # Should pick the 51.42m route, not the 190.93m route
        self.assertAlmostEqual(res.distanceMeters, 51.42, places=2)
        self.assertLess(res.distanceMeters, 190.0)

    # 5. Haversine heuristic admissibility
    def test_05_haversine_admissibility(self):
        # For every pair of nodes in Component 1, h(u, v) <= true_graph_distance(u, v)
        node_ids = ["TEST-NODE-01", "TEST-NODE-02", "TEST-NODE-03", "TEST-NODE-04", "TEST-NODE-05"]
        for u in node_ids:
            for v in node_ids:
                if u != v:
                    u_coord = self.graph.get_node(u).coordinates
                    v_coord = self.graph.get_node(v).coordinates
                    h_val = haversine_distance(u_coord, v_coord)
                    route = self.router.find_route(u, v)
                    if route.status == RoutingStatus.ROUTE_FOUND:
                        self.assertLessEqual(
                            h_val,
                            route.distanceMeters + 1e-4,
                            f"Heuristic {h_val} exceeds graph distance {route.distanceMeters} between {u} and {v}"
                        )

    # 6. Unreachable destination in same component
    def test_06_unreachable_destination(self):
        # TEST-NODE-ISOLATED has componentId 1 but no edges incident to it
        res = self.router.find_route("TEST-NODE-01", "TEST-NODE-ISOLATED")
        self.assertEqual(res.status, RoutingStatus.NO_ROUTE)
        self.assertEqual(res.nodePath, [])
        self.assertEqual(res.edgePath, [])

    # 7. Different-component origin/destination
    def test_07_different_component_mismatch(self):
        # TEST-NODE-01 is Component 1, TEST-NODE-DISC-01 is Component 2
        res = self.router.find_route("TEST-NODE-01", "TEST-NODE-DISC-01")
        self.assertEqual(res.status, RoutingStatus.COMPONENT_MISMATCH)
        self.assertIn("error", res.metadata)

    # 8. Invalid origin
    def test_08_invalid_origin_node(self):
        res = self.router.find_route("NON-EXISTENT-ORIGIN", "TEST-NODE-01")
        self.assertEqual(res.status, RoutingStatus.INVALID_ORIGIN)
        self.assertIn("error", res.metadata)

    # 9. Invalid destination
    def test_09_invalid_destination_node(self):
        res = self.router.find_route("TEST-NODE-01", "NON-EXISTENT-DESTINATION")
        self.assertEqual(res.status, RoutingStatus.INVALID_DESTINATION)
        self.assertIn("error", res.metadata)

    # 10. Zero/invalid edge rejection
    def test_10_zero_or_invalid_edge_rejection(self):
        # Zero-distance edge
        bad_edge_zero = {
            "edgeId": "BAD-ZERO",
            "fromNode": "TEST-NODE-01",
            "toNode": "TEST-NODE-02",
            "distanceMeters": 0.0,
            "geometry": {"type": "LineString", "coordinates": [[0, 0], [1, 1]]}
        }
        with self.assertRaises(EdgeValidationError):
            PlanarGraph.from_features(
                [{"properties": n, "geometry": {"type": "Point", "coordinates": n["coordinates"]}} for n in self.fixture["nodes"]],
                [{"properties": bad_edge_zero, "geometry": bad_edge_zero["geometry"]}]
            )

        # Missing fromNode
        bad_edge_missing = {
            "edgeId": "BAD-MISSING",
            "fromNode": "GHOST-NODE",
            "toNode": "TEST-NODE-02",
            "distanceMeters": 10.0,
            "geometry": {"type": "LineString", "coordinates": [[0, 0], [1, 1]]}
        }
        with self.assertRaises(EdgeValidationError):
            PlanarGraph.from_features(
                [{"properties": n, "geometry": {"type": "Point", "coordinates": n["coordinates"]}} for n in self.fixture["nodes"]],
                [{"properties": bad_edge_missing, "geometry": bad_edge_missing["geometry"]}]
            )

    # 11. Deterministic output
    def test_11_deterministic_output(self):
        runs = [self.router.find_route("TEST-NODE-01", "TEST-NODE-04") for _ in range(10)]
        first_route = runs[0]
        for r in runs[1:]:
            self.assertEqual(r.nodePath, first_route.nodePath)
            self.assertEqual(r.edgePath, first_route.edgePath)
            self.assertEqual(r.distanceMeters, first_route.distanceMeters)
            self.assertEqual(r.visitedNodeCount, first_route.visitedNodeCount)

    # 12. Route geometry generation
    def test_12_route_geometry_generation(self):
        res = self.router.find_route("TEST-NODE-01", "TEST-NODE-04")
        self.assertEqual(res.status, RoutingStatus.ROUTE_FOUND)
        self.assertIsNotNone(res.geometry)
        coords = res.geometry["coordinates"]
        self.assertEqual(coords[0], [72.8200000, 22.6000000])
        self.assertEqual(coords[-1], [72.8210000, 22.6000000])
        self.assertGreaterEqual(len(coords), 3)

    # 13. Correct total distance
    def test_13_correct_total_distance(self):
        res = self.router.find_route("TEST-NODE-01", "TEST-NODE-04")
        e1 = self.graph.get_edge("TEST-EDGE-01")
        e2 = self.graph.get_edge("TEST-EDGE-02-SHORT")
        expected_dist = round(e1.distanceMeters + e2.distanceMeters, 2)
        self.assertAlmostEqual(res.distanceMeters, expected_dist, places=2)

    # 14. Graph containing dead-end nodes
    def test_14_dead_end_nodes_navigation(self):
        # TEST-NODE-06 is a degree-1 dead end connected to TEST-NODE-01
        res = self.router.find_route("TEST-NODE-06", "TEST-NODE-04")
        self.assertEqual(res.status, RoutingStatus.ROUTE_FOUND)
        self.assertEqual(res.nodePath[0], "TEST-NODE-06")
        self.assertEqual(res.nodePath[1], "TEST-NODE-01")
        self.assertEqual(res.nodePath[-1], "TEST-NODE-04")

    # 15. Graph containing roundabout / loop structure
    def test_15_roundabout_loop_navigation(self):
        # Reverse path traversal TEST-NODE-04 to TEST-NODE-01
        res = self.router.find_route("TEST-NODE-04", "TEST-NODE-01")
        self.assertEqual(res.status, RoutingStatus.ROUTE_FOUND)
        self.assertEqual(res.nodePath, ["TEST-NODE-04", "TEST-NODE-02", "TEST-NODE-01"])

    # 16. Accessibility filtering behavior
    def test_16_accessibility_filtering(self):
        # Under ACCESSIBLE profile, edges with accessibility='UNKNOWN' must be rejected
        res = self.router.find_route("TEST-NODE-01", "TEST-NODE-02", profile=RoutingProfile.ACCESSIBLE)
        self.assertEqual(res.status, RoutingStatus.NO_ROUTE)
        self.assertIn("reason", res.metadata)

    # 17. CAD-unverified edge handling
    def test_17_cad_unverified_edge_handling(self):
        # Routing to TEST-NODE-CAD requires TEST-EDGE-CAD-UNVERIFIED
        # 1. Under DEFAULT profile: permitted, but unverifiedCadUsed=True
        res_default = self.router.find_route("TEST-NODE-01", "TEST-NODE-CAD", profile=RoutingProfile.DEFAULT)
        self.assertEqual(res_default.status, RoutingStatus.ROUTE_FOUND)
        self.assertTrue(res_default.unverifiedCadUsed)
        self.assertIn("unverifiedCadWarning", res_default.metadata)

        # 2. Under VERIFIED_ONLY profile: rejected, returns NO_ROUTE
        res_verified = self.router.find_route("TEST-NODE-01", "TEST-NODE-CAD", profile=RoutingProfile.VERIFIED_ONLY)
        self.assertEqual(res_verified.status, RoutingStatus.NO_ROUTE)


if __name__ == "__main__":
    unittest.main()
