"""
CampusNav — CHARUSAT GIS (Routing Engine Types & Data Models)
Phase 3C routing graph and A* data definitions.
"""

from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Dict, List, Optional, Tuple


class NodeType(str, Enum):
    ENDPOINT = "ENDPOINT"
    INTERSECTION = "INTERSECTION"
    GATE = "GATE"


class RoutingStatus(str, Enum):
    ROUTE_FOUND = "ROUTE_FOUND"
    NO_ROUTE = "NO_ROUTE"
    INVALID_ORIGIN = "INVALID_ORIGIN"
    INVALID_DESTINATION = "INVALID_DESTINATION"
    COMPONENT_MISMATCH = "COMPONENT_MISMATCH"


class RoutingProfile(str, Enum):
    DEFAULT = "DEFAULT"                  # Standard pedestrian profile; permits unverified CAD with warning flag
    VERIFIED_ONLY = "VERIFIED_ONLY"      # Strictly requires surveyed/verified pedestrian paths
    ACCESSIBLE = "ACCESSIBLE"            # Strictly requires verified wheelchair-accessible paths (UNKNOWN rejected)


@dataclass(frozen=True)
class GraphNode:
    nodeId: str
    coordinates: Tuple[float, float]     # (longitude, latitude) in WGS84
    componentId: int
    nodeType: str                        # "ENDPOINT", "INTERSECTION", "GATE"
    degree: int = 0
    gateId: Optional[str] = None
    gateName: Optional[str] = None


@dataclass(frozen=True)
class GraphEdge:
    edgeId: str
    fromNode: str
    toNode: str
    distanceMeters: float
    geometry: Dict[str, Any]             # GeoJSON LineString geometry
    source: str
    sourceId: str
    authority: str
    verificationStatus: str              # "VERIFIED" or "OFFICIAL_UNVERIFIED"
    accessibility: str                  # "UNKNOWN", "ACCESSIBLE", "INACCESSIBLE"
    componentId: int


@dataclass
class RoutingResult:
    status: RoutingStatus
    originNodeId: str
    destinationNodeId: str
    nodePath: List[str] = field(default_factory=list)
    edgePath: List[str] = field(default_factory=list)
    geometry: Optional[Dict[str, Any]] = None
    distanceMeters: float = 0.0
    visitedNodeCount: int = 0
    unverifiedCadUsed: bool = False
    metadata: Dict[str, Any] = field(default_factory=dict)
