# CampusNav — CHARUSAT GIS Entrance Verification Guide
## Field Survey Standards & Geocoding Protocol

**Protocol Version:** `1.0.0`  
**Release Date:** `2026-10-19T13:58:23.322860+00:00`  
**Target Domain:** Charotar University of Science and Technology (CHARUSAT), Changa, Gujarat  

---

## 1. Executive Protocol Principles

1. **Actual Exterior Doorway Only:** GPS coordinates must be recorded at the exterior doorway threshold (the physical door leaf or entrance porch/foyer threshold).
2. **Zero Centroid Inference:** Never use the center of a building polygon as an entrance.
3. **Zero Automated Promotion:** No candidate point or walkway endpoint is marked `FIELD_VERIFIED` until physically inspected and captured on-site.
4. **Accessibility Integrity:** Wheelchair accessibility must be confirmed with direct physical evidence (curb ramp presence, ramp slope $\le 1:12$, absence of unramped steps). If unverified, keep `accessibilityStatus = 'UNKNOWN'`.

---

## 2. GPS Accuracy & Acceptance Criteria

| GPS Accuracy Range | Acceptance Classification | Action Required |
|---|---|---|
| **$\le 5.0$ meters** | **`HIGH_CONFIDENCE`** | Accepted directly for production doorway geocoding. |
| **$> 5.0$ and $\le 10.0$ meters** | **`MEDIUM_CONFIDENCE`** | Accepted; requires photographic verification of doorway orientation. |
| **$> 10.0$ and $\le 15.0$ meters** | **`LOW_CONFIDENCE`** | Flagged for confirmation; requires multiple averaged GPS sample readings. |
| **$> 15.0$ meters** | **`REJECTED`** | Rejected. Surveyor must wait for better satellite lock or use aerial anchor alignment. |

---

## 3. Standard Entrance Taxonomy

- **`MAIN_ENTRANCE`:** The primary public/student entrance portico or reception doorway with official institute signage.
- **`SECONDARY_ENTRANCE`:** Secondary student, faculty, or department wing entrances that remain open during academic hours.
- **`SERVICE_ENTRANCE`:** Loading dock, cafeteria kitchen delivery, or maintenance staff entrances.
- **`EMERGENCY_ENTRANCE`:** Dedicated fire egress or emergency-only doors (typically alarmed or push-bar only).
- **`HOSTEL_ENTRANCE`:** Security-monitored residential gates/receptions (e.g. KKGH-1, JCPGH-2).
- **`GATE_ACCESS`:** Campus perimeter gates (`GATE-01`, `GATE-02`, `GATE-03`).

---

## 4. Evidence & Photo Reference Standards

Photographic and documentary evidence should be stored as relative references in `notes` or `photoReference`:
- **Photo Framing:** Clear wide photograph showing the physical doorway, the building facade signage, and the immediately adjacent approach walkway.
- **File Naming Convention:** `field_photos/<facilityId>_<entranceId>_<timestamp>.jpg`
- **Evidence Types:** `FIELD_PHOTO`, `OFFICIAL_DOCUMENT`, `GIS_SOURCE`, `SURVEY_NOTE`.
