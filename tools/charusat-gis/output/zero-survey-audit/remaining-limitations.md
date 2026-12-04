# CampusNav — Zero-Physical-Survey Strategy: Remaining Limitations & Gaps

**Date:** `2026-10-25T18:51:51.716520+00:00`
**Scope:** Explicit documentation of spatial uncertainties, unresolvable data gaps, and preconditions for production door routing.

---

## 1. Executive Statement on Zero-Survey Boundaries

> [!IMPORTANT]
> **Under strict anti-fabrication rules, zero physical survey means ZERO door-to-door navigation in production.**
> While remote GIS datasets (OSM, Overture, CAD) permit high-confidence pedestrian routing to **campus gates** and **outdoor building approach corridors**, they do NOT contain physical exterior door latches, entrance thresholds, or wheelchair ramp details.

---

## 2. Specific Unresolved Gaps by Category

### A. Exact Exterior Door Leaf Coordinates
- **Status:** `MISSING` across all 22 institutional facilities.
- **Why Remote Data Cannot Resolve This:** Neither OpenStreetMap, Overture Maps, nor the HCP Architectural Master Plan CAD contains coordinate-tagged entrance doors. Walkway endpoints indicate where a paved footpath meets a porch or courtyard, but buildings often have multiple doorways (e.g. main glass double-doors, staff side entrances, fire exits, student porticos) spanning 20m to 80m across the building perimeter.
- **Risk of Guessing:** Snapping to an assumed doorway coordinate risks leading a visually impaired or mobility-impaired user to a locked service egress, a delivery bay, or a blank masonry wall.

### B. Physical Accessibility & Wheelchair Infrastructure
- **Status:** `UNKNOWN` for all 18 approach candidate points.
- **Why Remote Data Cannot Resolve This:** Satellite imagery and 2D CAD layouts do not show vertical curb heights, step counts, ramp gradients, doorway clear widths, or threshold bevels.
- **Risk of Guessing:** Labeling an approach as accessible without field verification creates severe safety and liability hazards for wheelchair users.

### C. Disconnected Facilities (No Approach Network)
- **`CHARUSAT-LOC-HOSPITAL`:** Approach gap of $356.5\text{ m}$. In the 2011 Master Plan, the Hospital was planned; in current OSM vector data, the connecting pathway is unmapped. Cannot be routed to.
- **`CHARUSAT-LOC-STAFF-QTR`:** Approach gap of $671.6\text{ m}$. Residential quarters located at the far eastern perimeter, lacking mapped footpaths.
- **`CHARUSAT-LOC-SPORTS-GROUND`:** Approach gap of $121.0\text{ m}$. Outdoor athletic oval where road ends at outer fence perimeter.
- **`CHARUSAT-LOC-ANNAPURNA` & `CHARUSAT-LOC-CANTEEN`:** Approach gaps of $38.9\text{ m}$ and $29.2\text{ m}$ across open plazas.

---

## 3. Required Next Steps to Achieve Production Door-to-Door Routing

To authorize door-to-door navigation (`READY_FOR_DOOR_ROUTING = true`), one of the following authoritative data acquisitions must occur:
1. **Authoritative As-Built Architectural Floor Plans:** Official architectural floor plans from the CHARUSAT Estates / Engineering Department showing ground floor entrance doors and vestibule locations.
2. **Ground GPS Field Survey:** Execution of the Phase 3D field survey protocol using the validated template (`field-survey-template.csv`) with dual-frequency GPS ($\le 5\text{ m}$ accuracy).
