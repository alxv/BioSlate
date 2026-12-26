#!/usr/bin/env python3
"""Download CC-BY / CC0 SciDraw SVGs into raw-assets/scidraw."""

from __future__ import annotations

import json
import pathlib
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from urllib.parse import urlencode

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from labware import looks_like_labware

ROOT = pathlib.Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "raw-assets" / "scidraw"
METADATA_PATH = RAW_DIR / "metadata.json"
API_BASE = "https://scidraw.io/api/v1/drawings/"
DOWNLOAD_WORKERS = 8
MIN_ICONS = 80

LICENSE_MAP = {
    "cc-by": ("CC-BY-4.0", "https://creativecommons.org/licenses/by/4.0/"),
    "cc-by-4.0": ("CC-BY-4.0", "https://creativecommons.org/licenses/by/4.0/"),
    "cc0": ("CC0", "https://creativecommons.org/publicdomain/zero/1.0/"),
    "cc-zero": ("CC0", "https://creativecommons.org/publicdomain/zero/1.0/"),
    "cc-0": ("CC0", "https://creativecommons.org/publicdomain/zero/1.0/"),
}

CATEGORY_MAP = {
    "mouse": "Model Organisms",
    "rat": "Model Organisms",
    "fish": "Model Organisms",
    "drosophila": "Model Organisms",
    "bird": "Model Organisms",
    "cell": "Cells",
    "human": "Clinical & Anatomy",
}

LAB_KEYWORDS = (
    "syringe",
    "pipette",
    "pipettor",
    "tube",
    "flask",
    "beaker",
    "petri",
    "dish",
    "microscope",
    "centrifuge",
    "plate",
    "balance",
    "gel",
    "blot",
    "needle",
    "vial",
    "bottle",
    "incubator",
    "hood",
    "glove",
    "scale",
    "slide",
    "coverslip",
    "forceps",
    "scalpel",
)
NUCLEIC_KEYWORDS = ("dna", "rna", "plasmid", "chromosome", "nucleotide")
CELL_KEYWORDS = ("bacteria", "bacterium", "virus", "cell", "macrophage", "neuron", "mitochond")
ORGANISM_KEYWORDS = ("mouse", "rat", "fish", "zebrafish", "drosophila", "fly", "bird", "frog", "worm", "c elegans")
CLINICAL_KEYWORDS = ("brain", "heart", "liver", "lung", "kidney", "human", "skull", "spine")
ARROW_KEYWORDS = ("arrow",)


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


def classify_other(name: str) -> str | None:
    lowered = name.lower()
    if any(keyword in lowered for keyword in ARROW_KEYWORDS):
        return "Arrows & Pathways"
    if any(keyword in lowered for keyword in LAB_KEYWORDS):
        return "Lab Equipment"
    if any(keyword in lowered for keyword in NUCLEIC_KEYWORDS):
        return "Nucleic Acids"
    if any(keyword in lowered for keyword in CELL_KEYWORDS):
        return "Cells"
    if any(keyword in lowered for keyword in ORGANISM_KEYWORDS):
        return "Model Organisms"
    if any(keyword in lowered for keyword in CLINICAL_KEYWORDS):
        return "Clinical & Anatomy"
    return None


def bioslate_category(drawing: dict[str, object]) -> str | None:
    name = str(drawing.get("name") or "")
    if looks_like_labware(name):
        return "Lab Equipment"
    slug = str(drawing.get("category_slug") or "")
    mapped = CATEGORY_MAP.get(slug)
    if mapped:
        return mapped
    if slug == "other":
        return classify_other(name)
    return None


def list_drawings() -> list[dict[str, object]]:
    drawings: list[dict[str, object]] = []
    url = f"{API_BASE}?{urlencode({'is_vector': 'true'})}"
    while url:
        payload = json.loads(curl(url).decode("utf-8"))
        results = payload.get("results", [])
        if not isinstance(results, list):
            raise SystemExit("SciDraw API returned an unexpected payload")
        drawings.extend(item for item in results if isinstance(item, dict))
        next_url = payload.get("next")
        url = str(next_url).replace("http://", "https://") if next_url else ""
    return drawings


def download_svg(url: str, dest: pathlib.Path) -> None:
    if dest.exists() and dest.stat().st_size > 0:
        return
    curl(url.replace("http://", "https://"), dest)


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    drawings = list_drawings()
    jobs: list[tuple[dict[str, object], str, str, pathlib.Path]] = []
    seen_ids: set[str] = set()

    for drawing in drawings:
        license_key = str(drawing.get("license") or "").lower()
        if license_key not in LICENSE_MAP:
            continue
        if str(drawing.get("image_type") or "").lower() != "svg":
            continue
        category = bioslate_category(drawing)
        image_url = str(drawing.get("image_url") or "")
        slug = str(drawing.get("slug") or "")
        if not category or not image_url or not slug:
            continue
        icon_id = f"scidraw-{slugify(slug)}"
        if icon_id in seen_ids:
            continue
        seen_ids.add(icon_id)
        jobs.append((drawing, category, icon_id, RAW_DIR / f"{icon_id}.svg"))

    metadata: list[dict[str, object]] = []
    missing: list[str] = []
    with ThreadPoolExecutor(max_workers=DOWNLOAD_WORKERS) as pool:
        futures = {
            pool.submit(download_svg, str(drawing.get("image_url")), dest): (drawing, category, icon_id, dest)
            for drawing, category, icon_id, dest in jobs
        }
        for future in as_completed(futures):
            drawing, category, icon_id, dest = futures[future]
            try:
                future.result()
            except Exception as error:  # noqa: BLE001 - keep seeding if one drawing 404s
                missing.append(f"{drawing.get('name')} ({error})")
                continue

            license_id, license_url = LICENSE_MAP[str(drawing.get("license")).lower()]
            author_info = drawing.get("primary_author")
            author = "SciDraw"
            if isinstance(author_info, dict) and author_info.get("full_name"):
                author = str(author_info["full_name"]).strip()
            doi = str(drawing.get("doi") or "")
            tags = [
                str(drawing.get("name") or "").lower(),
                str(drawing.get("category_slug") or ""),
                category.lower(),
                author.lower(),
                "scidraw",
            ]
            if doi:
                tags.append(doi.lower())
            metadata.append(
                {
                    "file": dest.name,
                    "id": icon_id,
                    "name": str(drawing.get("name") or icon_id),
                    "category": category,
                    "tags": tags,
                    "source": "SciDraw",
                    "author": author,
                    "license": license_id,
                    "licenseUrl": license_url,
                    "recolorable": False,
                }
            )
            print(f"ready {dest.name}")

    metadata.sort(key=lambda row: str(row["id"]))
    METADATA_PATH.write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {len(metadata)} SciDraw metadata rows")
    if missing:
        print(f"skipped {len(missing)} SciDraw downloads")
        for name in missing[:40]:
            print(f"  - {name}")
    if len(metadata) < MIN_ICONS:
        raise SystemExit(f"Expected at least {MIN_ICONS} SciDraw icons, found {len(metadata)}")


if __name__ == "__main__":
    main()
