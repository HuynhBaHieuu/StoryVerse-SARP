"""Clean the raw texts and write the shared files:

data/reviews.csv        review_id, work_id, work_title, work_type, source, text
data/sentences.csv      sentence_id, review_id, work_id, source, batch, position, sentence
data/label-studio-N.json  import files for Label Studio, one per labelling batch

python prepare.py --batch-sizes 2000 4000
"""

import argparse
import csv
import hashlib
import json
from collections import Counter

from common import DATA, RAW, fold, load_works, reject_reason, scrub, split_sentences


def read_raw() -> list[dict]:
    rows = []
    for path in sorted(RAW.glob("*.jsonl")):
        rows += [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]
    return rows


def clean(rows: list[dict], cap: int) -> tuple[list[dict], Counter]:
    """Drop junk and duplicates, then keep at most `cap` reviews per work (hash order)."""
    dropped: Counter = Counter()
    seen: set[str] = set()
    by_work: dict[str, list[dict]] = {}
    for row in rows:
        reason = reject_reason(row["text"])
        key = f"{row['work_id']}:{fold(row['text'])}"
        if not reason and key in seen:
            reason = "duplicate"
        if reason:
            dropped[reason] += 1
            continue
        seen.add(key)
        by_work.setdefault(row["work_id"], []).append({**row, "text": scrub(row["text"])})
    kept = []
    for items in by_work.values():
        items.sort(key=lambda r: r["review_id"])
        dropped["over_cap"] += max(0, len(items) - cap)
        kept += items[:cap]
    return kept, dropped


def to_sentences(reviews: list[dict], batch_sizes: list[int]) -> list[dict]:
    """Split into sentences and assign whole reviews to labelling batches, works mixed evenly."""
    order = sorted(reviews, key=lambda r: hashlib.sha256(r["review_id"].encode()).hexdigest())
    out: list[dict] = []
    batch, used = 1, 0
    for review in order:
        if batch < len(batch_sizes) and used >= batch_sizes[batch - 1]:
            batch, used = batch + 1, 0
        for i, sentence in enumerate(split_sentences(review["text"])):
            out.append(
                {
                    "sentence_id": f"{review['review_id']}-{i:03d}",
                    "review_id": review["review_id"],
                    "work_id": review["work_id"],
                    "source": review["source"],
                    "batch": batch,
                    "position": i,
                    "sentence": sentence,
                }
            )
            used += 1
    return out


def write_csv(name: str, rows: list[dict], fields: list[str]) -> None:
    # utf-8-sig so that Excel shows Vietnamese correctly.
    with (DATA / name).open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cap", type=int, default=400, help="most reviews per work")
    parser.add_argument("--batch-sizes", type=int, nargs="+", default=[2000, 4000])
    args = parser.parse_args()

    works = {w["work_id"]: w for w in load_works()}
    reviews, dropped = clean(read_raw(), args.cap)
    for r in reviews:
        r["work_title"], r["work_type"] = works[r["work_id"]]["title"], works[r["work_id"]]["type"]
    sentences = to_sentences(reviews, args.batch_sizes)

    fields = ["review_id", "work_id", "work_title", "work_type", "source", "text"]
    write_csv("reviews.csv", reviews, fields)
    write_csv("sentences.csv", sentences, list(sentences[0]))
    texts = {r["review_id"]: r for r in reviews}
    for batch in sorted({s["batch"] for s in sentences}):
        tasks = [
            {
                "data": {
                    **s,
                    "work_title": texts[s["review_id"]]["work_title"],
                    "review": texts[s["review_id"]]["text"],
                }
            }
            for s in sentences
            if s["batch"] == batch
        ]
        (DATA / f"label-studio-{batch}.json").write_text(
            json.dumps(tasks, ensure_ascii=False, indent=1), encoding="utf-8"
        )

    print(f"{len(reviews)} reviews, {len(sentences)} sentences; dropped {dict(dropped)}")
    per_review = Counter((r["work_id"], r["source"]) for r in reviews)
    per_sentence = Counter((s["work_id"], s["source"]) for s in sentences)
    for key in sorted(per_review):
        print(f"  {key[0]:28} {key[1]:10} {per_review[key]:5} reviews {per_sentence[key]:5} câu")
    print("  per batch:", dict(Counter(s["batch"] for s in sentences)))


if __name__ == "__main__":
    main()
