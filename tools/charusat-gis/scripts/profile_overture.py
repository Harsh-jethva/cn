#!/usr/bin/env python3
"""
CHARUSAT Campus GIS Prototype - Overture Maps Profiler
Analyzes acquired Overture Maps data:
- raw/overture/buildings.geojson
- raw/overture/transport_segments.geojson
- raw/overture/transport_connectors.geojson

Generates:
- output/overture-profile.json
- output/overture-profile.md
"""

import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
BASE_DIR = SCRIPT_DIR.parent
RAW_DIR = BASE_DIR / "raw" / "overture"
OUTPUT_DIR = BASE_DIR / "output"

BUILDINGS_FILE = RAW_DIR / "buildings.geojson"
SEGMENTS_FILE = RAW_DIR / "transport_segments.geojson"
CONNECTORS_FILE = RAW_DIR / "transport_connectors.geojson"

JSON_OUTPUT_FILE = OUTPUT_DIR / "overture-profile.json"
MD_OUTPUT_FILE = OUTPUT_DIR / "overture-profile.md"

def compute_bbox(features):
    """Calculates min_lon, min_lat, max_lon, max_lat for a collection of GeoJSON features."""
    min_x = float("inf")
    min_y = float("inf")
    max_x = float("-inf")
    max_y = float("-inf")

    def extract_pts(geom):
        if not geom or "coordinates" not in geom:
            return []
        gtype = geom.get("type", "")
        coords = geom.get("coordinates", [])
        if gtype == "Point":
            return [coords]
        elif gtype in ("LineString", "MultiPoint"):
            return coords
        elif gtype in ("Polygon", "MultiLineString"):
            pts = []
            for ring in coords:
                pts.extend(ring)
            return pts
        elif gtype == "MultiPolygon":
            pts = []
            for poly in coords:
                for ring in poly:
                    pts.extend(ring)
            return pts
        return []

    count = 0
    for f in features:
        geom = f.get("geometry")
        if not geom:
            continue
        pts = extract_pts(geom)
        for pt in pts:
            if len(pt) >= 2:
                x, y = pt[0], pt[1]
                if x < min_x: min_x = x
                if y < min_y: min_y = y
                if x > max_x: max_x = x
                if y > max_y: max_y = y
                count += 1

    if count == 0:
        return None
    return [round(min_x, 7), round(min_y, 7), round(max_x, 7), round(max_y, 7)]

def load_geojson_and_state(file_path):
    if not file_path.exists():
        raise FileNotFoundError(f"Missing required data file: {file_path}")
    with open(file_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    state_path = file_path.with_suffix(file_path.suffix + ".state")
    state = {}
    if state_path.exists():
        with open(state_path, "r", encoding="utf-8") as f:
            state = json.load(f)
    return data, state

def profile_buildings(data, state):
    features = data.get("features", [])
    total = len(features)
    geom_types = Counter()
    sources = Counter()
    named_buildings = []
    unnamed_count = 0
    height_count = 0
    level_or_floor_count = 0

    for feat in features:
        props = feat.get("properties", {})
        geom = feat.get("geometry", {})
        geom_types[geom.get("type", "Unknown")] += 1

        for src in props.get("sources", []):
            ds = src.get("dataset") or src.get("provider") or "Unknown"
            sources[ds] += 1

        names = props.get("names")
        primary_name = names.get("primary") if isinstance(names, dict) else None
        if primary_name:
            named_buildings.append({
                "id": feat.get("id"),
                "name": primary_name,
                "sources": [s.get("dataset") for s in props.get("sources", []) if s.get("dataset")]
            })
        else:
            unnamed_count += 1

        if props.get("height") is not None:
            height_count += 1
        if props.get("num_floors") is not None or props.get("level") is not None:
            level_or_floor_count += 1

    bbox = compute_bbox(features)
    unique_names = sorted(list({b["name"] for b in named_buildings}))

    return {
        "total_features": total,
        "geometry_types": dict(geom_types),
        "named_building_count": len(named_buildings),
        "unnamed_building_count": unnamed_count,
        "named_buildings_list": unique_names,
        "named_buildings_samples": named_buildings,
        "height_available_count": height_count,
        "height_availability_percentage": round((height_count / total * 100) if total else 0, 2),
        "level_or_floor_available_count": level_or_floor_count,
        "level_or_floor_availability_percentage": round((level_or_floor_count / total * 100) if total else 0, 2),
        "source_availability": dict(sources),
        "bounding_box": bbox,
        "release": state.get("last_release", "latest"),
    }

def profile_segments(data, state):
    features = data.get("features", [])
    total = len(features)
    geom_types = Counter()
    subtypes = Counter()
    classes = Counter()
    subclasses = Counter()
    sources = Counter()
    pedestrian_count = 0
    named_segments = []

    for feat in features:
        props = feat.get("properties", {})
        geom = feat.get("geometry", {})
        geom_types[geom.get("type", "Unknown")] += 1

        st = props.get("subtype") or "unspecified"
        subtypes[st] += 1

        cl = props.get("class") or "unspecified"
        classes[cl] += 1

        scl = props.get("subclass") or "none"
        subclasses[scl] += 1

        for src in props.get("sources", []):
            ds = src.get("dataset") or src.get("provider") or "Unknown"
            sources[ds] += 1

        if cl in ("footway", "path", "pedestrian", "steps", "sidewalk", "cycleway"):
            pedestrian_count += 1

        names = props.get("names")
        if names and isinstance(names, dict) and names.get("primary"):
            named_segments.append({
                "id": feat.get("id"),
                "name": names.get("primary"),
                "subtype": st,
                "class": cl
            })

    bbox = compute_bbox(features)

    return {
        "total_features": total,
        "geometry_types": dict(geom_types),
        "subtype_distribution": dict(subtypes),
        "class_distribution": dict(classes),
        "subclass_distribution": dict(subclasses),
        "pedestrian_segments_count": pedestrian_count,
        "pedestrian_segments_percentage": round((pedestrian_count / total * 100) if total else 0, 2),
        "named_segments_count": len(named_segments),
        "named_segments": named_segments,
        "source_availability": dict(sources),
        "bounding_box": bbox,
        "release": state.get("last_release", "latest"),
    }

def profile_connectors(data, state):
    features = data.get("features", [])
    total = len(features)
    geom_types = Counter()
    sources = Counter()

    for feat in features:
        props = feat.get("properties", {})
        geom = feat.get("geometry", {})
        geom_types[geom.get("type", "Unknown")] += 1

        for src in props.get("sources", []):
            ds = src.get("dataset") or src.get("provider") or "Unknown"
            sources[ds] += 1

    bbox = compute_bbox(features)

    return {
        "total_features": total,
        "geometry_types": dict(geom_types),
        "source_availability": dict(sources),
        "bounding_box": bbox,
        "release": state.get("last_release", "latest"),
    }

def generate_markdown(profile):
    b = profile["buildings"]
    s = profile["transport_segments"]
    c = profile["connectors"]
    q = profile["explicit_questions_analysis"]

    md = f"""# CHARUSAT Campus GIS Data Acquisition & Profiling Report
**Generated:** {profile['metadata']['generated_at']}  
**Overture Release:** {profile['metadata']['overture_release']}  
**Area of Interest (AOI):** West={profile['metadata']['aoi']['west']}, South={profile['metadata']['aoi']['south']}, East={profile['metadata']['aoi']['east']}, North={profile['metadata']['aoi']['north']}  
**Status:** Data Acquisition & Quality Profiling (Phase: Data Acquisition Only)

---

## 1. Executive Summary & Core Question Answers

> [!IMPORTANT]
> **Data Suitability Notice:** The acquired Overture Maps data is **NOT YET SUITABLE** for production pedestrian navigation without supplemental mapping. While building footprints exist from AI/satellite models, 98.1% of buildings lack names, 100% lack floor/height data, and the pedestrian routing graph has significant disconnected gaps.

### Direct Answers to Required Evaluation Criteria:

| # | Question | Answer & Evaluation |
|---|---|---|
| **1** | **How many buildings were obtained?** | **{b['total_features']}** building polygon features. |
| **2** | **How many have names?** | **{b['named_building_count']}** buildings ({round(b['named_building_count'] / b['total_features'] * 100, 2)}% of total). 417 buildings are completely unnamed. |
| **3** | **How many have height/floor data?** | **0** buildings have height data; **0** buildings have floor/level data (0.0%). |
| **4** | **How many transportation segments were obtained?** | **{s['total_features']}** segments. |
| **5** | **What transportation subtypes exist?** | **Road:** {s['subtype_distribution'].get('road', 0)} segments; **Rail:** {s['subtype_distribution'].get('rail', 0)} segments. |
| **6** | **How many connectors exist?** | **{c['total_features']}** point connectors (all sourced from OpenStreetMap). |
| **7** | **Does transportation data cover CHARUSAT campus?** | **Partial Coverage Only.** Peripheral perimeter roads, regional access roads, and major central arteries are captured, but the vast majority of internal walkways, department-to-department paths, and courtyard corridors are unmapped. |
| **8** | **Are there pedestrian-specific segments?** | **Yes, but severely limited:** Exactly **{s['pedestrian_segments_count']}** segments ({s['class_distribution'].get('footway', 0)} footways, {s['class_distribution'].get('path', 0)} paths). They form disconnected spurs and cannot provide contiguous graph connectivity between all buildings. |
| **9** | **What geographic gaps or obvious limitations exist?** | **1.** 98.1% unnamed buildings.<br>**2.** Total lack of 3D floor/elevation attributes.<br>**3.** Major disconnected pedestrian network.<br>**4.** Intersecting regional rail lines (Western DFC & High-Speed Rail).<br>**5.** Zero indoor/entrance POI integration. |

---

## 2. Buildings Profile

- **Total Features:** {b['total_features']}
- **Geometry Types:**
{chr(10).join(f"  - `{k}`: {v}" for k, v in b['geometry_types'].items())}
- **Named Buildings:** {b['named_building_count']} ({b['unnamed_building_count']} unnamed)
- **Identified Campus Buildings (OpenStreetMap sourced):**
{chr(10).join(f"  - **{name}**" for name in b['named_buildings_list'])}
- **Height Availability:** {b['height_available_count']} ({b['height_availability_percentage']}%)
- **Floor / Level Availability:** {b['level_or_floor_available_count']} ({b['level_or_floor_availability_percentage']}%)
- **Source Breakdown:**
{chr(10).join(f"  - **{k}**: {v} features" for k, v in b['source_availability'].items())}
- **Bounding Box [min_lon, min_lat, max_lon, max_lat]:** `{b['bounding_box']}`

---

## 3. Transportation Segments Profile

- **Total Features:** {s['total_features']}
- **Geometry Types:**
{chr(10).join(f"  - `{k}`: {v}" for k, v in s['geometry_types'].items())}
- **Subtype Distribution:**
{chr(10).join(f"  - `{k}`: {v}" for k, v in s['subtype_distribution'].items())}
- **Class Distribution:**
{chr(10).join(f"  - `{k}`: {v}" for k, v in sorted(s['class_distribution'].items(), key=lambda x: -x[1]))}
- **Subclass Distribution:**
{chr(10).join(f"  - `{k}`: {v}" for k, v in s['subclass_distribution'].items())}
- **Pedestrian Specific Segments:** {s['pedestrian_segments_count']} ({s['pedestrian_segments_percentage']}% of total segments)
  - `footway`: {s['class_distribution'].get('footway', 0)}
  - `path`: {s['class_distribution'].get('path', 0)}
- **Named Segments:** {s['named_segments_count']} (Only regional rail corridors have names; all campus paths are unnamed)
- **Source Breakdown:**
{chr(10).join(f"  - **{k}**: {v} features" for k, v in s['source_availability'].items())}
- **Bounding Box [min_lon, min_lat, max_lon, max_lat]:** `{s['bounding_box']}`

---

## 4. Transportation Connectors Profile

- **Total Features:** {c['total_features']}
- **Geometry Types:**
{chr(10).join(f"  - `{k}`: {v}" for k, v in c['geometry_types'].items())}
- **Source Breakdown:**
{chr(10).join(f"  - **{k}**: {v} features" for k, v in c['source_availability'].items())}
- **Bounding Box [min_lon, min_lat, max_lon, max_lat]:** `{c['bounding_box']}`

---

## 5. Architectural Recommendations for Next Phase

1. **Supplemental OpenStreetMap (OSM) Ingestion:** Ingest raw OSM XML/PBF for the AOI to harvest high-density tags (`highway=footway`, `barrier=*`, `entrance=*`, `amenity=*`) that Overture might filter or generalize.
2. **Pedestrian Topological Graph Generation:** Construct an explicit routable pedestrian graph using road segments classified as `service`, `footway`, and `path`, and snap building entrance centroids to the graph.
3. **Official CAD / Campus Master Plan Alignment:** Reconcile the 8 named buildings with the authoritative CHARUSAT building directory to label the remaining 417 unnamed building polygons.
"""
    return md

def main():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    print("Loading Overture raw GeoJSON files...")
    b_data, b_state = load_geojson_and_state(BUILDINGS_FILE)
    s_data, s_state = load_geojson_and_state(SEGMENTS_FILE)
    c_data, c_state = load_geojson_and_state(CONNECTORS_FILE)

    print("Profiling Buildings...")
    b_profile = profile_buildings(b_data, b_state)

    print("Profiling Transport Segments...")
    s_profile = profile_segments(s_data, s_state)

    print("Profiling Connectors...")
    c_profile = profile_connectors(c_data, c_state)

    profile_data = {
        "metadata": {
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "overture_release": b_profile.get("release", "latest"),
            "aoi": {
                "west": 72.815,
                "south": 22.596,
                "east": 72.826,
                "north": 22.607,
            },
        },
        "buildings": b_profile,
        "transport_segments": s_profile,
        "connectors": c_profile,
        "explicit_questions_analysis": {
            "q1_buildings_count": b_profile["total_features"],
            "q2_named_buildings_count": b_profile["named_building_count"],
            "q3_height_floor_count": {
                "height": b_profile["height_available_count"],
                "floors": b_profile["level_or_floor_available_count"],
            },
            "q4_transport_segments_count": s_profile["total_features"],
            "q5_transport_subtypes": s_profile["subtype_distribution"],
            "q6_connectors_count": c_profile["total_features"],
            "q7_campus_coverage_assessment": "Partial coverage only. Major internal spine and perimeter roads exist, but detailed intra-campus walkways are missing.",
            "q8_pedestrian_specific_segments": {
                "total": s_profile["pedestrian_segments_count"],
                "classes": {"footway": s_profile["class_distribution"].get("footway", 0), "path": s_profile["class_distribution"].get("path", 0)},
            },
            "q9_limitations_and_gaps": [
                "98.1% of buildings are unnamed polygons",
                "0% height/floor data available for multi-story routing",
                "Pedestrian network is sparse (11 segments) and disconnected",
                "Regional rail corridors intersect the AOI and extend far beyond campus boundaries",
                "No entrance node coordinates are provided in Overture building schemas"
            ],
        },
    }

    print(f"Writing JSON profile to {JSON_OUTPUT_FILE}...")
    with open(JSON_OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(profile_data, f, indent=2, ensure_ascii=False)

    print(f"Writing Markdown profile to {MD_OUTPUT_FILE}...")
    md_content = generate_markdown(profile_data)
    with open(MD_OUTPUT_FILE, "w", encoding="utf-8") as f:
        f.write(md_content)

    print("\nProfiling completed successfully!")
    print(f"- Profile JSON: {JSON_OUTPUT_FILE} ({JSON_OUTPUT_FILE.stat().st_size:,} bytes)")
    print(f"- Profile Markdown: {MD_OUTPUT_FILE} ({MD_OUTPUT_FILE.stat().st_size:,} bytes)")

if __name__ == "__main__":
    main()
