"""Cleaning, anonymising and sentence splitting shared by the dataset scripts."""

import hashlib
import json
import re
import unicodedata
from pathlib import Path

HERE = Path(__file__).parent
DATA = HERE.parent / "data"  # gitignored, see research/README.md
RAW = DATA / "raw"

MIN_WORDS = 5

_LINK = re.compile(r"https?://|www\.|\b[\w-]+\.(?:com|net|vn|org|info|xyz|me|ly)\b", re.I)
_AD = re.compile(
    r"\b(?:zalo|telegram|inbox|hotline|khuyến mãi|giảm giá|đăng ký kênh|sub kênh"
    r"|link (?:phim|xem|ở|bio|dưới)|xem full|cho thuê|tuyển dụng)\b",
    re.I,
)
_EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+")
_PHONE = re.compile(r"(?<!\d)(?:\+?84|0)(?:[ .-]?\d){8,10}(?!\d)")
_MENTION = re.compile(r"(?<!\w)@[^\s,.:;!?]+")
# Letters that only Vietnamese uses among the languages seen in these comments.
_VI_CHARS = re.compile(r"[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]", re.I)
_ACCENTS = re.compile(r"[àáâãèéêìíĩòóôõùúũý]", re.I)
# Common words, to keep comments typed without diacritics ("phim nay hay qua").
_VI_PLAIN = set(
    "phim nay hay qua khong ko rat xem cua nhung minh nhan vat cai ket truyen buon cuoi "
    "cung thich dien xuat noi dung hoi nhu nguoi duoc la va thi ma vui gan gui moi lua dang".split()
)


def load_works() -> list[dict]:
    return json.loads((HERE / "works.json").read_text(encoding="utf-8"))


def fold(text: str) -> str:
    """Lowercase, no diacritics, single spaces: used to compare texts."""
    text = text.lower().replace("đ", "d")
    text = "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))
    return " ".join(re.findall(r"\w+", text))


def is_vietnamese(text: str) -> bool:
    if _VI_CHARS.search(text) or len(_ACCENTS.findall(text)) >= 2:
        return True
    words = fold(text).split()
    return len(words) > 0 and sum(w in _VI_PLAIN for w in words) / len(words) >= 0.4


def scrub(text: str) -> str:
    """Normalise whitespace and remove contact details and @mentions from the text itself."""
    text = unicodedata.normalize("NFC", text)
    text = _EMAIL.sub("[email]", text)
    text = _PHONE.sub("[sđt]", text)
    text = _MENTION.sub("[tên]", text)
    text = re.sub(r"[ \t\u200b\xa0]+", " ", text)
    return re.sub(r"\s*\n\s*", "\n", text).strip()


def reject_reason(text: str) -> str | None:
    """Why a text is junk, or None to keep it."""
    if _LINK.search(text):
        return "link"
    if _AD.search(text):
        return "ad"
    if len(re.findall(r"\w+", text)) < MIN_WORDS:
        return "short"
    if not is_vietnamese(text):
        return "language"
    return None


def review_id(source: str, native_id: str) -> str:
    """One-way id: the same review always gets the same id, and nothing points to its writer."""
    return hashlib.sha256(f"{source}:{native_id}".encode()).hexdigest()[:16]


def split_sentences(text: str) -> list[str]:
    """Split on end punctuation and newlines; fragments under 3 words join the previous one."""
    parts = re.split(r"(?<=[.!?…])[\"”')\]]*\s+|\n+", text)
    out: list[str] = []
    for part in (p.strip() for p in parts):
        if not re.search(r"\w", part):
            continue
        if out and len(re.findall(r"\w+", part)) < 3:
            out[-1] += " " + part
        else:
            out.append(part)
    return out
