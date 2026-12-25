"""Collect Vietnamese reviews of the demo works into data/raw/<source>.jsonl (never committed).

    python crawl.py moveek
    python crawl.py spiderum
    python crawl.py wikipedia
    YOUTUBE_API_KEY=... python crawl.py youtube --videos 8

Writers' names and avatars are never read into the files. Pages that robots.txt disallows are
skipped. VOZ is not supported on purpose: its robots.txt says ai-train=no.
"""

import argparse
import json
import os
import re
import time
import urllib.robotparser
from collections.abc import Iterator

import requests
from bs4 import BeautifulSoup

from common import RAW, load_works, review_id

USER_AGENT = "storyverse-research/0.1 (student spoiler dataset)"
YOUTUBE = "https://www.googleapis.com/youtube/v3"

session = requests.Session()
session.headers["User-Agent"] = USER_AGENT
_robots: dict[str, urllib.robotparser.RobotFileParser] = {}


def allowed(url: str) -> bool:
    host = "/".join(url.split("/")[:3])
    if host not in _robots:
        parser = urllib.robotparser.RobotFileParser()
        res = session.get(f"{host}/robots.txt", timeout=30)
        res.raise_for_status()
        parser.parse(res.text.splitlines())
        _robots[host] = parser
    return _robots[host].can_fetch(USER_AGENT, url)


def get(url: str, delay: float) -> str | None:
    if not allowed(url):
        print(f"robots.txt disallows {url}")
        return None
    time.sleep(delay)
    res = session.get(url, timeout=30)
    if res.status_code == 404:
        return None
    res.raise_for_status()
    return res.text


def parse_moveek(html: str) -> list[tuple[str, str]]:
    """(native id, text) for each community review on a page."""
    out = []
    for p in BeautifulSoup(html, "html.parser").select("p.break-words"):
        button = p.parent.select_one("[data-id]")
        text = p.get_text("\n", strip=True)
        if text:
            out.append((button["data-id"] if button else text, text))
    return out


def moveek(work: dict, limit: int, delay: float) -> Iterator[tuple[str, str]]:
    seen: set[str] = set()
    for slug in work["moveek"]:
        for page in range(1, 500):
            html = get(f"https://moveek.com/review/{slug}/?page={page}", delay)
            fresh = [r for r in parse_moveek(html or "") if r[0] not in seen]
            if not fresh:
                break
            for native_id, text in fresh:
                seen.add(native_id)
                yield native_id, text
            if len(seen) >= limit:
                return


def parse_article(html: str) -> str:
    """Paragraphs of a blog post, one per line."""
    soup = BeautifulSoup(html, "html.parser")
    body = soup.select_one("article, .post-body, .content-body") or soup
    return "\n".join(t for p in body.select("p") if (t := p.get_text(" ", strip=True)))


def spiderum(work: dict, limit: int, delay: float) -> Iterator[tuple[str, str]]:
    for slug in work["spiderum"][:limit]:
        html = get(f"https://spiderum.com/bai-dang/{slug}", delay)
        if html and (text := parse_article(html)):
            yield slug, text


WIKI_FILES = "datasets/wikimedia/wikipedia/20231101.vi/*.parquet"
# Sections that talk about the story or judge it; production, box office and awards are left out.
WIKI_SECTIONS = re.compile(
    r"^(nội dung|cốt truyện|tóm tắt|bối cảnh$|chủ đề|chủ nghĩa|các quan điểm|phê bình|khen ngợi"
    r"|đánh giá chuyên môn|đón nhận|quốc nội|quốc tế|những điểm khác)",
    re.I,
)
_wiki: dict[str, str] = {}


def wiki_paragraphs(text: str) -> list[str]:
    """The introduction's first paragraph plus the paragraphs of the wanted sections."""
    blocks = [b.strip() for b in text.split("\n\n") if b.strip()]
    out, keep = blocks[:1], False
    for block in blocks[1:]:
        head, _, rest = block.partition("\n")
        if len(head) < 60 and not head.rstrip().endswith((".", ":", "!", "?")):
            keep = bool(WIKI_SECTIONS.match(head.strip()))
            block = rest.strip()
        if keep and len(block) > 80:
            out.append(block)
    return out


def load_wiki() -> None:
    """Read the needed articles from the public Wikipedia dump on Hugging Face (CC BY-SA)."""
    import pyarrow.parquet as pq
    from huggingface_hub import HfFileSystem

    wanted = {t.lower() for w in load_works() for t in w["wikipedia"]}
    fs = HfFileSystem()
    for path in fs.glob(WIKI_FILES):
        file = pq.ParquetFile(fs.open(path))
        for group in range(file.num_row_groups):
            titles = file.read_row_group(group, columns=["title"])["title"].to_pylist()
            hits = [i for i, t in enumerate(titles) if t.lower() in wanted]
            if hits:
                texts = file.read_row_group(group, columns=["text"])["text"]
                _wiki.update({titles[i].lower(): texts[i].as_py() for i in hits})


def wikipedia(work: dict, limit: int, delay: float) -> Iterator[tuple[str, str]]:
    """Plot and criticism paragraphs, for works the review sites barely cover."""
    if not _wiki:
        load_wiki()
    for title in work["wikipedia"]:
        paragraphs = wiki_paragraphs(_wiki.get(title.lower(), ""))
        for i, text in enumerate(paragraphs[:limit]):
            yield f"{title.lower()}#{i}", text


def _youtube(path: str, **params) -> dict:
    # The key goes in a header, so it never shows up in a logged URL.
    headers = {"X-Goog-Api-Key": os.environ.get("YOUTUBE_API_KEY", "unset")}
    res = session.get(f"{YOUTUBE}/{path}", params=params, headers=headers, timeout=30)
    if res.status_code == 403 and "commentsDisabled" in res.text:
        return {}
    if not res.ok:
        raise SystemExit(f"YouTube API {res.status_code}: {res.json()['error']['message']}")
    return res.json()


def youtube(work: dict, limit: int, delay: float, videos: int = 8) -> Iterator[tuple[str, str]]:
    ids: list[str] = []
    for query in work["youtube_queries"]:
        found = _youtube(
            "search",
            part="id",
            q=query,
            type="video",
            maxResults=videos,
            relevanceLanguage="vi",
            regionCode="VN",
        )
        ids += [i["id"]["videoId"] for i in found.get("items", [])]
    count = 0
    per_video = max(1, limit // max(1, len(set(ids))) * 2)
    for video in dict.fromkeys(ids):
        token, taken = None, 0
        while taken < per_video and count < limit:
            page = _youtube(
                "commentThreads",
                part="snippet",
                videoId=video,
                maxResults=100,
                order="relevance",
                textFormat="plainText",
                **({"pageToken": token} if token else {}),
            )
            for item in page.get("items", []):
                top = item["snippet"]["topLevelComment"]
                yield top["id"], top["snippet"]["textOriginal"]
                taken, count = taken + 1, count + 1
            token = page.get("nextPageToken")
            if not token:
                break
            time.sleep(delay)


SOURCES = {"moveek": moveek, "spiderum": spiderum, "youtube": youtube, "wikipedia": wikipedia}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", choices=SOURCES)
    parser.add_argument("--work", help="only this work_id")
    parser.add_argument("--limit", type=int, default=1200, help="raw texts per work")
    parser.add_argument("--delay", type=float, default=1.0, help="seconds between requests")
    parser.add_argument("--videos", type=int, default=8, help="videos per YouTube query")
    args = parser.parse_args()

    RAW.mkdir(parents=True, exist_ok=True)
    extra = {"videos": args.videos} if args.source == "youtube" else {}
    path = RAW / f"{args.source}{'-' + args.work if args.work else ''}.jsonl"
    with path.open("w", encoding="utf-8") as out:
        for work in load_works():
            if args.work and work["work_id"] != args.work:
                continue
            n = 0
            for native_id, text in SOURCES[args.source](work, args.limit, args.delay, **extra):
                row = {
                    "review_id": review_id(args.source, native_id),
                    "work_id": work["work_id"],
                    "source": args.source,
                    "text": text,
                }
                out.write(json.dumps(row, ensure_ascii=False) + "\n")
                n += 1
            print(f"{work['work_id']}: {n}")


if __name__ == "__main__":
    main()
