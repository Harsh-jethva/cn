#!/usr/bin/env python3
"""
CHARUSAT Campus GIS Prototype - Phase 2A: OpenStreetMap Data Acquisition
Fetches real, authoritative OpenStreetMap data for the CHARUSAT campus AOI:
  West=72.815, South=22.596, East=72.826, North=22.607

Extracts and structures layers into GeoJSON:
- raw/osm/buildings.geojson
- raw/osm/entrances.geojson
- raw/osm/pedestrian_paths.geojson
- raw/osm/roads.geojson
- raw/osm/pois.geojson
"""

import json
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

AOI = {
    "west": 72.815,
    "south": 22.596,
    "east": 72.826,
    "north": 22.607,
}

SCRIPT_DIR = Path(__file__).resolve().parent
BASE_DIR = SCRIPT_DIR.parent
RAW_OSM_DIR = BASE_DIR / "raw" / "osm"

OSM_API_URL = f"https://api.openstreetmap.org/api/0.6/map?bbox={AOI['west']},{AOI['south']},{AOI['east']},{AOI['north']}"
OVERPASS_URL = "https://overpass-api.de/api/interpreter"

def fetch_osm_xml():
    RAW_OSM_DIR.mkdir(parents=True, exist_ok=True)
    raw_file = RAW_OSM_DIR / "charusat_raw.osm"

    # If raw file already exists and is non-empty, we can reuse or refresh
    # We will fetch directly from OSM API 0.6
    print(f"Fetching OSM data from official OSM API 0.6...")
    print(f"URL: {OSM_API_URL}")
    req = urllib.request.Request(
        OSM_API_URL,
        headers={"User-Agent": "CampusNav-GIS-Prototype/1.0 (CHARUSAT Research Project)"}
    )

    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            content = resp.read()
            with open(raw_file, "wb") as f:
                f.write(content)
            print(f"Successfully downloaded {len(content):,} bytes to {raw_file}")
            return raw_file, "OpenStreetMap API 0.6 /map endpoint"
    except Exception as e:
        print(f"OSM API 0.6 request failed: {e}. Trying Overpass API fallback...")
        overpass_query = f"""
        [out:xml][timeout:30];
        (
          node({AOI['south']},{AOI['west']},{AOI['north']},{AOI['east']});
          way({AOI['south']},{AOI['west']},{AOI['north']},{AOI['east']});
          relation({AOI['south']},{AOI['west']},{AOI['north']},{AOI['east']});
        );
        (._;>;);
        out body;
        """
        op_req = urllib.request.Request(
            OVERPASS_URL,
            data=overpass_query.encode("utf-8"),
            headers={"User-Agent": "CampusNav-GIS-Prototype/1.0 (CHARUSAT Research Project)"}
        )
        with urllib.request.urlopen(op_req, timeout=45) as resp:
            content = resp.read()
            with open(raw_file, "wb") as f:
                f.write(content)
            print(f"Successfully downloaded {len(content):,} bytes via Overpass API to {raw_file}")
            return raw_file, "Overpass API Interpreter"

def parse_and_generate_geojson(raw_file, extraction_method):
    print(f"Parsing {raw_file}...")
    tree = ET.parse(raw_file)
    root = tree.getroot()

    nodes_dict = {}
    node_tags_dict = {}
    for n in root.findall("node"):
        nid = n.attrib["id"]
        lon = float(n.attrib["lon"])
        lat = float(n.attrib["lat"])
        nodes_dict[nid] = [lon, lat]
        tags = {t.attrib["k"]: t.attrib["v"] for t in n.findall("tag")}
        if tags:
            node_tags_dict[nid] = tags

    ways_list = []
    for w in root.findall("way"):
        wid = w.attrib["id"]
        tags = {t.attrib["k"]: t.attrib["v"] for t in w.findall("tag")}
        nd_refs = [nd.attrib["ref"] for nd in w.findall("nd")]
        coords = [nodes_dict[ref] for ref in nd_refs if ref in nodes_dict]
        ways_list.append({
            "id": wid,
            "tags": tags,
            "coords": coords,
            "is_closed": len(nd_refs) > 2 and nd_refs[0] == nd_refs[-1]
        })

    # Prepare layer buckets
    buildings_features = []
    entrances_features = []
    pedestrian_features = []
    roads_features = []
    pois_features = []

    # 1. ENTRANCES (Nodes with entrance=* or door=*)
    for nid, tags in node_tags_dict.items():
        if "entrance" in tags or "door" in tags or tags.get("building") == "entrance":
            entrances_features.append({
                "id": f"osm/node/{nid}",
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": nodes_dict[nid]
                },
                "properties": {
                    "osm_id": int(nid),
                    "element_type": "node",
                    "entrance": tags.get("entrance", tags.get("door", "yes")),
                    "name": tags.get("name"),
                    "tags": tags,
                    "source": extraction_method
                }
            })

    # 2. BUILDINGS (Ways with building or building:part tag)
    for w in ways_list:
        tags = w["tags"]
        if "building" in tags or "building:part" in tags:
            # Polygons require ring coordinates
            poly_coords = [w["coords"]] if w["is_closed"] else [[w["coords"][0]] + w["coords"]]
            buildings_features.append({
                "id": f"osm/way/{w['id']}",
                "type": "Feature",
                "geometry": {
                    "type": "Polygon",
                    "coordinates": poly_coords
                },
                "properties": {
                    "osm_id": int(w["id"]),
                    "element_type": "way",
                    "name": tags.get("name"),
                    "building": tags.get("building", tags.get("building:part", "yes")),
                    "tags": tags,
                    "source": extraction_method
                }
            })

    # 3. PEDESTRIAN INFRASTRUCTURE vs 4. ROADS
    pedestrian_classes = {"footway", "path", "pedestrian", "steps", "cycleway"}
    road_classes = {"primary", "secondary", "tertiary", "service", "residential", "unclassified", "track", "road"}

    for w in ways_list:
        tags = w["tags"]
        if "highway" in tags:
            hw = tags["highway"]
            feature_obj = {
                "id": f"osm/way/{w['id']}",
                "type": "Feature",
                "geometry": {
                    "type": "LineString",
                    "coordinates": w["coords"]
                },
                "properties": {
                    "osm_id": int(w["id"]),
                    "element_type": "way",
                    "highway": hw,
                    "name": tags.get("name"),
                    "tags": tags,
                    "source": extraction_method
                }
            }
            if hw in pedestrian_classes:
                pedestrian_features.append(feature_obj)
            elif hw in road_classes:
                # Add attribute for pedestrian suitability (campus service & residential roads are shared pedestrian paths)
                feature_obj["properties"]["is_pedestrian_usable"] = (hw in ("service", "residential", "track"))
                roads_features.append(feature_obj)
            else:
                # Miscellaneous highway types
                roads_features.append(feature_obj)

    # 5. CAMPUS POIs / FACILITIES
    # Nodes with amenities, gates, facilities
    for nid, tags in node_tags_dict.items():
        poi_keys = {"amenity", "barrier", "tourism", "leisure", "healthcare", "man_made", "power", "office", "shop"}
        if any(k in tags for k in poi_keys) or ("name" in tags and "entrance" not in tags):
            cat = next((f"{k}={tags[k]}" for k in ("amenity", "barrier", "tourism", "leisure", "healthcare", "man_made", "power") if k in tags), "named_feature")
            pois_features.append({
                "id": f"osm/node/{nid}",
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": nodes_dict[nid]
                },
                "properties": {
                    "osm_id": int(nid),
                    "element_type": "node",
                    "name": tags.get("name"),
                    "category": cat,
                    "tags": tags,
                    "source": extraction_method
                }
            })

    # Ways with amenities or facilities (campus boundary, administrative building, workshop, parking lots, fence)
    for w in ways_list:
        tags = w["tags"]
        # Skip pure buildings and pure highways without other amenity tags
        if "building" in tags and "amenity" not in tags and "tourism" not in tags:
            continue
        if "highway" in tags and "amenity" not in tags and "barrier" not in tags:
            continue
        poi_keys = {"amenity", "barrier", "tourism", "leisure", "healthcare", "man_made", "power"}
        if any(k in tags for k in poi_keys) or ("name" in tags and "highway" not in tags and "building" not in tags):
            cat = next((f"{k}={tags[k]}" for k in ("amenity", "barrier", "tourism", "leisure", "healthcare", "man_made", "power") if k in tags), "facility")
            geom_type = "Polygon" if w["is_closed"] else "LineString"
            geom_coords = [w["coords"]] if w["is_closed"] else w["coords"]
            pois_features.append({
                "id": f"osm/way/{w['id']}",
                "type": "Feature",
                "geometry": {
                    "type": geom_type,
                    "coordinates": geom_coords
                },
                "properties": {
                    "osm_id": int(w["id"]),
                    "element_type": "way",
                    "name": tags.get("name"),
                    "category": cat,
                    "tags": tags,
                    "source": extraction_method
                }
            })

    # Save to GeoJSON files
    layers = [
        ("buildings.geojson", buildings_features),
        ("entrances.geojson", entrances_features),
        ("pedestrian_paths.geojson", pedestrian_features),
        ("roads.geojson", roads_features),
        ("pois.geojson", pois_features),
    ]

    print("\nGenerated Layer Summaries:")
    for filename, features in layers:
        file_path = RAW_OSM_DIR / filename
        fc = {
            "type": "FeatureCollection",
            "metadata": {
                "generated_at": datetime.now(timezone.utc).isoformat(),
                "source": extraction_method,
                "aoi": AOI,
                "feature_count": len(features)
            },
            "features": features
        }
        with open(file_path, "w", encoding="utf-8") as f:
            json.dump(fc, f, indent=2, ensure_ascii=False)
        print(f"  - {filename:25s}: {len(features):4d} features ({file_path.stat().st_size:,} bytes)")

    meta_file = RAW_OSM_DIR / "osm_extraction_metadata.json"
    meta = {
        "extraction_method": extraction_method,
        "extracted_at": datetime.now(timezone.utc).isoformat(),
        "aoi": AOI,
        "raw_source_file": "charusat_raw.osm",
        "counts": {
            "raw_nodes": len(nodes_dict),
            "raw_ways": len(ways_list),
            "buildings": len(buildings_features),
            "entrances": len(entrances_features),
            "pedestrian_paths": len(pedestrian_features),
            "roads": len(roads_features),
            "pois": len(pois_features),
        }
    }
    with open(meta_file, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

def main():
    raw_file, method = fetch_osm_xml()
    parse_and_generate_geojson(raw_file, method)

if __name__ == "__main__":
    main()
