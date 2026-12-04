# CampusNav — Phase 7.1A.2.1: Master Inventory Reconciliation

## Strict Internal Consistency, Mathematical Audit & Canonical Taxonomy Alignment

### Charotar University of Science and Technology (CHARUSAT), Changa, Gujarat, India

---

## 1. Executive Summary & Reconciliation Objective

**Phase 7.1A.2.1** executes an internal mathematical and taxonomy reconciliation of the Complete CHARUSAT Campus Master Inventory produced in Phase 7.1A.2.

### Audit Findings & Root Cause Analysis:

1. **Reported vs. Actual Discrepancy Resolved**:
   - In Phase 7.1A.2, the executive summary reported `TOTAL AUTHORITATIVE LOCATIONS: 22` and categorized `NAVIGATION_DESTINATION: 17`.
   - However, enumerating the actual rows in the Phase 7.1A.2 table revealed **19 distinct Navigation Destinations** (a typographical counting error in the summary text).
   - Furthermore, the Phase 7.1A.2 text discussed additional standalone campus entities in prose (`Central Quadrangle Lawn`, `Campus Solar Substation`, and `Central Bus Bay & Parking Grounds`) that were not included as discrete rows in the 22-row table.
2. **Canonical Master Inventory Established**:
   - When all standalone physical campus locations from authoritative university sources are systematically enumerated with 1-to-1 zone mappings, the true total is **25 Master Standalone Locations** across 5 physical survey zones.
   - All internal department facilities and labs (such as `fac-cspit-ce-lab` and `fac-depstar-research-lab`) are explicitly categorized as **`SUPPORTING_FACILITY`** and decoupled via `parentLocationId` so they are not double-counted as independent exterior destinations.
3. **Final Status**: **`READY_FOR_PHYSICAL_SURVEY`**.

---

## 2. Original Phase 7.1A.2 Reported vs. Recalculated Counts

$$ \begin{aligned}
\text{Phase 7.1A.2 Reported Headline Total:} \quad &22 \\
\text{Phase 7.1A.2 Section 4 Table Rows:} \quad &22 \quad (19\text{ Nav Destinations} + 2\text{ Gates} + 1\text{ Cricket Ground}) \\
\text{Phase 7.1A.2 Prose Entities Omitted from Table:} \quad &3 \quad (\text{Bus Bay/Parking, Central Lawn, Solar Substation}) \\
\mathbf{Recalculated\ Master\ Standalone\ Total:} \quad &\mathbf{25} \\
\text{Arithmetic Difference:} \quad &+3 \\
\text{Sub-Unit Facilities (Internal to Parent Buildings):} \quad &3 \quad (\text{Tracked separately via } \texttt{parentLocationId})
\end{aligned}$$

---

## 3. Parent Destination vs. Sub-Unit Facility Decoupling

To eliminate any risk of double-counting, entities are divided into:
- **Master Standalone Entity**: A physically distinct outdoor building, campus access portal, or public amenity requiring an independent geographic centroid, exterior entrance survey, and pedestrian routing connection.
- **Supporting Sub-Unit Facility**: A department, laboratory, office, or amenity room located *inside* an existing parent building. Navigation terminates at the parent building's exterior entrance, supplemented by textual floor guidance.

```
┌────────────────────────────────────────────────────────┐
│ MASTER STANDALONE DESTINATION                          │
│ Chandubhai S. Patel Institute of Technology (bldg_cspit)│
│ (Counted in Master Total = 1)                          │
└────────────┬───────────────────────────────────────────┘
             │
             ├──► [SUB-UNIT] Computer Engg & AI Lab (fac-cspit-ce-lab)
             │    parentLocationId: "bldg_cspit" (Floor 2, West Wing)
             │
             └──► [SUB-UNIT] Mechanical Machine Shop (fac-cspit-mech-lab)
                  parentLocationId: "bldg_cspit" (Ground Floor Annex)
```

---

## 4. Canonical Reconciled Campus Master Inventory (25 Standalone Entities)

| # | Canonical Entity Name | Canonical ID | Primary Category | Official Code | Authoritative Source | Source Reference | Primary Survey Zone | Parent Location ID | Counted in Master Total? |
| :-: | :--- | :--- | :---: | :---: | :--- | :--- | :---: | :---: | :---: |
| **1** | Chandubhai S. Patel Institute of Technology | `bldg_cspit` | `NAVIGATION_DESTINATION` | `CSPIT` | `SRC_CHARUSAT_CAMPUS_MAP` | `ENTRY_CSPIT` | **Zone A** | *Self (Parent)* | **YES (1)** |
| **2** | Devang Patel Institute of Advance Technology & Research | `bldg_depstar` | `NAVIGATION_DESTINATION` | `DEPSTAR` | `SRC_CHARUSAT_CAMPUS_MAP` | `ENTRY_DEPSTAR` | **Zone A** | *Self (Parent)* | **YES (2)** |
| **3** | Smt. Chandaben Mohanbhai Patel Inst. of Computer Applications | `bldg_cmpica` | `NAVIGATION_DESTINATION` | `CMPICA` | `SRC_CHARUSAT_CAMPUS_MAP` | `ENTRY_CMPICA` | **Zone A** | *Self (Parent)* | **YES (3)** |
| **4** | Knowledge Resource Centre (Central Library) | `bldg_krc` | `NAVIGATION_DESTINATION` | `KRC` | `SRC_CHARUSAT_CAMPUS_MAP` | `ENTRY_KRC` | **Zone A** | *Self (Parent)* | **YES (4)** |
| **5** | Central Administrative Building (University HQ) | `bldg_admin` | `NAVIGATION_DESTINATION` | `ADMIN` | `SRC_CHARUSAT_CAMPUS_MAP` | `ENTRY_ADMIN` | **Zone A** | *Self (Parent)* | **YES (5)** |
| **6** | University Central Quadrangle Lawn & Fountain Garden | `amenity_central_lawn` | `PUBLIC_AMENITY` | `LAWN` | `SRC_CHARUSAT_ENV_SUSTAIN` | `SUSTAIN_CENTRAL_LAWN` | **Zone A** | *Self (Parent)* | **YES (6)** |
| **7** | Ramanbhai Patel College of Pharmacy | `bldg_rpcp` | `NAVIGATION_DESTINATION` | `RPCP` | `SRC_CHARUSAT_CAMPUS_MAP` | `ENTRY_RPCP` | **Zone B** | *Self (Parent)* | **YES (7)** |
| **8** | P. D. Patel Institute of Applied Sciences | `bldg_pdpias` | `NAVIGATION_DESTINATION` | `PDPIAS` | `SRC_CHARUSAT_CAMPUS_MAP` | `ENTRY_PDPIAS` | **Zone B** | *Self (Parent)* | **YES (8)** |
| **9** | Manikaka Topawala Institute of Nursing | `bldg_mtin` | `NAVIGATION_DESTINATION` | `MTIN` | `SRC_CHARUSAT_CAMPUS_MAP` | `ENTRY_MTIN` | **Zone B** | *Self (Parent)* | **YES (9)** |
| **10** | Ashok and Rita Patel Institute of Physiotherapy | `bldg_arip` | `NAVIGATION_DESTINATION` | `ARIP` | `SRC_CHARUSAT_CAMPUS_MAP` | `ENTRY_ARIP` | **Zone B** | *Self (Parent)* | **YES (10)** |
| **11** | B. D. Patel Institute of Paramedical Sciences | `bldg_bdips` | `NAVIGATION_DESTINATION` | `BDIPS` | `SRC_CHARUSAT_BOOKLET_2026` | `BOOKLET_PARAMEDICAL` | **Zone B** | *Self (Parent)* | **YES (11)** |
| **12** | CHARUSAT Hospital / Health Centre (CHRF) | `bldg_hospital` | `NAVIGATION_DESTINATION` | `CHRF` | `SRC_CHARUSAT_CAMPUS_MAP` | `ENTRY_HEALTHCARE` | **Zone B** | *Self (Parent)* | **YES (12)** |
| **13** | Indukaka Ipcowala Institute of Management | `bldg_i2im` | `NAVIGATION_DESTINATION` | `I2IM` | `SRC_CHARUSAT_CAMPUS_MAP` | `ENTRY_I2IM` | **Zone C** | *Self (Parent)* | **YES (13)** |
| **14** | Dr. K. C. Patel Research & Development Centre (KRADLE) | `bldg_kradle` | `NAVIGATION_DESTINATION` | `KRADLE` | `SRC_CHARUSAT_CAMPUS_MAP` | `ENTRY_KRADLE` | **Zone C** | *Self (Parent)* | **YES (14)** |
| **15** | CSPIT Central Engineering Workshop Complex | `bldg_workshop` | `NAVIGATION_DESTINATION` | `WORKSHOP` | `SRC_CHARUSAT_BOOKLET_2026` | `BOOKLET_CSPIT_LABS` | **Zone C** | *Self (Parent)* | **YES (15)** |
| **16** | University Food Court & Central Student Canteen | `fac-campus-food-court` | `NAVIGATION_DESTINATION` | `CANTEEN` | `SRC_CHARUSAT_BOOKLET_2026` | `BOOKLET_AMENITIES` | **Zone D** | *Self (Parent)* | **YES (16)** |
| **17** | University Sports Complex & Gymnasium | `fac-sports-pavilion` | `NAVIGATION_DESTINATION` | `SPORTS` | `SRC_CHARUSAT_BOOKLET_2026` | `BOOKLET_AMENITIES` | **Zone D** | *Self (Parent)* | **YES (17)** |
| **18** | University Cricket & Athletics Ground | `fac-cricket-ground` | `PUBLIC_AMENITY` | `GROUND` | `SRC_CHARUSAT_ENV_SUSTAIN` | `SUSTAIN_SPORTS_ZONE` | **Zone D** | *Self (Parent)* | **YES (18)** |
| **19** | CHARUSAT Boys Hostel Complex (Priyadarshini) | `bldg_hostel_boys` | `NAVIGATION_DESTINATION` | `HOSTEL_B` | `SRC_CHARUSAT_CAMPUS_MAP` | `ENTRY_HOSTELS` | **Zone D** | *Self (Parent)* | **YES (19)** |
| **20** | CHARUSAT Girls Hostel Complex (Sharda/Saraswati) | `bldg_hostel_girls` | `NAVIGATION_DESTINATION` | `HOSTEL_G` | `SRC_CHARUSAT_CAMPUS_MAP` | `ENTRY_HOSTELS` | **Zone D** | *Self (Parent)* | **YES (20)** |
| **21** | University Central Auditorium & Convocation Arena | `bldg_auditorium` | `NAVIGATION_DESTINATION` | `AUDITORIUM`| `SRC_CHARUSAT_BOOKLET_2026` | `BOOKLET_AUDITORIUM` | **Zone D** | *Self (Parent)* | **YES (21)** |
| **22** | Campus Main Entrance Gate 1 (Highway Axis) | `node_gate1` | `CAMPUS_ACCESS_POINT` | `GATE_1` | `SRC_CHARUSAT_HOW_TO_REACH` | `HOW_TO_REACH_GATE1` | **Zone E** | *Self (Parent)* | **YES (22)** |
| **23** | Eastern Health Campus Gate 2 | `node_gate2` | `CAMPUS_ACCESS_POINT` | `GATE_2` | `SRC_CHARUSAT_HOW_TO_REACH` | `HOW_TO_REACH_GATE2` | **Zone E** | *Self (Parent)* | **YES (23)** |
| **24** | Central Bus Bay & Student Commuter Parking Grounds | `fac_bus_bay_parking` | `CAMPUS_ACCESS_POINT` | `TRANSIT` | `SRC_CHARUSAT_HOW_TO_REACH` | `HOW_TO_REACH_BUS_BAY`| **Zone E** | *Self (Parent)* | **YES (24)** |
| **25** | Campus Solar Power Plant & Electric Substation | `restricted_solar_substation`| `RESTRICTED_AREA` | `SOLAR` | `SRC_CHARUSAT_ENV_SUSTAIN` | `SUSTAIN_SOLAR_ZONE` | **Zone E** | *Self (Parent)* | **YES (25)** |

---

## 5. Sub-Unit Facility Registry (Decoupled with Parent Reference)

| # | Facility Name | Facility ID | Primary Category | Parent Building ID | Floor / Wing Guidance | Tracked in Master Total? |
| :-: | :--- | :--- | :---: | :--- | :--- | :---: |
| **S1** | Computer Engineering Dept & AI Lab | `fac-cspit-ce-lab` | `SUPPORTING_FACILITY` | `bldg_cspit` | 2nd Floor, West Wing | **NO** (Child of #1) |
| **S2** | DEPSTAR Cloud & Data Analytics Lab | `fac-depstar-research-lab` | `SUPPORTING_FACILITY` | `bldg_depstar` | 3rd Floor, Main Wing | **NO** (Child of #2) |
| **S3** | Knowledge Resource Centre Directory Entry | `fac-central-library` | `SUPPORTING_FACILITY` | `bldg_krc` | Ground & 1st Floors | **NO** (Child of #4) |

---

## 6. Category Breakdown & Mathematical Reconciliation

The master inventory satisfies exact mathematical equality:

$$\begin{aligned}
\text{NAVIGATION\_DESTINATION} &= 19 \\
\text{CAMPUS\_ACCESS\_POINT} &= 3 \\
\text{PUBLIC\_AMENITY} &= 2 \\
\text{RESTRICTED\_AREA} &= 1 \\
\text{INFORMATION\_ONLY} &= 0 \\
\hline
\mathbf{Total\ Master\ Standalone\ Entities} &= \mathbf{19 + 3 + 2 + 1 = 25} \\
\text{SUPPORTING\_FACILITY (Decoupled Sub-Units)} &= 3 \\
\hline
\mathbf{Total\ Tracked\ Inventory\ Records} &= \mathbf{25 + 3 = 28}
\end{aligned}$$

---

## 7. Zone Membership Audit & Breakdown

Every master entity belongs to **exactly one** primary survey zone:

| Survey Zone | Zone Description | Included Standalone Entity IDs | Zone Count |
| :--- | :--- | :--- | :---: |
| **Zone A** | Central Academic & Knowledge Quadrangle | `bldg_cspit`, `bldg_depstar`, `bldg_cmpica`, `bldg_krc`, `bldg_admin`, `amenity_central_lawn` | **6** |
| **Zone B** | Healthcare & Applied Sciences Complex | `bldg_rpcp`, `bldg_pdpias`, `bldg_mtin`, `bldg_arip`, `bldg_bdips`, `bldg_hospital` | **6** |
| **Zone C** | Management, Research & Engineering Extensions | `bldg_i2im`, `bldg_kradle`, `bldg_workshop` | **3** |
| **Zone D** | Student Living, Amenities & Athletics | `fac-campus-food-court`, `fac-sports-pavilion`, `fac-cricket-ground`, `bldg_hostel_boys`, `bldg_hostel_girls`, `bldg_auditorium` | **6** |
| **Zone E** | Perimeter Infrastructure, Transit & Campus Gates | `node_gate1`, `node_gate2`, `fac_bus_bay_parking`, `restricted_solar_substation` | **4** |
| **TOTAL** | **Full CHARUSAT Campus** | *(All 25 unique master entities)* | **25** |

---

## 8. Physical Field Survey Implications

Following this reconciliation, the physical survey workload across all 5 zones is deterministically bounded:

| Survey Workstream | Target Quantity | Survey Method & Standards |
| :--- | :---: | :--- |
| **Physical Destination Centroids** | **19** | Stationary Android GPS observation ($\le 15\text{ m}$ / $\le 10\text{ m}$ accuracy) |
| **Campus Access Point Surveys** | **3** | Gate portal coordinates & road interface observations |
| **Public Amenity Boundary Points** | **2** | Perimeter / entry node GPS observations |
| **Restricted Area Safety Markers** | **1** | Perimeter boundary marker (non-navigable) |
| **Exterior Entrance Threshold Surveys** | **22+** | Ground doorway coordinate ($\le 10\text{ m}$), clear width ($\ge 32\text{ in}$), threshold rise ($\le 13\text{ mm}$), ramp gradient ($\le 1:12$) |
| **Interconnecting Pedestrian Paths** | **25+ segments** | LineString walk traces, surface classification, path width ($\ge 900\text{ mm}$) |

---

## 9. Final Phase Determination

$$\mathbf{FINAL\ DECISION:\ READY\_FOR\_PHYSICAL\_SURVEY}$$
$$
