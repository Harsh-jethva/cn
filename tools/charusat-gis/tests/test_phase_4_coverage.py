"""
Unit and integration tests for CampusNav Phase 4: Zero-Survey Routing Coverage Expansion.
Tests reachability matrix, spatial role taxonomy, IIIM outer promenade classification,
disconnected facilities evidence, and gate route distances.
"""

import json
import warnings
from pathlib import Path
import pytest

warnings.filterwarnings("ignore", category=DeprecationWarning)

BASE_DIR = Path(__file__).resolve().parent.parent
OUTPUT_DIR = BASE_DIR / "output" / "zero-survey-audit"


def test_reachability_matrix_completeness_and_counts():
    """Verify reachability-matrix.json contains all 22 facilities with exact counts."""
    matrix_path = OUTPUT_DIR / "reachability-matrix.json"
    assert matrix_path.exists(), "reachability-matrix.json missing"

    with open(matrix_path, encoding="utf-8") as f:
        data = json.load(f)

    assert data["totalFacilities"] == 22
    assert data["reachableFacilityCount"] == 9
    assert data["blockedFacilityCount"] == 13

    facilities = data["facilities"]
    assert len(facilities) == 22

    status_counts = {}
    for fac in facilities:
        st = fac["routeStatus"]
        status_counts[st] = status_counts.get(st, 0) + 1
        assert fac["doorToDoorStatus"] == "BLOCKED_UNVERIFIED_DOORWAY"

    assert status_counts["REACHABLE_APPROACH"] == 8
    assert status_counts["REACHABLE_OUTER_WAYPOINT"] == 1
    assert status_counts["BLOCKED_NO_TRACEABLE_PATH"] == 13


def test_spatial_role_classification_in_candidates():
    """Verify spatialRole property in building-access-candidates.geojson."""
    cand_path = OUTPUT_DIR / "building-access-candidates.geojson"
    assert cand_path.exists(), "building-access-candidates.geojson missing"

    with open(cand_path, encoding="utf-8") as f:
        fc = json.load(f)

    role_counts = {}
    for feat in fc["features"]:
        p = feat["properties"]
        role = p.get("spatialRole")
        assert role is not None, f"Feature {p.get('candidateId')} missing spatialRole"
        role_counts[role] = role_counts.get(role, 0) + 1

        # Strict safety invariant
        assert p["isFieldVerified"] is False

        if role == "FACILITY_APPROACH_CANDIDATE":
            assert p["verificationStatus"] == "UNVERIFIED_CANDIDATE"
            assert feat["geometry"] is not None
            assert p["buildingFootprintDistanceMeters"] <= 40.0
        elif role == "OUTER_PROMENADE_WAYPOINT":
            assert p["verificationStatus"] == "UNVERIFIED_CANDIDATE"
            assert feat["geometry"] is not None
            assert p["candidateId"] == "ENT-CAND-PED-CAD-RADIAL-IIIM-END"
            assert p["facilityId"] == "CHARUSAT-LOC-IIIM"
            assert p["buildingFootprintDistanceMeters"] > 100.0
        elif role == "NO_EVIDENCE":
            assert p["verificationStatus"] == "NO_EVIDENCE"
            assert feat["geometry"] is None
        else:
            pytest.fail(f"Unexpected spatialRole: {role}")

    assert role_counts["FACILITY_APPROACH_CANDIDATE"] == 17
    assert role_counts["OUTER_PROMENADE_WAYPOINT"] == 1
    assert role_counts["NO_EVIDENCE"] == 13


def test_iiim_outer_promenade_candidate():
    """Verify IIIM outer promenade candidate properties and documentation."""
    matrix_path = OUTPUT_DIR / "reachability-matrix.json"
    with open(matrix_path, encoding="utf-8") as f:
        facilities = {f["facilityId"]: f for f in json.load(f)["facilities"]}

    iiim = facilities["CHARUSAT-LOC-IIIM"]
    assert iiim["routeStatus"] == "REACHABLE_OUTER_WAYPOINT"
    assert iiim["isReachable"] is True
    assert "OUTER_PROMENADE_WAYPOINT" in iiim["spatialRoles"]
    assert "118.8m" in iiim["blockageReason"]


def test_disconnected_facilities_explicit_evidence():
    """Verify that all 13 unreachable facilities have documented blockage reasons."""
    matrix_path = OUTPUT_DIR / "reachability-matrix.json"
    with open(matrix_path, encoding="utf-8") as f:
        facilities = {f["facilityId"]: f for f in json.load(f)["facilities"]}

    expected_blocked = [
        "CHARUSAT-LOC-CSPIT-BLDG3",
        "CHARUSAT-LOC-ANIMAL-HOUSE",
        "CHARUSAT-LOC-WORKSHOP",
        "CHARUSAT-LOC-WATER-WORKS",
        "CHARUSAT-LOC-LAKE",
        "CHARUSAT-LOC-PDPIAS",
        "CHARUSAT-LOC-OAT",
        "CHARUSAT-LOC-GATE-ECC",
        "CHARUSAT-LOC-ANNAPURNA",
        "CHARUSAT-LOC-CANTEEN",
        "CHARUSAT-LOC-SPORTS-GROUND",
        "CHARUSAT-LOC-HOSPITAL",
        "CHARUSAT-LOC-STAFF-QTR",
    ]

    for fid in expected_blocked:
        fac = facilities[fid]
        assert fac["routeStatus"] == "BLOCKED_NO_TRACEABLE_PATH"
        assert fac["isReachable"] is False
        assert fac["walkingDistanceMeters"] is None
        assert fac["graphComponent"] is None
        assert fac["candidateCount"] == 0
        assert fac["spatialRoles"] == ["NO_EVIDENCE"]
        assert fac["blockageReason"] is not None
        assert len(fac["blockageReason"]) > 20
        assert fac["nearestEvidenceBackedPath"]["distanceMeters"] is not None


def test_gate_route_distances():
    """Verify route distances from GATE-01 and GATE-02 for reachable facilities."""
    matrix_path = OUTPUT_DIR / "reachability-matrix.json"
    with open(matrix_path, encoding="utf-8") as f:
        facilities = {f["facilityId"]: f for f in json.load(f)["facilities"]}

    # GATE-01 distances
    assert facilities["CHARUSAT-LOC-RPCP"]["walkingDistanceMeters"]["fromGate01"] == 177.8
    assert facilities["CHARUSAT-LOC-ADMIN"]["walkingDistanceMeters"]["fromGate01"] == 217.2
    assert facilities["CHARUSAT-LOC-CSPIT-BLDG1"]["walkingDistanceMeters"]["fromGate01"] == 296.6
    assert facilities["CHARUSAT-LOC-DEPSTAR"]["walkingDistanceMeters"]["fromGate01"] == 339.1
    assert facilities["CHARUSAT-LOC-MTIN"]["walkingDistanceMeters"]["fromGate01"] == 828.0

    # GATE-02 distances
    assert facilities["CHARUSAT-LOC-DEPSTAR"]["walkingDistanceMeters"]["fromGate02"] == 156.3
    assert facilities["CHARUSAT-LOC-GIRLS-HOSTEL"]["walkingDistanceMeters"]["fromGate02"] == 163.8
    assert facilities["CHARUSAT-LOC-ARIP"]["walkingDistanceMeters"]["fromGate02"] == 191.6
    assert facilities["CHARUSAT-LOC-ADMIN"]["walkingDistanceMeters"]["fromGate02"] == 217.7


def test_phase_4_coverage_report():
    """Verify Phase 4 coverage report content."""
    report_path = OUTPUT_DIR / "phase-4-coverage-report.md"
    assert report_path.exists()
    content = report_path.read_text(encoding="utf-8")

    assert "# CampusNav Phase 4 — Zero-Survey Routing Coverage Expansion Report" in content
    assert "FACILITY_APPROACH_CANDIDATE" in content
    assert "OUTER_PROMENADE_WAYPOINT" in content
    assert "CHARUSAT-LOC-IIIM" in content
    assert "CHARUSAT-LOC-HOSPITAL" in content
    assert "CHARUSAT-LOC-CSPIT-BLDG3" in content
    assert "reachability-matrix.json" in content
