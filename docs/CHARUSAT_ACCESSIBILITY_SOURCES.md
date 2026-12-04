# CHARUSAT Campus Accessibility Sources & Audit Data

> [!IMPORTANT]
> **Phase 3.5 Accessibility Source Decoupling Audit**: This document details official access audit findings for CHARUSAT buildings. It explicitly decouples **accessibility attribute evidence** (ramps, elevators, braille signage) from **geographic location evidence** (GPS coordinates).

---

## 1. Executive Summary & Policy Boundary

CHARUSAT University enforces barrier-free campus policies overseen by the Equal Opportunity Cell (EOC) and Internal Quality Assurance Cell (IQAC).

Official access audits establish the existence of ramps, elevators, accessible restrooms, and tactile paving at constituent institutes (CSPIT, DEPSTAR, KRC, ADMIN). However, **these audit documents do not record WGS84 GPS latitude/longitude coordinates for these physical features**.

---

## 2. Decoupled Evidence Matrix

| Institute       | Accessibility Feature          | Attribute Evidence (Audit Source)    | Geographic GPS Coordinate Evidence      | Coordinate Verification Status |
| :-------------- | :----------------------------- | :----------------------------------- | :-------------------------------------- | :----------------------------- |
| **CSPIT**       | Ground Floor Entrance Ramp     | `Access_Audit_CSPIT.pdf` Section 3.1 | **MISSING** (No GPS recorded in audit)  | `UNVERIFIED`                   |
| **CSPIT**       | Central Atrium Elevator        | `Access_Audit_CSPIT.pdf` Section 4.2 | **MISSING** (Indoor location text only) | `UNVERIFIED`                   |
| **CSPIT**       | Ground Floor Accessible Toilet | `Access_Audit_CSPIT.pdf` Section 5.1 | **MISSING** (Corridor text only)        | `UNVERIFIED`                   |
| **DEPSTAR**     | Main Entrance Glass Door Ramp  | `CHARUSAT_EOC_AUDIT_2025` Page 4     | **MISSING** (No GPS recorded in audit)  | `UNVERIFIED`                   |
| **DEPSTAR**     | Passenger Elevator             | `CHARUSAT_EOC_AUDIT_2025` Page 5     | **MISSING** (Indoor location text only) | `UNVERIFIED`                   |
| **KRC Library** | Reading Hall Entry Ramp        | `CHARUSAT_EOC_AUDIT_2025` Page 8     | **MISSING** (No GPS recorded in audit)  | `UNVERIFIED`                   |
| **Admin Block** | Main Portico Ramp              | `CHARUSAT_EOC_AUDIT_2025` Page 2     | **MISSING** (No GPS recorded in audit)  | `UNVERIFIED`                   |

---

## 3. Required Field Verification Procedures for Accessibility

To transition accessibility features from `UNVERIFIED` to `VERIFIED`:

1. **Ramp Footing Coordinate Collection**: Handheld RTK-GPS survey team must record 2D WGS84 point coordinates at the base of each audited entrance ramp.
2. **Gradient Measurement**: Measure physical slope ratio (e.g. 1:12 slope compliance) and clear width (minimum 1200mm / 48 inches).
3. **Door Threshold Inspection**: Verify threshold step height is strictly <= 13mm (0.5 inches) and door clear width >= 815mm (32 inches).
4. **Linking Attribute to Geometry**: Map the verified GPS point to `ExteriorEntrance.coordinates` and set `isAccessibilityCompatible: true` with `verificationStatus: LocationVerificationStatus.VERIFIED`.
