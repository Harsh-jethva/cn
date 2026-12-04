"""
CampusNav — CHARUSAT GIS (A* Routing Engine)
Provides production-grade, mathematically admissible A* shortest-path finding over the planar graph.
"""

import heapq
import math
from typing import Dict, List, Optional, Set, Tuple

from .graph import PlanarGraph
from .types import GraphEdge, GraphNode, RoutingProfile, RoutingResult, RoutingStatus

# Earth semi-minor (polar) radius in meters to strictly guarantee admissibility under all spheroidal/ellipsoidal geodetic projections
EARTH_ADMISSIBLE_RADIUS_METERS = 6356752.3142


def haversine_distance(coord1: Tuple[float, float], coord2: Tuple[float, float]) -> float:
    """
    Calculates the great-circle surface distance between two (lon, lat) points in meters.
    Mathematically guaranteed to be an admissible lower bound: h(u, v) <= graph_distance(u, v).
    """
    lon1, lat1 = math.radians(coord1[0]), math.radians(coord1[1])
    lon2, lat2 = math.radians(coord2[0]), math.radians(coord2[1])

    dlon = lon2 - lon1
    dlat = lat2 - lat1

    a = math.sin(dlat / 2.0) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2.0) ** 2
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return EARTH_ADMISSIBLE_RADIUS_METERS * c


class AStarRouter:
    def __init__(self, graph: PlanarGraph):
        self.graph = graph

    def find_route(
        self,
        origin_node_id: str,
        destination_node_id: str,
        profile: RoutingProfile = RoutingProfile.DEFAULT
    ) -> RoutingResult:
        """
        Calculates the shortest walkable pedestrian route between origin and destination using A*.
        """
        # 1. Validation of Origin and Destination
        origin_node = self.graph.get_node(origin_node_id)
        if not origin_node:
            return RoutingResult(
                status=RoutingStatus.INVALID_ORIGIN,
                originNodeId=origin_node_id,
                destinationNodeId=destination_node_id,
                metadata={"error": f"Origin node '{origin_node_id}' does not exist in graph."}
            )

        destination_node = self.graph.get_node(destination_node_id)
        if not destination_node:
            return RoutingResult(
                status=RoutingStatus.INVALID_DESTINATION,
                originNodeId=origin_node_id,
                destinationNodeId=destination_node_id,
                metadata={"error": f"Destination node '{destination_node_id}' does not exist in graph."}
            )

        # 2. Trivial Identity Route
        if origin_node_id == destination_node_id:
            return RoutingResult(
                status=RoutingStatus.ROUTE_FOUND,
                originNodeId=origin_node_id,
                destinationNodeId=destination_node_id,
                nodePath=[origin_node_id],
                edgePath=[],
                geometry={"type": "LineString", "coordinates": [list(origin_node.coordinates)]},
                distanceMeters=0.0,
                visitedNodeCount=1,
                unverifiedCadUsed=False,
                metadata={"profile": profile.value, "isDirectTrivial": True}
            )

        # 3. Disconnected Component Mismatch Check
        if origin_node.componentId != destination_node.componentId:
            return RoutingResult(
                status=RoutingStatus.COMPONENT_MISMATCH,
                originNodeId=origin_node_id,
                destinationNodeId=destination_node_id,
                metadata={
                    "error": f"Origin component ({origin_node.componentId}) and destination component ({destination_node.componentId}) are topologically disconnected.",
                    "originComponent": origin_node.componentId,
                    "destinationComponent": destination_node.componentId
                }
            )

        # 4. A* Priority Queue Initialization
        # Heap entries: (f_score, tie_breaker_counter, current_node_id)
        tie_breaker = 0
        dest_coords = destination_node.coordinates
        initial_h = haversine_distance(origin_node.coordinates, dest_coords)

        # Priority Queue
        open_set: List[Tuple[float, int, str]] = []
        heapq.heappush(open_set, (initial_h, tie_breaker, origin_node_id))

        # Costs and predecessors
        g_scores: Dict[str, float] = {origin_node_id: 0.0}
        # came_from: node_id -> (predecessor_node_id, edge_id, is_forward)
        came_from: Dict[str, Tuple[str, str, bool]] = {}

        visited_nodes: Set[str] = set()
        visited_count = 0

        # 5. Graph Traversal Loop
        while open_set:
            current_f, _, current_nid = heapq.heappop(open_set)

            if current_nid in visited_nodes:
                continue

            visited_nodes.add(current_nid)
            visited_count += 1

            # Goal Check
            if current_nid == destination_node_id:
                return self._reconstruct_route(
                    origin_node_id=origin_node_id,
                    destination_node_id=destination_node_id,
                    came_from=came_from,
                    visited_count=visited_count,
                    profile=profile
                )

            current_g = g_scores[current_nid]

            # Explore neighbors
            for neighbor_nid, edge_id, is_forward in self.graph.get_neighbors(current_nid):
                edge = self.graph.get_edge(edge_id)
                if not edge:
                    continue

                # Filter by Profile
                if not self._is_edge_allowed(edge, profile):
                    continue

                tentative_g = current_g + edge.distanceMeters

                if neighbor_nid not in g_scores or tentative_g < g_scores[neighbor_nid]:
                    g_scores[neighbor_nid] = tentative_g
                    neighbor_node = self.graph.get_node(neighbor_nid)
                    h_score = haversine_distance(neighbor_node.coordinates, dest_coords)
                    f_score = tentative_g + h_score

                    came_from[neighbor_nid] = (current_nid, edge_id, is_forward)
                    tie_breaker += 1
                    heapq.heappush(open_set, (f_score, tie_breaker, neighbor_nid))

        # Destination Unreachable
        return RoutingResult(
            status=RoutingStatus.NO_ROUTE,
            originNodeId=origin_node_id,
            destinationNodeId=destination_node_id,
            visitedNodeCount=visited_count,
            metadata={"profile": profile.value, "reason": "No path exists between origin and destination under active profile."}
        )

    def _is_edge_allowed(self, edge: GraphEdge, profile: RoutingProfile) -> bool:
        """Applies strict profile filtering rules without fabricating accessibility."""
        if profile == RoutingProfile.VERIFIED_ONLY:
            return edge.verificationStatus == "VERIFIED"

        if profile == RoutingProfile.ACCESSIBLE:
            # Strictly reject UNKNOWN accessibility (anti-fabrication rule)
            return edge.accessibility == "ACCESSIBLE"

        # DEFAULT profile: accepts all verified and official unverified pedestrian geometry
        return True

    def _reconstruct_route(
        self,
        origin_node_id: str,
        destination_node_id: str,
        came_from: Dict[str, Tuple[str, str, bool]],
        visited_count: int,
        profile: RoutingProfile
    ) -> RoutingResult:
        """Reconstructs the optimal node sequence, edge sequence, distance, and LineString coordinates."""
        curr = destination_node_id
        node_path: List[str] = [curr]
        edge_path: List[str] = []
        traversed_edges: List[Tuple[GraphEdge, bool]] = []
        unverified_cad_used = False

        while curr != origin_node_id:
            pred_nid, edge_id, is_forward = came_from[curr]
            edge = self.graph.get_edge(edge_id)
            if edge.verificationStatus == "OFFICIAL_UNVERIFIED":
                unverified_cad_used = True

            edge_path.append(edge_id)
            traversed_edges.append((edge, is_forward))
            curr = pred_nid
            node_path.append(curr)

        node_path.reverse()
        edge_path.reverse()
        traversed_edges.reverse()

        # Build accurate route LineString geometry
        route_coords: List[List[float]] = []
        total_distance = 0.0

        for edge, is_forward in traversed_edges:
            total_distance += edge.distanceMeters
            edge_coords = edge.geometry.get("coordinates", [])
            coords_to_add = edge_coords if is_forward else edge_coords[::-1]

            if not route_coords:
                route_coords.extend(coords_to_add)
            else:
                # Omit duplicate junction vertex at transition
                route_coords.extend(coords_to_add[1:])

        return RoutingResult(
            status=RoutingStatus.ROUTE_FOUND,
            originNodeId=origin_node_id,
            destinationNodeId=destination_node_id,
            nodePath=node_path,
            edgePath=edge_path,
            geometry={"type": "LineString", "coordinates": route_coords},
            distanceMeters=round(total_distance, 2),
            visitedNodeCount=visited_count,
            unverifiedCadUsed=unverified_cad_used,
            metadata={
                "profile": profile.value,
                "nodeCount": len(node_path),
                "edgeCount": len(edge_path),
                "unverifiedCadWarning": "Route traverses official CAD corridors not yet surveyed on ground." if unverified_cad_used else None
            }
        )
