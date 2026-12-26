#!/usr/bin/env python3
"""Download licensed Bioicons SVGs into raw-assets/bioicons."""

from __future__ import annotations

import json
import pathlib
import subprocess
import sys
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from labware import ORGANISM_SOURCE_CATEGORIES, looks_like_labware

ROOT = pathlib.Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "raw-assets" / "bioicons"
CATALOG_PATH = RAW_DIR / "icons.json"
METADATA_PATH = RAW_DIR / "metadata.json"
CATALOG_URL = "https://raw.githubusercontent.com/duerrsimon/bioicons/main/static/icons/icons.json"
SVG_BASE = "https://raw.githubusercontent.com/duerrsimon/bioicons/main/static/icons"
DOWNLOAD_WORKERS = 12
MIN_ICONS = 400

LICENSE_MAP = {
    "cc-0": ("CC0", "https://creativecommons.org/publicdomain/zero/1.0/"),
    "cc-by-4.0": ("CC-BY-4.0", "https://creativecommons.org/licenses/by/4.0/"),
    "cc-by-3.0": ("CC-BY-3.0", "https://creativecommons.org/licenses/by/3.0/"),
    "mit": ("MIT", "https://opensource.org/licenses/MIT"),
}

CATEGORY_MAP = {
    "Lab_apparatus": "Lab Equipment",
    "Cell_culture": "Cells",
    "Chemistry": "Lab Equipment",
    "Safety_symbols": "Lab Equipment",
    "Imaging": "Lab Equipment",
    "Animals": "Model Organisms",
    "Plants_Algae": "Model Organisms",
    "Procedures": "Model Organisms",
    "Microbiology": "Cells",
    "Cell_types": "Cells",
    "Cell_lines": "Cells",
    "Viruses": "Cells",
    "Parasites": "Cells",
    "Intracellular_components": "Organelles",
    "Extracellular_matrix": "Organelles",
    "Nucleic_acids": "Nucleic Acids",
    "Genetics": "Nucleic Acids",
    "Genomics": "Nucleic Acids",
    "Epigenetics": "Nucleic Acids",
    "Molecular_Biology": "Nucleic Acids",
    "Receptors_channels": "Proteins & Receptors",
    "Amino-Acids": "Proteins & Receptors",
    "Peptides": "Proteins & Receptors",
    "Cell_membrane": "Proteins & Receptors",
    "Molecular_modelling": "Proteins & Receptors",
    "Nanotechnology": "Proteins & Receptors",
    "Human_physiology": "Clinical & Anatomy",
    "Blood_Immunology": "Clinical & Anatomy",
    "Tissues": "Clinical & Anatomy",
    "Oncology": "Clinical & Anatomy",
    "Neuroscience": "Clinical & Anatomy",
    "People-Other": "Clinical & Anatomy",
}

LAB_CULTURE_KEYWORDS = (
    "plate",
    "flask",
    "dish",
    "tube",
    "pipette",
    "bottle",
    "vial",
    "incubator",
    "bioreactor",
    "hood",
    "shaker",
    "media",
    "culture-loop",
    "culture_loop",
    "cotton",
)

LAB_GENERAL_NAMES = {
    "magnifying-glass",
    "nitrile-gloves",
    "thermometer",
    "labbook",
    "mortar_adjust",
    "western_blotting",
    "western_two",
    "hand-washing",
    "scale-balanced",
    "stopwatch",
    "stopwatch-digital",
    "ventilator",
}


def curl(url: str, dest: pathlib.Path | None = None) -> bytes:
    last_error: Exception | None = None
    for attempt in range(4):
        try:
            result = subprocess.run(["curl", "-fsSL", url], check=True, capture_output=True)
            if dest is not None:
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(result.stdout)
            return result.stdout
        except subprocess.CalledProcessError as error:
            last_error = error
            time.sleep(0.4 * (attempt + 1))
    raise RuntimeError(f"Failed to download {url}") from last_error


def slugify(value: str) -> str:
    cleaned = "".join(ch.lower() if ch.isalnum() else "-" for ch in value)
    while "--" in cleaned:
        cleaned = cleaned.replace("--", "-")
    return cleaned.strip("-")


def display_name(value: str) -> str:
    return value.replace("_", " ").replace("-", " ")


def bioslate_category(item: dict[str, str]) -> str | None:
    source_category = str(item.get("category", ""))
    raw_name = str(item.get("name", ""))
    mapped = CATEGORY_MAP.get(source_category)
    category: str | None
    if source_category == "Cell_culture":
        name = raw_name.lower()
        category = "Lab Equipment" if any(keyword in name for keyword in LAB_CULTURE_KEYWORDS) else "Cells"
    elif mapped:
        category = mapped
    elif source_category != "General_items":
        category = None
    else:
        name = raw_name.lower()
        if name.startswith("arrow"):
            category = "Arrows & Pathways"
        elif name in LAB_GENERAL_NAMES:
            category = "Lab Equipment"
        else:
            category = None

    if (
        category
        and source_category not in ORGANISM_SOURCE_CATEGORIES
        and looks_like_labware(raw_name)
    ):
        return "Lab Equipment"
    return category


def load_catalog() -> list[dict[str, str]]:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    CATALOG_PATH.write_bytes(curl(CATALOG_URL))
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    if not isinstance(catalog, list):
        raise SystemExit("Bioicons icons.json must be a list")
    return catalog


def load_legacy_ids() -> dict[tuple[str, str], dict[str, str]]:
    if not METADATA_PATH.exists():
        return {}
    rows = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    legacy: dict[tuple[str, str], dict[str, str]] = {}
    if not isinstance(rows, list):
        return legacy
    for row in rows:
        if not isinstance(row, dict):
            continue
        icon_id = str(row.get("id", ""))
        author = str(row.get("author", ""))
        if icon_id.startswith("bioicons-") and author:
            legacy[(author, icon_id.removeprefix("bioicons-"))] = {
                "id": icon_id,
                "file": str(row.get("file", "")),
            }
    return legacy


def svg_url(item: dict[str, str]) -> str:
    author_folder = str(item["author"]).replace(" ", "_")
    parts = (str(item["license"]), str(item["category"]), author_folder, f"{item['name']}.svg")
    encoded = "/".join(urllib.parse.quote(part) for part in parts)
    return f"{SVG_BASE}/{encoded}"


def download_icon(item: dict[str, str], dest: pathlib.Path) -> None:
    if dest.exists() and dest.stat().st_size > 0:
        return
    curl(svg_url(item), dest)


def main() -> None:
    catalog = load_catalog()
    legacy = load_legacy_ids()
    selected: list[tuple[dict[str, str], str]] = []
    for item in catalog:
        if str(item.get("license")) not in LICENSE_MAP:
            continue
        category = bioslate_category(item)
        if category:
            selected.append((item, category))

    metadata: list[dict[str, object]] = []
    missing: list[str] = []
    seen_ids: set[str] = set()
    jobs: list[tuple[dict[str, str], str, str, pathlib.Path]] = []

    for item, category in selected:
        name_slug = slugify(str(item["name"]))
        author = str(item["author"])
        legacy_row = legacy.get((author, name_slug))
        icon_id = legacy_row["id"] if legacy_row else f"bioicons-{name_slug}-{slugify(author)}"
        if icon_id in seen_ids:
            icon_id = f"{icon_id}-{slugify(str(item['license']))}"
        if icon_id in seen_ids:
            continue
        seen_ids.add(icon_id)
        local_name = legacy_row["file"] if legacy_row and legacy_row["file"] else f"{icon_id.removeprefix('bioicons-')}.svg"
        jobs.append((item, category, icon_id, RAW_DIR / local_name))

    with ThreadPoolExecutor(max_workers=DOWNLOAD_WORKERS) as pool:
        futures = {pool.submit(download_icon, item, dest): (item, category, icon_id, dest) for item, category, icon_id, dest in jobs}
        for future in as_completed(futures):
            item, category, icon_id, dest = futures[future]
            try:
                future.result()
            except Exception as error:  # noqa: BLE001 - seed continues so one 404 does not abort the library
                missing.append(f"{item.get('name')} ({error})")
                continue

            license_id, license_url = LICENSE_MAP[str(item["license"])]
            source = "Servier Medical Art" if str(item["author"]) == "Servier" else "Bioicons"
            metadata.append(
                {
                    "file": dest.name,
                    "id": icon_id,
                    "name": display_name(str(item["name"])),
                    "category": category,
                    "tags": [
                        str(item["name"]).lower(),
                        str(item["category"]).lower().replace("_", " "),
                        category.lower(),
                        str(item["author"]).lower(),
                    ],
                    "source": source,
                    "author": str(item["author"]),
                    "license": license_id,
                    "licenseUrl": license_url,
                    "recolorable": source != "Servier Medical Art",
                }
            )
            print(f"ready {dest.name}")

    metadata.sort(key=lambda row: str(row["id"]))
    METADATA_PATH.write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {len(metadata)} Bioicons metadata rows")
    if missing:
        print(f"skipped {len(missing)} Bioicons downloads")
        for name in missing[:40]:
            print(f"  - {name}")
    if len(metadata) < MIN_ICONS:
        raise SystemExit(f"Expected at least {MIN_ICONS} Bioicons, found {len(metadata)}")


if __name__ == "__main__":
    main()
