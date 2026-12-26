"""Name heuristics for filing laboratory labware into Lab Equipment."""

from __future__ import annotations

import re

LABWARE_PHRASES = (
    "well plate",
    "wellplate",
    "multiwell",
    "pcr plate",
    "petri",
    "erlenmeyer",
    "culture flask",
    "microtube",
    "centrifuge",
    "microscope",
    "pipette",
    "pipettor",
    "bunsen",
    "counting chamber",
    "counting raster",
    "cell scraper",
    "cell culture equipment",
    "cell cultuure",
    "glass slide",
    "wooden clamp",
    "eppendorf",
    "falcon tube",
    "falcon 15",
    "falcon 50",
    "15 falcon",
    "50 falcon",
    "falcon label",
    "bottle medium",
    "media bottle",
    "agarose gel",
    "electrophoresis",
    "pacbio",
    "cryo vial",
    "cryovial",
    "activity monitor",
    "mouse cage",
    "home cage",
    "homecage",
    "syringe",
    "beaker",
    "autoclave",
    "incubator",
    "thermocycler",
    "spectrophotometer",
    "culture loop",
    "cotton swab",
    "cotton swap",
    "biosafety",
    "fume hood",
    "laminar flow",
)

LABWARE_EXCLUDE = (
    "platelet",
    "hooded",
    "cell balance",
    "cell imbalance",
    "falcon conidia",
    "falcon sorbitol",
)

TUBE_PATTERN = re.compile(r"\b(?:micro)?tubes?\b")
ORGANISM_SOURCE_CATEGORIES = frozenset({"Animals", "Plants_Algae", "Procedures"})


def normalize_icon_name(name: str) -> str:
    return name.lower().replace("_", " ").replace("-", " ")


def looks_like_labware(name: str) -> bool:
    lowered = normalize_icon_name(name)
    if any(token in lowered for token in LABWARE_EXCLUDE):
        return False
    if any(phrase in lowered for phrase in LABWARE_PHRASES):
        return True
    return TUBE_PATTERN.search(lowered) is not None
