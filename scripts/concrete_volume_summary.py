"""
Structural Concrete Volume & Grade Summary
------------------------------------------
Reads a CSV schedule exported from Revit/Tekla/BIM and aggregates concrete
volume (m3) by concrete grade for rapid QA and low-carbon design checks.
"""

import csv
from collections import defaultdict
from pathlib import Path


def summarise_concrete_volume(csv_path):
    totals = defaultdict(float)
    with Path(csv_path).open(newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            grade = (row.get("Concrete_Grade") or "Unspecified").strip()
            volume = float(row.get("Volume_m3") or 0.0)
            totals[grade] += volume
    return dict(sorted(totals.items()))


if __name__ == "__main__":
    sample_rows = [
        {"Concrete_Grade": "C32/40", "Volume_m3": "48.5"},
        {"Concrete_Grade": "C40/50", "Volume_m3": "112.0"},
        {"Concrete_Grade": "C32/40", "Volume_m3": "19.25"},
    ]
    summary = defaultdict(float)
    for r in sample_rows:
        summary[r["Concrete_Grade"]] += float(r["Volume_m3"])
    print("Concrete summary (m3):", dict(summary))
