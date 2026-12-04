#!/usr/bin/env python3
"""
CHARUSAT Campus GIS Prototype - Overture Maps Data Acquisition Script.
Downloads official Overture Maps datasets for the CHARUSAT AOI:
- Bounding Box: West=72.815, South=22.596, East=72.826, North=22.607
- Datasets: building, segment, connector
- Output: GeoJSON format in tools/charusat-gis/raw/overture/
"""

import sys
import shutil
import subprocess
from pathlib import Path

# AOI Coordinates for CHARUSAT University Campus, Changa, Gujarat, India
AOI_BBOX = "72.815,22.596,72.826,22.607"

SCRIPT_DIR = Path(__file__).resolve().parent
BASE_DIR = SCRIPT_DIR.parent
RAW_OVERTURE_DIR = BASE_DIR / "raw" / "overture"

DATASETS = [
    {"type": "building", "output": RAW_OVERTURE_DIR / "buildings.geojson"},
    {"type": "segment", "output": RAW_OVERTURE_DIR / "transport_segments.geojson"},
    {"type": "connector", "output": RAW_OVERTURE_DIR / "transport_connectors.geojson"},
]

def check_cli():
    """Verify if overturemaps is available via uvx or direct PATH."""
    if shutil.which("overturemaps"):
        return ["overturemaps"]
    if shutil.which("uvx"):
        return ["uvx", "overturemaps"]
    print("ERROR: Neither 'overturemaps' nor 'uvx' found in PATH.", file=sys.stderr)
    print("Please install overturemaps CLI via 'pip install overturemaps' or 'uv tool install overturemaps'.", file=sys.stderr)
    sys.exit(1)

def download_dataset(cli_cmd, dataset_type, output_path):
    print(f"\n=======================================================")
    print(f"Downloading Overture dataset: {dataset_type}")
    print(f"Target: {output_path}")
    print(f"AOI BBox: {AOI_BBOX}")
    print(f"=======================================================")
    
    output_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = cli_cmd + [
        "download",
        "--bbox", AOI_BBOX,
        "-f", "geojson",
        "-t", dataset_type,
        "-o", str(output_path),
    ]
    
    print(f"Executing: {' '.join(cmd)}")
    result = subprocess.run(cmd, capture_output=False)
    if result.returncode != 0:
        print(f"ERROR: Failed to download dataset '{dataset_type}' (exit code {result.returncode})", file=sys.stderr)
        sys.exit(result.returncode)
    print(f"SUCCESS: Saved {output_path} ({output_path.stat().st_size:,} bytes)")

def main():
    cli_cmd = check_cli()
    print("Using Overture Maps CLI:", " ".join(cli_cmd))
    RAW_OVERTURE_DIR.mkdir(parents=True, exist_ok=True)
    
    for item in DATASETS:
        download_dataset(cli_cmd, item["type"], item["output"])
    
    print("\nAll Overture Maps datasets successfully acquired.")

if __name__ == "__main__":
    main()
