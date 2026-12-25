"""Label files: one CSV per annotator with sentence_id, label, progress.

python labels.py from-studio export.json out.csv   # Label Studio "JSON-MIN" export → CSV
python labels.py check labels.csv                  # validate against data/sentences.csv
python labels.py agree a.csv b.csv                 # Cohen's kappa and progress agreement
"""

import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path

from common import DATA

PHASES = {"dau", "giua", "cuoi", "end", "unknown"}
MIN_KAPPA, MIN_PROGRESS = 0.6, 0.7
Labels = dict[str, tuple[int, str]]


def valid_progress(value: str) -> bool:
    return value in PHASES or bool(re.fullmatch(r"S\d+E\d+|\d+", value))


def read_labels(path: str | Path) -> Labels:
    with Path(path).open(encoding="utf-8-sig", newline="") as f:
        return {r["sentence_id"]: (int(r["label"]), r["progress"]) for r in csv.DictReader(f)}


def problems(labels: Labels, sentence_ids: set[str]) -> list[str]:
    out = []
    for sid, (label, progress) in labels.items():
        if sid not in sentence_ids:
            out.append(f"{sid}: unknown sentence")
        if label not in (0, 1, 2):
            out.append(f"{sid}: label {label}")
        if label == 0 and progress:
            out.append(f"{sid}: label 0 must not have progress")
        if label > 0 and not valid_progress(progress):
            out.append(f"{sid}: progress {progress!r}")
    return out


def kappa(a: list[int], b: list[int]) -> float:
    """Cohen's kappa, unweighted."""
    n = len(a)
    observed = sum(x == y for x, y in zip(a, b, strict=True)) / n
    ca, cb = Counter(a), Counter(b)
    expected = sum(ca[k] * cb[k] for k in ca) / n**2
    return 1.0 if expected == 1 else (observed - expected) / (1 - expected)


def agreement(a: Labels, b: Labels) -> dict:
    shared = sorted(a.keys() & b.keys())
    if not shared:
        raise SystemExit("The two files share no sentences")
    both = [s for s in shared if a[s][0] > 0 and b[s][0] > 0]
    same = sum(a[s][1] == b[s][1] for s in both)
    return {
        "sentences": len(shared),
        "kappa": kappa([a[s][0] for s in shared], [b[s][0] for s in shared]),
        "progress_match": same / len(both) if both else None,
        "disagreements": [s for s in shared if a[s][0] != b[s][0]],
    }


def from_studio(export: str, out: str) -> None:
    with Path(out).open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["sentence_id", "label", "progress"])
        for task in json.loads(Path(export).read_text(encoding="utf-8")):
            kind = task.get("progress_kind", "")
            progress = task.get("progress_value", "") if kind in ("episode", "chapter") else kind
            writer.writerow([task["sentence_id"], task["label"], progress])


def main(argv: list[str]) -> None:
    match argv:
        case ["from-studio", export, out]:
            from_studio(export, out)
        case ["check", path]:
            with (DATA / "sentences.csv").open(encoding="utf-8-sig", newline="") as f:
                ids = {r["sentence_id"] for r in csv.DictReader(f)}
            labels = read_labels(path)
            found = problems(labels, ids)
            print("\n".join(found[:50]) or "OK")
            print(
                f"{len(labels)}/{len(ids)} labelled", dict(Counter(v[0] for v in labels.values()))
            )
            if found:
                raise SystemExit(1)
        case ["agree", a, b]:
            result = agreement(read_labels(a), read_labels(b))
            print(f"{result['sentences']} sentences, kappa {result['kappa']:.3f} (>= {MIN_KAPPA})")
            match_ = result["progress_match"]
            shown = "n/a" if match_ is None else f"{match_:.0%}"
            print(f"progress match {shown} (>= {MIN_PROGRESS:.0%})")
            print("Discuss:", *result["disagreements"][:50])
        case _:
            raise SystemExit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
