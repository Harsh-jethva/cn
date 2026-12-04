"""
CampusNav — CHARUSAT GIS (Planar Graph Implementation)
Provides the validated in-memory topological graph representation for A* traversal.
"""

import json
from collections import defaultdict
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

from .types import GraphEdge, GraphNode, NodeType


class EdgeValidationError(Exception):
    """Raised when an edge violates topological or geometrical validation rules."""
    pass


class PlanarGraph:
    def __init__(self):
        self._nodes: Dict[str, GraphNode] = {}
        self._edges: Dict[str, GraphEdge] = {}
        # Adjacency: nodeId -> list of (neighborNodeId, edgeId, isForward)
        self._adjacency: Dict[str, List[Tuple[str, str, bool]]] = defaultdict(list)
        self._components: Dict[int, Set[str]] = defaultdict(set)

    @classmethod
    def from_geojson_files(cls, nodes_geojson_path: Path, edges_geojson_path: Path) -> "PlanarGraph":
        """Loads and validates a graph from GeoJSON node and edge files."""
        with open(nodes_geojson_path, "r", encoding="utf-8") as f:
            nodes_fc = json.load(f)
        with open(edges_geojson_path, "r", encoding="utf-8") as f:
            edges_fc = json.load(f)
        return cls.from_features(nodes_fc["features"], edges_fc["features"])

    @classmethod
    def from_features(cls, node_features: List[Dict[str, Any]], edge_features: List[Dict[str, Any]]) -> "PlanarGraph":
        """Constructs and validates a graph from feature lists."""
        graph = cls()

        # 1. Register Nodes
        for nf in node_features:
            props = nf.get("properties", {})
            geom = nf.get("geometry", {})
            coords = geom.get("coordinates")
            if not coords or len(coords) < 2:
                raise EdgeValidationError(f"Malformed node geometry for feature: {props}")

            nid = props["nodeId"]
            comp_id = int(props.get("componentId", 1))
            ntype = props.get("nodeType", "INTERSECTION")

            node = GraphNode(
                nodeId=nid,
                coordinates=(float(coords[0]), float(coords[1])),
                componentId=comp_id,
                nodeType=ntype,
                degree=int(props.get("degree", 0)),
                gateId=props.get("gateId"),
                gateName=props.get("gateName")
            )
            graph._nodes[nid] = node
            graph._components[comp_id].add(nid)

        # 2. Register and Validate Edges (Part 5 Validation)
        for ef in edge_features:
            props = ef.get("properties", {})
            geom = ef.get("geometry", {})
            coords = geom.get("coordinates")

            eid = props.get("edgeId")
            if not eid:
                raise EdgeValidationError("Edge missing 'edgeId' property")

            from_n = props.get("fromNode")
            to_n = props.get("toNode")

            if not from_n or from_n not in graph._nodes:
                raise EdgeValidationError(f"Edge '{eid}' has invalid or missing fromNode: '{from_n}'")
            if not to_n or to_n not in graph._nodes:
                raise EdgeValidationError(f"Edge '{eid}' has invalid or missing toNode: '{to_n}'")

            dist = float(props.get("distanceMeters", 0.0))
            if dist <= 0.0:
                raise EdgeValidationError(f"Edge '{eid}' distance must be positive, found: {dist}")

            if not coords or len(coords) < 2:
                raise EdgeValidationError(f"Edge '{eid}' geometry must contain at least 2 coordinate pairs")

            comp_id = int(props.get("componentId", 1))

            edge = GraphEdge(
                edgeId=eid,
                fromNode=from_n,
                toNode=to_n,
                distanceMeters=dist,
                geometry=geom,
                source=props.get("source", "UNKNOWN"),
                sourceId=props.get("sourceId", eid),
                authority=props.get("authority", "SECONDARY"),
                verificationStatus=props.get("verificationStatus", "VERIFIED"),
                accessibility=props.get("accessibility", "UNKNOWN"),
                componentId=comp_id
            )
            graph._edges[eid] = edge

            # Pedestrian graph is undirected: pedestrian can traverse in either direction
            graph._adjacency[from_n].append((to_n, eid, True))
            graph._adjacency[to_n].append((from_n, eid, False))

        return graph

    def get_node(self, node_id: str) -> Optional[GraphNode]:
        return self._nodes.get(node_id)

    def get_edge(self, edge_id: str) -> Optional[GraphEdge]:
        return self._edges.get(edge_id)

    def has_node(self, node_id: str) -> bool:
        return node_id in self._nodes

    def has_edge(self, edge_id: str) -> bool:
        return edge_id in self._edges

    @property
    def node_count(self) -> int:
        return len(self._nodes)

    @property
    def edge_count(self) -> int:
        return len(self._edges)

    @property
    def node_ids(self) -> List[str]:
        return list(self._nodes.keys())

    @property
    def edge_ids(self) -> List[str]:
        return list(self._edges.keys())

    def get_neighbors(self, node_id: str) -> List[Tuple[str, str, bool]]:
        """Returns list of (neighborNodeId, edgeId, isForward)."""
        return self._adjacency.get(node_id, [])

    def get_component_nodes(self, component_id: int) -> Set[str]:
        return self._components.get(component_id, set())
