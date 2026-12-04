# CHARUSAT Spatial Pathfinder & Navigation Core Specification

> [!IMPORTANT]
> **Phase 3 Hardened Specification**: This document establishes the spatial data models, A* heuristic admissibility invariants, data provenance rules, and future CHARUSAT data ingestion protocols.

---

## 1. Overview

The CampusNav Spatial Pathfinder engine provides deterministic, route-cost-based outdoor pedestrian navigation for the CHARUSAT Campus. It enforces data provenance, entrance selection based on shortest pedestrian graph cost, and strict accessibility constraints with zero silent fallbacks to inaccessible routes.

---

## 2. Spatial Data & Provenance Model

The spatial model decouples campus entities into distinct interfaces to prevent collapsing features into a single coordinate record.

### Entity Types

1. **Building Location (`BuildingLocation`)**:
   - Centroid & polygon footprint geometry (`GeoJSONPointCoordinates`).
   - List of exterior entrance IDs (`exteriorEntranceIds`).
   - Textual arrival guidance for rooms/floors (`textualGuidance`).
2. **Exterior Entrance (`ExteriorEntrance`)**:
   - Exact 2D GeoJSON Point coordinates terminating outdoor navigation.
   - Accessibility flags (`isPedestrianAccessible`, `isAccessibilityCompatible`).
   - Linked `buildingId`.
3. **Destination Waypoint (`DestinationWaypoint`)**:
   - Navigation target container combining building ID, selected entrance ID, entrance coordinates, room number, and floor text.
4. **Pedestrian Graph Node (`PedestrianNode`)**:
   - Routable node in the pedestrian network (`GeoJSONPointCoordinates`).
   - List of connected edge IDs.
   - Optional association to exterior entrances (`associatedEntranceId`).
5. **Pedestrian Graph Edge (`PedestrianEdge`)**:
   - Walkable footpath connection between `startNodeId` and `endNodeId`.
   - Explicit `distanceMeters`, `isAccessible`, and `surfaceType`.

### Data Provenance & Verification Rules

Every spatial record mandates provenance attributes:

- `source`: string tracking dataset origin (`CHARUSAT_OFFICIAL_SURVEY`, `SYNTHETIC_TEST_FIXTURE`, `OSM_VERIFIED_EXPORT`).
- `sourceReference`: required survey document ID, CAD layer name, or test fixture reference.
- `verificationStatus`: `VERIFIED`, `PENDING`, `UNVERIFIED`, or `DEPRECATED`.
- **Strict Data Safety Boundary**:
  - Unverified locations (`UNVERIFIED` status) or deprecated elements (`DEPRECATED` status) are strictly rejected for production route generation (`UNVERIFIED_DATA_REJECTED`).
  - Synthetic test fixtures are explicitly tagged with `source: 'SYNTHETIC_TEST_FIXTURE'` and isolated to automated unit/integration test suites.
  - Production database seed directories (`data/campus`, `data/seeds`) contain **zero fabricated coordinates**.
  - No location can be marked `VERIFIED` without explicit `source` and `sourceReference` metadata.

---

## 3. A* Pathfinder & Heuristic Admissibility Invariant

### Heuristic Function & Admissibility Invariant

The pathfinder computes candidate node heuristic values using straight-line geographic distance:
$$h(n) = \text{haversineDistanceMeters}(n.\text{coordinates}, \text{goal}.\text{coordinates})$$

#### Mathematical Invariant for Admissibility

For A* to remain provably admissible ($h(n) \le h^_(n)$ for all nodes $n$), the heuristic must never overestimate the true shortest path cost $h^_(n)$ to the goal.

In geographic pedestrian networks, straight-line distance $d_{\text{haversine}}(u, v)$ is the physical lower bound for any real walk path between $u$ and $v$. To preserve admissibility across all graph edges:

$$\text{edge.distanceMeters} \ge \text{haversineDistanceMeters}(u.\text{coordinates}, v.\text{coordinates})$$

#### Mathematical Proof of Admissibility & Consistency (Triangle Inequality)

1. **Heuristic Definition**:
   $$h(u) = \text{haversineDistanceMeters}(u.\text{coordinates}, \text{goal}.\text{coordinates})$$

2. **Triangle Inequality**:
   By the fundamental triangle inequality in metric spaces (and on the spherical Earth surface):
   $$\text{haversineDistanceMeters}(u, \text{goal}) \le \text{haversineDistanceMeters}(u, v) + \text{haversineDistanceMeters}(v, \text{goal})$$

3. **Consistency (Monotonicity)**:
   Rearranging the triangle inequality gives:
   $$h(u) - h(v) \le \text{haversineDistanceMeters}(u, v)$$
   Since the runtime invariant enforces $c(u, v) = \text{edge.distanceMeters} \ge \text{haversineDistanceMeters}(u, v)$, we have:
   $$h(u) - h(v) \le c(u, v)$$
   This proves the Haversine heuristic $h(n)$ is **monotonically consistent**.

4. **Admissibility**:
   Because $h(\text{goal}) = 0$ and $h(n)$ is consistent, by induction $h(n) \le h^*(n)$ for all nodes $n$, proving $h(n)$ is **admissible** (it never overestimates the true shortest path cost).

#### Enforcement Mechanism

- `PedestrianGraphNetwork.addEdge()` automatically checks this exact invariant (`edge.distanceMeters >= haversineDistanceMeters(startNode.coordinates, endNode.coordinates)`) when an edge is added.
- If an edge specifies `distanceMeters` strictly less than the straight-line Haversine distance between its endpoints, graph construction fails with a validation error (`violates A* heuristic admissibility`).

### Algorithm Execution Rules (`AStarPathfinder`)

1. **Deterministic Traversal**: Tie-breaking sorts open nodes by $f(n)$ ASC, $g(n)$ ASC, and `nodeId` alphabetically (`a.nodeId.localeCompare(b.nodeId)`).
2. **Accessibility Filtering**: When `requireAccessible: true` is requested, pathfinder ignores edges where `isAccessible === false`.
3. **No Straight-Line Fallback**: If graph edges cannot connect origin to destination, the engine returns `status: 'NO_ROUTE_FOUND'` or `'NO_ACCESSIBLE_ROUTE_FOUND'`. It NEVER creates straight-line fallback geometry across unpaved terrain or missing edges.

---

## 4. Route-Cost Entrance Selection Algorithm

When a user selects a building as their target destination:

1. Engine fetches all verified, active exterior entrances for the building.
2. If accessibility is required, filters for `isAccessibilityCompatible === true`.
3. For each candidate entrance, evaluates the A* pedestrian graph route from the origin node.
4. Selects the entrance with the **lowest total pedestrian graph route cost (shortest path distance)**, rather than naive straight-line distance.

---

## 5. CHARUSAT Data Ingestion & Production Verification Protocol

### Ingestion Protocol for Production Datasets

Future CHARUSAT spatial data must be ingested through the following pipeline before reaching `VERIFIED` production status:

1. **Official Building Footprints (`buildings.geojson`)**:
   - **Source**: Official CHARUSAT Campus Civil Engineering / Estate Office CAD drawings (.dwg/.dxf) or RTK-GPS survey.
   - **Fields**: Centroid coordinate, 2D polygon boundary, building code, institute name, list of exterior entrance IDs.
   - **Verification**: Verified by Campus Cartographer; `verificationStatus = VERIFIED`, `source = 'CHARUSAT_ESTATE_SURVEY_2026'`, `sourceReference = 'CAD_LAYER_BUILDINGS_V1'`.

2. **Exterior Entrances (`entrances.geojson`)**:
   - **Source**: Ground survey mapping exterior doors of CSPIT, DEPSTAR, RPCP, CMPICA, I2IM, PDPIAS buildings.
   - **Fields**: 2D Point coordinate (placed at exterior door threshold), `isPedestrianAccessible`, `isAccessibilityCompatible` (ramp access, door width >= 32 inches, zero stairs threshold).
   - **Verification**: On-site audit; `verificationStatus = VERIFIED`, `source = 'CHARUSAT_GROUND_AUDIT'`, `sourceReference = 'ENTRANCE_AUDIT_2026_LOG'`.

3. **Pedestrian Paths & Graph Edges (`paths.geojson`)**:
   - **Source**: High-precision RTK-GPS trace of paved footpaths, asphalt roads, brick walkways, and outdoor staircases across CHARUSAT campus.
   - **Fields**: LineString geometry, `startNodeId`, `endNodeId`, `distanceMeters`, `surfaceType` (Paved, Asphalt, Brick, Stairs), `isAccessible`.
   - **Validation**: Automatically validated by `PedestrianGraphNetwork.addEdge()` to ensure `distanceMeters >= haversineDistanceMeters`.

4. **Pedestrian Graph Nodes (`nodes.geojson`)**:
   - **Source**: Footpath intersections, pathway bends, and building entrance connection points.
   - **Fields**: 2D Point coordinate, `connectedEdgeIds`, optional `associatedEntranceId`.

---

## 6. Unresolved CHARUSAT Spatial Data Acquisition Requirements

1. **Official Survey Cadastral Polygons**: Official 2D polygon footprints for CHARUSAT institutes (CSPIT, DEPSTAR, RPCP, CMPICA, I2IM, PDPIAS) must be ingested from official CAD/GIS survey layers.
2. **Field Entrance Mapping**: Ground verification of all exterior building entrances, ramp locations, and door widths for accessibility compliance.
3. **Pedestrian Network Mapping**: High-precision GPS/RTK mapping of campus footpaths, paved walkways, and staircase segments.
