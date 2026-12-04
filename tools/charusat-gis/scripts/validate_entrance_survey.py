#!/usr/bin/env python3
"""
CampusNav — CHARUSAT GIS (Phase 3D: Entrance Survey Validation CLI)
Validates ground survey CSV records against the canonical CHARUSAT facility registry,
AOI geographic bounds, GPS accuracy thresholds, and facility polygon proximity.
"""

import argparse
import csv
import json
import math
import sys
from datetime import datetime
from pathlib import Path
import pyproj
from shapely.geometry import Point, Polygon, shape

SCRIPT_DIR = Path(__file__).resolve().parent
BASE_DIR = SCRIPT_DIR.parent
RECON_DIR = BASE_DIR / "processed" / "reconciliation"
ENTRANCE_DIR = BASE_DIR / "processed" / "entrances"

# Coordinate transformer: WGS84 (EPSG:4326) <-> UTM Zone 43N (EPSG:32643) for Gujarat
proj_wgs_to_utm = pyproj.Transformer.from_crs("EPSG:4326", "EPSG:32643", always_xy=True).transform

# Valid bounding box for CHARUSAT AOI
LAT_MIN = 22.5960
LAT_MAX = 22.6095
LON_MIN = 72.8150
LON_MAX = 72.8315

# GPS Accuracy Thresholds (meters)
MAX_ALLOWED_GPS_ACCURACY = 15.0
TARGET_GPS_ACCURACY = 5.0

# Max allowed distance from surveyed entrance to facility polygon perimeter (meters)
MAX_ALLOWED_DOOR_TO_POLYGON_DIST = 35.0

ALLOWED_ENTRANCE_TYPES = {
    "MAIN_ENTRANCE",
    "SECONDARY_ENTRANCE",
    "SERVICE_ENTRANCE",
    "EMERGENCY_ENTRANCE",
    "HOSTEL_ENTRANCE",
    "GATE_ACCESS",
    "UNKNOWN",
}

ALLOWED_ACCESSIBILITY_STATUS = {
    "UNKNOWN",
    "ACCESSIBLE_VERIFIED",
    "NOT_ACCESSIBLE_VERIFIED",
}

EXPECTED_HEADERS = [
    "facilityId",
    "officialFacilityName",
    "entranceId",
    "latitude",
    "longitude",
    "gpsAccuracyMeters",
    "timestamp",
    "entranceType",
    "publicAccess",
    "pedestrianAccessible",
    "accessibilityStatus",
    "photoReference",
    "surveyorId",
    "notes",
]


def load_canonical_polygons():
    buildings_path = RECON_DIR / "canonical_buildings.geojson"
    if not buildings_path.exists():
        raise FileNotFoundError(f"Missing canonical buildings at {buildings_path}")
    with open(buildings_path, encoding="utf-8") as f:
        fc = json.load(f)
    polys = {}
    for feat in fc["features"]:
        fid = feat["properties"]["canonicalLocationId"]
        geom = shape(feat["geometry"])
        poly_utm = Polygon([proj_wgs_to_utm(c[0], c[1]) for c in geom.exterior.coords])
        polys[fid] = {
            "name": feat["properties"].get("officialName", ""),
            "geom_wgs": geom,
            "poly_utm": poly_utm,
        }
    return polys


def validate_csv(csv_path: Path):
    if not csv_path.exists():
        print(f"[ERROR] CSV file not found: {csv_path}", file=sys.stderr)
        return False, {"errors": [f"File not found: {csv_path}"]}

    canonical_facilities = load_canonical_polygons()

    with open(csv_path, encoding="utf-8") as f:
        reader = csv.DictReader(f)
        headers = reader.fieldnames or []

        missing_headers = [h for h in EXPECTED_HEADERS if h not in headers]
        if missing_headers:
            print(f"[ERROR] Missing required CSV headers: {missing_headers}", file=sys.stderr)
            return False, {"errors": [f"Missing headers: {missing_headers}"]}

        rows = list(reader)

    total_rows = len(rows)
    unfilled_rows = 0
    validated_records = []
    errors = []
    warnings = []

    for idx, row in enumerate(rows, start=2):  # line 2 onwards in CSV
        fid = (row.get("facilityId") or "").strip()
        eid = (row.get("entranceId") or "").strip()
        lat_str = (row.get("latitude") or "").strip()
        lon_str = (row.get("longitude") or "").strip()
        acc_str = (row.get("gpsAccuracyMeters") or "").strip()

        # Check facility validity
        if not fid:
            errors.append(f"Line {idx}: Missing facilityId.")
            continue
        if fid not in canonical_facilities:
            errors.append(f"Line {idx}: Unrecognized facilityId '{fid}'. Must match canonical registry.")
            continue

        # Check if row is template / unfilled
        if not lat_str and not lon_str:
            unfilled_rows += 1
            continue

        if not lat_str or not lon_str:
            errors.append(f"Line {idx} ({fid}): Partial coordinate provided (lat='{lat_str}', lon='{lon_str}').")
            continue

        # Parse coordinates
        try:
            lat = float(lat_str)
            lon = float(lon_str)
        except ValueError:
            errors.append(f"Line {idx} ({fid}): Invalid coordinate numbers (lat='{lat_str}', lon='{lon_str}').")
            continue

        # Geographic bounds check
        if not (LAT_MIN <= lat <= LAT_MAX):
            errors.append(
                f"Line {idx} ({fid}): Latitude {lat} out of AOI bounds [{LAT_MIN}, {LAT_MAX}]."
            )
        if not (LON_MIN <= lon <= LON_MAX):
            errors.append(
                f"Line {idx} ({fid}): Longitude {lon} out of AOI bounds [{LON_MIN}, {LON_MAX}]."
            )

        # GPS accuracy check
        acc = None
        if acc_str:
            try:
                acc = float(acc_str)
                if acc <= 0:
                    errors.append(f"Line {idx} ({fid}): gpsAccuracyMeters must be positive ({acc}).")
                elif acc > MAX_ALLOWED_GPS_ACCURACY:
                    errors.append(
                        f"Line {idx} ({fid}): GPS accuracy {acc:.1f}m exceeds max threshold ({MAX_ALLOWED_GPS_ACCURACY}m)."
                    )
                elif acc > TARGET_GPS_ACCURACY:
                    warnings.append(
                        f"Line {idx} ({fid}): GPS accuracy {acc:.1f}m is above target ({TARGET_GPS_ACCURACY}m)."
                    )
            except ValueError:
                errors.append(f"Line {idx} ({fid}): Invalid gpsAccuracyMeters '{acc_str}'.")
        else:
            warnings.append(f"Line {idx} ({fid}): Missing gpsAccuracyMeters.")

        # Proximity to building polygon
        poly_utm = canonical_facilities[fid]["poly_utm"]
        pt_x, pt_y = proj_wgs_to_utm(lon, lat)
        pt_utm = Point(pt_x, pt_y)
        dist_to_poly = poly_utm.distance(pt_utm)

        if dist_to_poly > MAX_ALLOWED_DOOR_TO_POLYGON_DIST:
            errors.append(
                f"Line {idx} ({fid}): Entrance point is {dist_to_poly:.1f}m from {fid} polygon perimeter (max allowed: {MAX_ALLOWED_DOOR_TO_POLYGON_DIST}m). Possible misattribution."
            )
        elif dist_to_poly > 15.0:
            warnings.append(
                f"Line {idx} ({fid}): Entrance point is {dist_to_poly:.1f}m from {fid} polygon. Please confirm this is the physical doorway leaf."
            )

        # Enums and Booleans
        etype = (row.get("entranceType") or "").strip().upper()
        if etype and etype not in ALLOWED_ENTRANCE_TYPES:
            errors.append(f"Line {idx} ({fid}): Invalid entranceType '{etype}'.")

        astatus = (row.get("accessibilityStatus") or "").strip().upper()
        if astatus and astatus not in ALLOWED_ACCESSIBILITY_STATUS:
            errors.append(f"Line {idx} ({fid}): Invalid accessibilityStatus '{astatus}'.")

        pub_acc = (row.get("publicAccess") or "").strip().lower()
        if pub_acc not in {"true", "false", ""}:
            errors.append(f"Line {idx} ({fid}): Invalid publicAccess boolean '{pub_acc}'.")

        ped_acc = (row.get("pedestrianAccessible") or "").strip().lower()
        if ped_acc not in {"true", "false", ""}:
            errors.append(f"Line {idx} ({fid}): Invalid pedestrianAccessible boolean '{ped_acc}'.")

        validated_records.append({
            "line": idx,
            "facilityId": fid,
            "entranceId": eid,
            "lat": lat,
            "lon": lon,
            "gpsAccuracyMeters": acc,
            "distanceToPolyMeters": round(dist_to_poly, 2),
            "entranceType": etype,
            "accessibilityStatus": astatus,
        })

    is_valid = len(errors) == 0

    report = {
        "csvPath": str(csv_path),
        "totalRows": total_rows,
        "unfilledTemplateRows": unfilled_rows,
        "filledRows": len(validated_records),
        "isValid": is_valid,
        "errorCount": len(errors),
        "warningCount": len(warnings),
        "errors": errors,
        "warnings": warnings,
        "validatedRecords": validated_records,
    }

    return is_valid, report


def main():
    parser = argparse.ArgumentParser(description="Validate CampusNav Field Survey CSV")
    parser.add_argument(
        "csv_file",
        nargs="?",
        default=str(ENTRANCE_DIR / "field-survey-template.csv"),
        help="Path to field survey CSV (default: processed/entrances/field-survey-template.csv)",
    )
    parser.add_argument("--json", action="store_true", help="Output JSON report")
    args = parser.parse_args()

    csv_path = Path(args.csv_file).resolve()
    print(f"Auditing field survey file: {csv_path.name}")
    print("=" * 60)

    is_valid, report = validate_csv(csv_path)

    if args.json:
        print(json.dumps(report, indent=2))
        sys.exit(0 if is_valid else 1)

    print(f"Total Rows Audited:       {report['totalRows']}")
    print(f"Unfilled Template Rows:   {report['unfilledTemplateRows']}")
    print(f"Surveyed Records Filled:  {report['filledRows']}")
    print(f"Error Count:              {report['errorCount']}")
    print(f"Warning Count:            {report['warningCount']}")
    print(f"Overall Status:           {'PASS' if is_valid else 'FAIL'}")

    if report["errors"]:
        print("\nERRORS:")
        for err in report["errors"][:15]:
            print(f"  [x] {err}")
        if len(report["errors"]) > 15:
            print(f"  ... and {len(report['errors']) - 15} more errors.")

    if report["warnings"]:
        print("\nWARNINGS:")
        for w in report["warnings"][:10]:
            print(f"  [!] {w}")
        if len(report["warnings"]) > 10:
            print(f"  ... and {len(report['warnings']) - 10} more warnings.")

    if report["unfilledTemplateRows"] == report["totalRows"]:
        print("\n[NOTE] All 22 rows are unfilled template rows. Ready for on-ground survey data collection.")

    sys.exit(0 if is_valid else 1)


if __name__ == "__main__":
    main()
