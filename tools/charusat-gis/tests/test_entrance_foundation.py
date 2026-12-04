"""
Unit and integration tests for Phase 3D: Entrance & Approach Verification Foundation.
Verifies data integrity, schemas, candidate states, and survey validation CLI.
"""

import csv
import json
import sys
import tempfile
from pathlib import Path
import pytest

BASE_DIR = Path(__file__).resolve().parent.parent
ENTRANCE_DIR = BASE_DIR / "processed" / "entrances"
SCRIPTS_DIR = BASE_DIR / "scripts"
sys.path.insert(0, str(SCRIPTS_DIR))

from validate_entrance_survey import validate_csv


def test_phase3d_output_files_exist():
    expected_files = [
        "entrance-registry.json",
        "entrance-candidates.geojson",
        "entrance-verification-schema.json",
        "entrance-verification-guide.md",
        "field-survey-template.csv",
        "field-survey-template.schema.json",
        "entrance-quality-report.md",
        "entrance-readiness.json",
        "entrance-readiness.md",
        "entrance-field-checklist.md",
    ]
    for filename in expected_files:
        p = ENTRANCE_DIR / filename
        assert p.exists(), f"Missing required Phase 3D deliverable: {filename}"
        assert p.stat().st_size > 0, f"File is empty: {filename}"


def test_entrance_registry_counts_and_invariants():
    reg_path = ENTRANCE_DIR / "entrance-registry.json"
    with open(reg_path, encoding="utf-8") as f:
        data = json.load(f)

    meta = data["registryMetadata"]
    assert meta["totalCanonicalFacilities"] == 22
    assert meta["totalFieldVerifiedEntrances"] == 0
    assert meta["totalUnverifiedCandidates"] == 18
    assert meta["doorToDoorAuthorization"] is False

    facilities = data["facilities"]
    assert len(facilities) == 22

    prio_counts = {"PRIORITY_1": 0, "PRIORITY_2": 0, "PRIORITY_3": 0}
    for f in facilities:
        assert f["currentEntranceStatus"] == "MISSING"
        assert f["verifiedEntranceIds"] == []
        assert f["doorRoutingStatus"] == "BLOCKED_NO_VERIFIED_DOORWAY"
        assert f["verificationRequired"] is True
        prio_counts[f["verificationPriority"]] += 1

    assert prio_counts["PRIORITY_1"] == 10
    assert prio_counts["PRIORITY_2"] == 8
    assert prio_counts["PRIORITY_3"] == 4


def test_candidates_geojson_invariants():
    cands_path = ENTRANCE_DIR / "entrance-candidates.geojson"
    with open(cands_path, encoding="utf-8") as f:
        fc = json.load(f)

    assert fc["type"] == "FeatureCollection"
    assert len(fc["features"]) == 18

    for feat in fc["features"]:
        props = feat["properties"]
        assert props["verificationStatus"] == "UNVERIFIED_CANDIDATE"
        assert props["accessibilityStatus"] == "UNKNOWN"
        assert props["facilityId"].startswith("CHARUSAT-LOC-")
        # Assert coordinates inside campus AOI
        geom = feat["geometry"]
        assert geom["type"] == "Point"
        lon, lat = geom["coordinates"]
        assert 72.815 <= lon <= 72.8315
        assert 22.596 <= lat <= 22.6095


def test_survey_template_csv_and_validation():
    csv_path = ENTRANCE_DIR / "field-survey-template.csv"
    is_valid, report = validate_csv(csv_path)

    assert is_valid is True
    assert report["totalRows"] == 22
    assert report["unfilledTemplateRows"] == 22
    assert report["filledRows"] == 0
    assert report["errorCount"] == 0


def test_survey_validator_catches_invalid_data():
    with tempfile.NamedTemporaryFile(mode="w", suffix=".csv", delete=False, encoding="utf-8") as tmp:
        writer = csv.writer(tmp)
        writer.writerow([
            "facilityId", "officialFacilityName", "entranceId", "latitude", "longitude",
            "gpsAccuracyMeters", "timestamp", "entranceType", "publicAccess",
            "pedestrianAccessible", "accessibilityStatus", "photoReference", "surveyorId", "notes"
        ])
        # Row 1: Invalid facility ID
        writer.writerow([
            "INVALID-LOC-XYZ", "Fake Building", "ENT-01", "22.5996", "72.8203",
            "2.5", "2026-10-19T10:00:00Z", "MAIN_ENTRANCE", "true", "true", "UNKNOWN", "", "SRV-01", ""
        ])
        # Row 2: Coordinate out of bounds
        writer.writerow([
            "CHARUSAT-LOC-ADMIN", "Admin Building", "ENT-02", "25.0000", "72.8203",
            "2.5", "2026-10-19T10:00:00Z", "MAIN_ENTRANCE", "true", "true", "UNKNOWN", "", "SRV-01", ""
        ])
        # Row 3: GPS accuracy exceeds threshold (> 15m)
        writer.writerow([
            "CHARUSAT-LOC-ADMIN", "Admin Building", "ENT-03", "22.5996", "72.8203",
            "25.0", "2026-10-19T10:00:00Z", "MAIN_ENTRANCE", "true", "true", "UNKNOWN", "", "SRV-01", ""
        ])
        # Row 4: Distance too far from facility (> 35m)
        writer.writerow([
            "CHARUSAT-LOC-ADMIN", "Admin Building", "ENT-04", "22.6050", "72.8250",
            "3.0", "2026-10-19T10:00:00Z", "MAIN_ENTRANCE", "true", "true", "UNKNOWN", "", "SRV-01", ""
        ])
        tmp_path = Path(tmp.name)

    try:
        is_valid, report = validate_csv(tmp_path)
        assert is_valid is False
        assert report["errorCount"] >= 4
    finally:
        tmp_path.unlink(missing_ok=True)


def test_survey_validator_accepts_valid_ground_record():
    with tempfile.NamedTemporaryFile(mode="w", suffix=".csv", delete=False, encoding="utf-8") as tmp:
        writer = csv.writer(tmp)
        writer.writerow([
            "facilityId", "officialFacilityName", "entranceId", "latitude", "longitude",
            "gpsAccuracyMeters", "timestamp", "entranceType", "publicAccess",
            "pedestrianAccessible", "accessibilityStatus", "photoReference", "surveyorId", "notes"
        ])
        # Valid surveyed entrance for ADMIN (near centroid [72.8203177, 22.5996633])
        writer.writerow([
            "CHARUSAT-LOC-ADMIN", "Central Administrative Building", "ENT-ADMIN-01", "22.59966", "72.82032",
            "2.1", "2026-10-19T10:00:00Z", "MAIN_ENTRANCE", "true", "true", "ACCESSIBLE_VERIFIED",
            "IMG_ADMIN_01.JPG", "SRV-01", "Ground verified main glass double door."
        ])
        tmp_path = Path(tmp.name)

    try:
        is_valid, report = validate_csv(tmp_path)
        assert is_valid is True
        assert report["errorCount"] == 0
        assert report["filledRows"] == 1
        rec = report["validatedRecords"][0]
        assert rec["facilityId"] == "CHARUSAT-LOC-ADMIN"
        assert rec["distanceToPolyMeters"] <= 5.0
    finally:
        tmp_path.unlink(missing_ok=True)


def test_survey_gps_accuracy_threshold_boundary():
    # 1. Test accuracy = 15.0m (exactly at MAX_ALLOWED_GPS_ACCURACY) -> accepted
    with tempfile.NamedTemporaryFile(mode="w", suffix=".csv", delete=False, encoding="utf-8") as tmp:
        writer = csv.writer(tmp)
        writer.writerow([
            "facilityId", "officialFacilityName", "entranceId", "latitude", "longitude",
            "gpsAccuracyMeters", "timestamp", "entranceType", "publicAccess",
            "pedestrianAccessible", "accessibilityStatus", "photoReference", "surveyorId", "notes"
        ])
        writer.writerow([
            "CHARUSAT-LOC-ADMIN", "Central Administrative Building", "ENT-ADMIN-01", "22.59966", "72.82032",
            "15.0", "2026-10-19T10:00:00Z", "MAIN_ENTRANCE", "true", "true", "ACCESSIBLE_VERIFIED",
            "IMG_ADMIN_01.JPG", "SRV-01", "15m accuracy boundary test."
        ])
        tmp_path_15 = Path(tmp.name)

    # 2. Test accuracy = 16.0m (exceeds MAX_ALLOWED_GPS_ACCURACY) -> rejected
    with tempfile.NamedTemporaryFile(mode="w", suffix=".csv", delete=False, encoding="utf-8") as tmp:
        writer = csv.writer(tmp)
        writer.writerow([
            "facilityId", "officialFacilityName", "entranceId", "latitude", "longitude",
            "gpsAccuracyMeters", "timestamp", "entranceType", "publicAccess",
            "pedestrianAccessible", "accessibilityStatus", "photoReference", "surveyorId", "notes"
        ])
        writer.writerow([
            "CHARUSAT-LOC-ADMIN", "Central Administrative Building", "ENT-ADMIN-02", "22.59966", "72.82032",
            "16.0", "2026-10-19T10:00:00Z", "MAIN_ENTRANCE", "true", "true", "ACCESSIBLE_VERIFIED",
            "IMG_ADMIN_02.JPG", "SRV-01", "16m accuracy boundary test."
        ])
        tmp_path_16 = Path(tmp.name)

    try:
        is_valid_15, report_15 = validate_csv(tmp_path_15)
        assert is_valid_15 is True
        assert report_15["errorCount"] == 0

        is_valid_16, report_16 = validate_csv(tmp_path_16)
        assert is_valid_16 is False
        assert report_16["errorCount"] >= 1
        assert any("accuracy" in err.lower() for err in report_16["errors"])
    finally:
        tmp_path_15.unlink(missing_ok=True)
        tmp_path_16.unlink(missing_ok=True)

