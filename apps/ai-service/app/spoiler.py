"""Spoiler detection behind a small interface, so PhoBERT can replace the baseline later."""

import re
import unicodedata
from typing import Protocol

from pydantic import BaseModel


class SpoilerPrediction(BaseModel):
    is_spoiler: bool
    score: float
    matched: list[str]
    model: str


class SpoilerModel(Protocol):
    name: str

    def predict(self, text: str) -> SpoilerPrediction: ...


def _fold(text: str) -> str:
    """Lowercase and strip Vietnamese diacritics so 'Chết' and 'chet' match."""
    text = text.replace("đ", "d").replace("Đ", "D")
    decomposed = unicodedata.normalize("NFD", text.lower())
    return "".join(c for c in decomposed if unicodedata.category(c) != "Mn")


# Phrases that usually reveal plot outcomes in Vietnamese reviews. Weighted by how telling they are.
KEYWORDS: dict[str, float] = {
    "spoil": 0.6,
    "cai ket": 0.5,
    "ket thuc": 0.4,
    "doan ket": 0.5,
    "twist": 0.5,
    "hoa ra": 0.5,
    "chinh la": 0.4,
    "ke dung sau": 0.6,
    "hung thu": 0.5,
    "da chet": 0.6,
    "bi giet": 0.6,
    "chet": 0.4,
    "tiet lo": 0.4,
    "lat mat": 0.5,
    "phan boi": 0.4,
    "danh tinh": 0.4,
    "cuoi cung thi": 0.4,
}


class KeywordSpoilerModel:
    """Phase 1 baseline. ponytail: keyword heuristic, swap for PhoBERT (research/) in Phase 2."""

    name = "keyword-baseline-v1"

    def __init__(self, threshold: float = 0.5) -> None:
        self.threshold = threshold

    def predict(self, text: str) -> SpoilerPrediction:
        folded = _fold(text)
        matched = [k for k in KEYWORDS if re.search(rf"\b{re.escape(k)}\b", folded)]
        score = min(1.0, sum(KEYWORDS[k] for k in matched))
        return SpoilerPrediction(
            is_spoiler=score >= self.threshold,
            score=round(score, 3),
            matched=matched,
            model=self.name,
        )
