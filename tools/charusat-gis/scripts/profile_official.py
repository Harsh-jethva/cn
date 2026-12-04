#!/usr/bin/env python3
"""
CHARUSAT Campus GIS Prototype - Phase 2B: Official Sources Profiler
Catalogues and profiles authoritative CHARUSAT campus geographic/reference material
located in tools/charusat-gis/raw/official/:
- campus-map/charusat_official_campus_map.jpg
- master-plan/Green_Audit_Report.pdf
- site-plan/charusat_site_plan_page31_Image181.jpg
- other/charusat_utilities_soakpits_plan_page22.jpg

Generates:
- output/official-sources-profile.json
- output/official-sources-profile.md
"""

import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from PIL import Image
from pypdf import PdfReader

SCRIPT_DIR = Path(__file__).resolve().parent
BASE_DIR = SCRIPT_DIR.parent
RAW_OFFICIAL_DIR = BASE_DIR / "raw" / "official"
OUTPUT_DIR = BASE_DIR / "output"

CAMPUS_MAP_FILE = RAW_OFFICIAL_DIR / "campus-map" / "charusat_official_campus_map.jpg"
GREEN_AUDIT_PDF = RAW_OFFICIAL_DIR / "master-plan" / "Green_Audit_Report.pdf"
SITE_PLAN_CAD = RAW_OFFICIAL_DIR / "site-plan" / "charusat_site_plan_page31_Image181.jpg"
UTILITIES_PLAN = RAW_OFFICIAL_DIR / "other" / "charusat_utilities_soakpits_plan_page22.jpg"

JSON_OUTPUT_FILE = OUTPUT_DIR / "official-sources-profile.json"
MD_OUTPUT_FILE = OUTPUT_DIR / "official-sources-profile.md"

AOI = {
    "west": 72.815,
    "south": 22.596,
    "east": 72.826,
    "north": 22.607,
}


def get_file_hash(filepath: Path) -> str:
    sha = hashlib.sha256()
    with open(filepath, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            sha.update(chunk)
    return sha.hexdigest()


def profile_official_sources():
    print(f"Profiling official CHARUSAT sources in: {RAW_OFFICIAL_DIR}")
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    sources_catalog = []

    # 1. Official Campus Map
    if CAMPUS_MAP_FILE.exists():
        with Image.open(CAMPUS_MAP_FILE) as im:
            w, h = im.size
            im_format = im.format
            im_mode = im.mode
        stat = CAMPUS_MAP_FILE.stat()
        sources_catalog.append({
            "id": "official_campus_map_2024",
            "title": "Official CHARUSAT University Campus & Healthcare Campus Map",
            "file_name": CAMPUS_MAP_FILE.name,
            "relative_path": str(CAMPUS_MAP_FILE.relative_to(BASE_DIR)).replace("\\", "/"),
            "file_size_bytes": stat.st_size,
            "sha256": get_file_hash(CAMPUS_MAP_FILE),
            "source_authority": "AUTHORITATIVE",
            "source_type": "Official Web Graphic / Vector-Raster Portal Asset",
            "source_url": "https://www.charusat.ac.in/_next/static/media/charusat-map.581645ae.jpg",
            "publisher": "Charotar University of Science and Technology (CHARUSAT)",
            "format": im_format,
            "dimensions": {"width_px": w, "height_px": h},
            "color_mode": im_mode,
            "geographic_content": {
                "campus_map": True,
                "master_site_plan": False,
                "named_buildings": True,
                "entrances_gates": True,
                "pedestrian_paths": True,
                "roads": True,
                "campus_boundaries": True,
                "scale_present": False,
                "coordinate_system": None,
                "north_arrow": False,
                "explicit_dimensions": False,
            },
            "key_features_identified": [
                "Division into Technology Zone (West) and Healthcare Campus (East)",
                "Central Administrative Building",
                "Indukaka Ipcowala Institute of Management (IIIM)",
                "Chandubhai S Patel Institute of Technology (CSPIT)",
                "Ramanbhai Patel College of Pharmacy (RPCP)",
                "P D Patel Institute of Applied Sciences (PDPIAS)",
                "Smt Chandaben Mohanbhai Patel Institute of Computer Applications (CMPICA)",
                "Hostel Complex: JCP Girls Hostel, Kalsons Kashiba Girls Hostel, Girls Hostel 3",
                "Charotar Institute of Nursing (MTIN)",
                "Ashok & Rita Patel Institute of Physiotherapy (ARIP)",
                "Charusat Hospital (Proposed 450-bed / 150-bed Phase 1)",
                "Main Entry Gate along Changa-Vadtal Road",
                "Connecting Ramol Road corridor",
                "Sports Complex oval & Lakefront Development Zone",
                "Hari Om Food Plaza & Workshop"
            ],
            "limitations": [
                "Stylized/schematic projection without WGS84 coordinates",
                "Lacks graphic scale bar or numerical scale",
                "No individual door entrance nodes"
            ]
        })

    # 2. Official Green Audit Report (PDF)
    if GREEN_AUDIT_PDF.exists():
        reader = PdfReader(str(GREEN_AUDIT_PDF))
        page_count = len(reader.pages)
        pdf_metadata = {k.strip("/"): str(v) for k, v in (reader.metadata or {}).items()}
        stat = GREEN_AUDIT_PDF.stat()
        sources_catalog.append({
            "id": "official_green_audit_report_2021",
            "title": "CHARUSAT Green Audit Report (NAAC Institutional Criterion VII 7.1.6)",
            "file_name": GREEN_AUDIT_PDF.name,
            "relative_path": str(GREEN_AUDIT_PDF.relative_to(BASE_DIR)).replace("\\", "/"),
            "file_size_bytes": stat.st_size,
            "sha256": get_file_hash(GREEN_AUDIT_PDF),
            "source_authority": "AUTHORITATIVE",
            "source_type": "Institutional Governance & Environmental Audit Report (PDF)",
            "source_url": "https://charusat.ac.in/documents/pdfs/data/7/7-1-6/Green_Audit_Report.pdf",
            "publisher": "CHARUSAT Green Audit Committee / Internal Quality Assurance Cell (IQAC)",
            "publication_year": 2021,
            "page_count": page_count,
            "pdf_metadata": pdf_metadata,
            "geographic_content": {
                "campus_map": True,
                "master_site_plan": True,
                "named_buildings": True,
                "entrances_gates": True,
                "pedestrian_paths": True,
                "roads": True,
                "campus_boundaries": True,
                "scale_present": True,
                "coordinate_system": None,
                "north_arrow": True,
                "explicit_dimensions": True,
            },
            "key_sections": {
                "Annexure-V (Pages 28-30)": "Built-up Area & Campus Land Allocation Schedule: 73 detailed ground-floor sq. meter listings",
                "Annexure-II / Fig 11 (Page 31)": "Master Plan CAD drawing by HCP Design and Project Management Pvt Ltd (Scale 1:1700)",
                "Fig 5 (Page 22)": "Technology Zone Site Plan showing soak pits, utilities, access roads, and building footprints",
                "Fig 12 (Page 36)": "Aerial Green Belt view of campus"
            },
            "land_allocation_summary": {
                "total_campus_land_acres": 120,
                "total_campus_land_sq_meters": 485623,
                "total_builtup_sq_meters": 140936.53,
                "campus_roads_sq_meters": 17235,
                "campus_lake_surface_sq_meters": 12140.6,
                "campus_lake_depth_meters": 2.5,
                "main_sports_ground_sq_meters": 21978,
                "main_entrance_gate_area_sq_meters": 77
            },
            "limitations": [
                "Compiled in multi-page PDF document",
                "Tabular built-up schedule lacks coordinates for individual polygon vertices"
            ]
        })

    # 3. HCP Architectural Master Plan (CAD Drawing)
    if SITE_PLAN_CAD.exists():
        with Image.open(SITE_PLAN_CAD) as im:
            w, h = im.size
            im_format = im.format
            im_mode = im.mode
        stat = SITE_PLAN_CAD.stat()
        sources_catalog.append({
            "id": "hcp_master_plan_cad_2011",
            "title": "Master Plan: Technology & Healthcare Zones, CHARUSAT Campus, Changa",
            "file_name": SITE_PLAN_CAD.name,
            "relative_path": str(SITE_PLAN_CAD.relative_to(BASE_DIR)).replace("\\", "/"),
            "file_size_bytes": stat.st_size,
            "sha256": get_file_hash(SITE_PLAN_CAD),
            "source_authority": "AUTHORITATIVE",
            "source_type": "Architectural Master Plan CAD Drawing (Raster Extraction)",
            "source_origin": "Extracted from Green_Audit_Report.pdf (Page 31, Fig 11 / Annexure II)",
            "publisher": "HCP Design and Project Management Pvt Ltd ('Paritosh', Usmanpura, Ahmedabad)",
            "date": "December 2011",
            "scale": "1:1700",
            "format": im_format,
            "dimensions": {"width_px": w, "height_px": h},
            "color_mode": im_mode,
            "geographic_content": {
                "campus_map": True,
                "master_site_plan": True,
                "named_buildings": True,
                "entrances_gates": True,
                "pedestrian_paths": True,
                "roads": True,
                "campus_boundaries": True,
                "scale_present": True,
                "coordinate_system": None,
                "north_arrow": True,
                "explicit_dimensions": True,
            },
            "key_features_identified": [
                "Drawn to engineering architectural scale 1:1700",
                "Explicit true North arrow indicator",
                "Precise polygon geometry for all institute wings and courtyards",
                "Internal radial pedestrian paths and central promenade ('CENTRAL VISTA')",
                "Explicit road width labels: 15m wide road, 10m wide road, 8m wide road",
                "Information & Security kiosk, Utility Entrance, Bus Bay, Passenger Disembark Area",
                "Circular sports ground, stormwater catchment lakes, thick grove buffers"
            ],
            "limitations": [
                "Does not contain embedded WGS84 geographic coordinates (requires affine GCP georeferencing)",
                "Master plan reflects 2011 baseline design; subsequent extensions require reconciliation with modern OSM/Overture footprints",
                "Specific entrance door leaves/latches are not shown as isolated vector points"
            ]
        })

    # 4. Technology Zone Utilities Site Plan
    if UTILITIES_PLAN.exists():
        with Image.open(UTILITIES_PLAN) as im:
            w, h = im.size
            im_format = im.format
            im_mode = im.mode
        stat = UTILITIES_PLAN.stat()
        sources_catalog.append({
            "id": "charusat_utilities_site_plan",
            "title": "Site Plan of CHARUSAT Mentioning Soak Pits, Sampling Points & Road Network",
            "file_name": UTILITIES_PLAN.name,
            "relative_path": str(UTILITIES_PLAN.relative_to(BASE_DIR)).replace("\\", "/"),
            "file_size_bytes": stat.st_size,
            "sha256": get_file_hash(UTILITIES_PLAN),
            "source_authority": "AUTHORITATIVE",
            "source_type": "Infrastructure Utility & Facilities Site Plan (Raster Extraction)",
            "source_origin": "Extracted from Green_Audit_Report.pdf (Page 22, Fig 5)",
            "publisher": "CHARUSAT Campus Civil & Infrastructure Maintenance Department",
            "format": im_format,
            "dimensions": {"width_px": w, "height_px": h},
            "color_mode": im_mode,
            "geographic_content": {
                "campus_map": True,
                "master_site_plan": True,
                "named_buildings": True,
                "entrances_gates": True,
                "pedestrian_paths": False,
                "roads": True,
                "campus_boundaries": True,
                "scale_present": False,
                "coordinate_system": None,
                "north_arrow": False,
                "explicit_dimensions": False,
            },
            "key_features_identified": [
                "Detailed vehicular spine road from Main Gate to Central Roundabout",
                "Northern loop road servicing hostels and wastewater treatment",
                "Accurate ground footprint outlines for all Technology Zone buildings",
                "Solid waste disposal locations and 34 soak pit infrastructure positions"
            ],
            "limitations": [
                "Greyscale scan without explicit numeric scale bar",
                "Restricted to Technology Zone (Healthcare Zone omitted)"
            ]
        })

    # Core evaluation questions
    questions_answers = {
        "q1_sources_found": [
            "Official CHARUSAT University Campus Map (Web asset, charusat.ac.in)",
            "CHARUSAT Green Audit Report PDF (NAAC Institutional Record, charusat.ac.in)",
            "HCP Architectural Master Plan CAD Drawing (Dec 2011, 1:1700 scale, from Green Audit Report)",
            "CHARUSAT Technology Zone Utility & Road Infrastructure Site Plan (from Green Audit Report)"
        ],
        "q2_downloadable": "YES. All identified sources are publicly available on charusat.ac.in and have been downloaded to tools/charusat-gis/raw/official/ without authentication barriers.",
        "q3_campus_maps": "Official Campus Map (charusat_official_campus_map.jpg) and Green Audit Report (Green_Audit_Report.pdf, pages 22, 31, 36).",
        "q4_master_site_plans": "HCP Master Plan Drawing (charusat_site_plan_page31_Image181.jpg, 1:1700) and Technology Zone Utility Site Plan (charusat_utilities_soakpits_plan_page22.jpg).",
        "q5_named_buildings": "YES. Both the Official Campus Map and Green Audit Report Annexure-V name all buildings (EE/EC Building-1, DEPSTAR Building-2, ME/CL Building-3, RPCP, PDPIAS, IIIM, CMPICA, ARIP, MTIN, Central Admin, Hostels 1-4, Canteen, etc.).",
        "q6_entrances_gates": "Campus perimeter gates are clearly documented ('MAIN ENTRY / MAIN GATE (E.C.C)', 'UTILITY ENTRANCE'). Individual building entrance door leaves are NOT designated as discrete coordinate points.",
        "q7_pedestrian_paths": "The HCP Master Plan (1:1700) clearly depicts internal radial pedestrian pathways, courtyards, and the central promenade ('CENTRAL VISTA').",
        "q8_roads": "YES. Both internal road alignments and surrounding public roads (Changa-Vadtal Road, Ramol Road, internal 15m/10m/8m wide roads) are documented with exact widths and aggregate surface area (17,235 sq. m.).",
        "q9_campus_boundaries": "YES. The complete 120-acre (485,623 sq. m.) perimeter boundary is clearly demarcated in the HCP Master Plan and Green Audit Report schedule.",
        "q10_scale_georeferencing": {
            "scale": "Master Plan provides explicit architectural scale of 1:1700.",
            "north_arrow": "Master Plan provides explicit true North orientation arrow.",
            "dimensions": "Master Plan specifies road widths (15m, 10m, 8m); Annexure-V specifies square meter built-up areas for 73 structures.",
            "coordinate_system": "NONE. No WGS84 or projected grid coordinates are embedded in official drawings. Georeferencing requires affine control-point alignment."
        },
        "q11_strongest_reference_building_identity": "Combined Green Audit Report Annexure-V Schedule (Pages 28-30) and Official Campus Map (charusat_official_campus_map.jpg). Annexure-V gives institutional legal naming, building numbering, and square meter footprints; the campus map provides definitive spatial placement and institute associations.",
        "q12_strongest_reference_campus_geometry": "HCP Architectural Master Plan (charusat_site_plan_page31_Image181.jpg) at scale 1:1700 with North arrow, precise building block polygon geometries, radial paths, and road widths.",
        "q13_missing_information": [
            "1. Direct WGS84 coordinates on CAD drawings (requires 2D Helmert/Affine georeferencing via GCPs).",
            "2. Discrete building entrance door locations (leaf doors/accessible portals).",
            "3. Indoor floor plans, room numbering, and multi-level vertical routing.",
            "4. As-built changes between 2011 CAD baseline and current 2024 campus construction.",
            "5. Walkway surface materials and physical wheelchair accessibility attributes."
        ]
    }

    # Comparison across datasets
    source_authority_hierarchy = [
        {
            "tier": "AUTHORITATIVE",
            "description": "Official CHARUSAT University published documentation and CAD drawings",
            "sources": [
                "Official Campus Map (charusat.ac.in)",
                "Green Audit Report & Annexure-V Built-up Schedule",
                "HCP Architectural Master Plan (1:1700)"
            ],
            "role": "Ground truth for canonical naming, building IDs, property boundaries, and design geometry."
        },
        {
            "tier": "SECONDARY",
            "description": "Crowdsourced and open geographic datasets",
            "sources": [
                "OpenStreetMap (charusat_raw.osm, roads, pedestrian_paths, pois, entrances)",
                "Overture Maps (buildings.geojson, transport_segments.geojson, transport_connectors.geojson)"
            ],
            "role": "Real-world WGS84 coordinate anchor points, physical road/path centerlines, and global spatial alignments."
        },
        {
            "tier": "DERIVED",
            "description": "Reconciled GIS layers produced in subsequent phases",
            "sources": [
                "Phase 2C Georeferenced Canonical Buildings Layer",
                "Phase 2C Reconciled Pedestrian & Road Graph"
            ],
            "role": "Fused navigation model combining authoritative names/shapes with secondary spatial coordinates."
        }
    ]

    profile_data = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "phase": "2B: Official CHARUSAT Source Acquisition & Profiling",
        "aoi": AOI,
        "sources_catalog": sources_catalog,
        "evaluation_answers": questions_answers,
        "source_authority_hierarchy": source_authority_hierarchy,
        "recommended_reconciliation_source": {
            "source_id": "hcp_master_plan_cad_2011",
            "file": "charusat_site_plan_page31_Image181.jpg",
            "paired_metadata_source": "official_green_audit_report_2021 (Annexure-V)",
            "rationale": "The HCP Master Plan is drawn to a true engineering scale (1:1700) with a North arrow and explicit road widths, providing unmatched polygon fidelity for building footprints and walkway corridors. When paired with Annexure-V's 73-item built-up area schedule, it provides 100% authoritative naming and geometric truth."
        }
    }

    # Write JSON output
    with open(JSON_OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(profile_data, f, indent=2)
    print(f"Wrote JSON profile to {JSON_OUTPUT_FILE}")

    # Generate Markdown Report
    generate_markdown_report(profile_data, MD_OUTPUT_FILE)
    print(f"Wrote Markdown report to {MD_OUTPUT_FILE}")


def generate_markdown_report(data: dict, output_file: Path):
    sources = data["sources_catalog"]
    answers = data["evaluation_answers"]
    rec = data["recommended_reconciliation_source"]

    md = []
    md.append("# CHARUSAT Campus GIS Prototype — Phase 2B: Official Sources Profile")
    md.append("")
    md.append(f"**Generated:** {data['generated_at']}")
    md.append("**Phase:** 2B — Official CHARUSAT Source Acquisition & Source Analysis")
    md.append(f"**AOI:** West `{data['aoi']['west']}`, South `{data['aoi']['south']}`, East `{data['aoi']['east']}`, North `{data['aoi']['north']}`")
    md.append("")
    md.append("> [!NOTE]")
    md.append("> This report profiles authoritative, officially published CHARUSAT University geographic and architectural reference documents acquired in Phase 2B. All files were downloaded directly from the official `charusat.ac.in` domain and are stored locally in `tools/charusat-gis/raw/official/`.")
    md.append("")
    md.append("---")
    md.append("")
    md.append("## 1. Catalog of Acquired Official Sources")
    md.append("")
    md.append("| # | Source Title | File Path | File Size | Source Authority | Format / Resolution | Provenance / URL |")
    md.append("|---|---|---|---|---|---|---|")
    for idx, s in enumerate(sources, 1):
        rel_path = s["relative_path"]
        size_kb = f"{s['file_size_bytes'] / 1024:,.1f} KB" if s["file_size_bytes"] < 1048576 else f"{s['file_size_bytes'] / 1048576:,.2f} MB"
        auth = s["source_authority"]
        fmt = f"{s.get('format', 'PDF')} ({s.get('dimensions', {}).get('width_px', '')}x{s.get('dimensions', {}).get('height_px', '')})" if "dimensions" in s else f"PDF ({s.get('page_count', '')} pages)"
        url = s.get("source_url") or s.get("source_origin")
        md.append(f"| {idx} | **{s['title']}** | `{rel_path}` | {size_kb} | `{auth}` | {fmt} | [{s.get('publisher', 'CHARUSAT')}]({url}) |")
    md.append("")

    md.append("---")
    md.append("")
    md.append("## 2. Source Details & Geographic Content Breakdown")
    md.append("")
    for s in sources:
        md.append(f"### {s['title']}")
        md.append(f"- **Identifier:** `{s['id']}`")
        md.append(f"- **Local File:** `{s['relative_path']}` ({s['file_size_bytes']:,} bytes)")
        md.append(f"- **SHA-256:** `{s['sha256']}`")
        md.append(f"- **Publisher:** {s.get('publisher')}")
        if "source_url" in s:
            md.append(f"- **Source URL:** {s['source_url']}")
        if "source_origin" in s:
            md.append(f"- **Origin:** {s['source_origin']}")
        if "scale" in s:
            md.append(f"- **Scale:** `{s['scale']}`")
        if "page_count" in s:
            md.append(f"- **Page Count:** {s['page_count']} pages")
        md.append("")
        md.append("**Geographic Checklist:**")
        geo = s["geographic_content"]
        md.append(f"- Campus Map: `{'Yes' if geo['campus_map'] else 'No'}`")
        md.append(f"- Master / Site Plan: `{'Yes' if geo['master_site_plan'] else 'No'}`")
        md.append(f"- Named Buildings: `{'Yes' if geo['named_buildings'] else 'No'}`")
        md.append(f"- Entrances / Gates: `{'Yes' if geo['entrances_gates'] else 'No'}`")
        md.append(f"- Pedestrian Paths: `{'Yes' if geo['pedestrian_paths'] else 'No'}`")
        md.append(f"- Roads: `{'Yes' if geo['roads'] else 'No'}`")
        md.append(f"- Campus Boundaries: `{'Yes' if geo['campus_boundaries'] else 'No'}`")
        md.append(f"- Engineering Scale / North Arrow: `{'Yes' if geo['scale_present'] else 'No'}`")
        md.append("")
        if "key_features_identified" in s:
            md.append("**Key Features:**")
            for feat in s["key_features_identified"]:
                md.append(f"- {feat}")
            md.append("")
        if "land_allocation_summary" in s:
            md.append("**Land & Infrastructure Metrics (from Annexure-V):**")
            for k, v in s["land_allocation_summary"].items():
                label = k.replace("_", " ").title()
                md.append(f"- **{label}:** {v:,}")
            md.append("")
        md.append("**Known Limitations:**")
        for lim in s["limitations"]:
            md.append(f"- {lim}")
        md.append("")

    md.append("---")
    md.append("")
    md.append("## 3. Evaluation Answers (Questions 1–13)")
    md.append("")
    md.append("### 1. Which official CHARUSAT geographic sources were found?")
    for item in answers["q1_sources_found"]:
        md.append(f"- {item}")
    md.append("")

    md.append("### 2. Which are directly downloadable?")
    md.append(answers["q2_downloadable"])
    md.append("")

    md.append("### 3. Which contain campus maps?")
    md.append(answers["q3_campus_maps"])
    md.append("")

    md.append("### 4. Which contain master/site plans?")
    md.append(answers["q4_master_site_plans"])
    md.append("")

    md.append("### 5. Which contain named buildings?")
    md.append(answers["q5_named_buildings"])
    md.append("")

    md.append("### 6. Which contain entrances/gates?")
    md.append(answers["q6_entrances_gates"])
    md.append("")

    md.append("### 7. Which contain pedestrian paths?")
    md.append(answers["q7_pedestrian_paths"])
    md.append("")

    md.append("### 8. Which contain roads?")
    md.append(answers["q8_roads"])
    md.append("")

    md.append("### 9. Which contain campus boundaries?")
    md.append(answers["q9_campus_boundaries"])
    md.append("")

    md.append("### 10. Which sources contain a scale, coordinate system, dimensions, or other georeferencing information?")
    scale_info = answers["q10_scale_georeferencing"]
    md.append(f"- **Architectural Scale:** {scale_info['scale']}")
    md.append(f"- **Orientation:** {scale_info['north_arrow']}")
    md.append(f"- **Dimensions:** {scale_info['dimensions']}")
    md.append(f"- **Coordinate System:** {scale_info['coordinate_system']}")
    md.append("")

    md.append("### 11. Which source appears to be the strongest authoritative reference for building identity?")
    md.append(answers["q11_strongest_reference_building_identity"])
    md.append("")

    md.append("### 12. Which source appears to be the strongest reference for campus geometry?")
    md.append(answers["q12_strongest_reference_campus_geometry"])
    md.append("")

    md.append("### 13. What information is still missing after Overture + OSM + official sources?")
    for item in answers["q13_missing_information"]:
        md.append(f"- {item}")
    md.append("")

    md.append("---")
    md.append("")
    md.append("## 4. Source Authority Hierarchy")
    md.append("")
    md.append("| Classification Tier | Description | Source Datasets | Role in CampusNav Pipeline |")
    md.append("|---|---|---|---|")
    for hier in data["source_authority_hierarchy"]:
        src_list = "<br>• ".join([""] + hier["sources"])
        md.append(f"| **`{hier['tier']}`** | {hier['description']} | {src_list} | {hier['role']} |")
    md.append("")

    md.append("---")
    md.append("")
    md.append("## 5. Recommended Authoritative Source for Phase 2C Reconciliation")
    md.append("")
    md.append(f"- **Primary Architectural Source:** `{rec['source_id']}` (`{rec['file']}`)")
    md.append(f"- **Paired Tabular Metadata Source:** `{rec['paired_metadata_source']}`")
    md.append(f"- **Rationale:** {rec['rationale']}")
    md.append("")
    md.append("> [!IMPORTANT]")
    md.append("> Phase 2B is complete. In accordance with strict engineering constraints, no routing graph has been generated, no coordinates fabricated, and no code in `apps/`, `services/`, or `packages/` has been modified. Phase 2C reconciliation will commence only after review.")

    with open(output_file, "w", encoding="utf-8") as f:
        f.write("\n".join(md) + "\n")


if __name__ == "__main__":
    profile_official_sources()
