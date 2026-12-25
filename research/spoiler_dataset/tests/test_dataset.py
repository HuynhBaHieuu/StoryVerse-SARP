import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))

from common import reject_reason, review_id, scrub, split_sentences  # noqa: E402
from crawl import parse_article, parse_moveek, wiki_paragraphs  # noqa: E402
from labels import agreement, kappa, problems  # noqa: E402
from prepare import clean, to_sentences  # noqa: E402


@pytest.mark.parametrize(
    ("text", "reason"),
    [
        ("Phim hay quá", "short"),
        ("This movie was really great and I loved it", "language"),
        ("Phim này hay lắm mọi người vào abc.com xem nhé", "link"),
        ("Bạn nào cần thuê đồ thì liên hệ zalo mình nhé", "ad"),
        ("Phim nay hay qua xem ma khoc luon", None),
        ("Diễn viên đóng tròn vai, cái kết hơi buồn", None),
    ],
)
def test_reject_reason(text, reason):
    assert reject_reason(text) == reason


def test_scrub_removes_contact_details():
    text = scrub("@Lan Anh ơi  gọi 0912 345 678 hoặc a.b@gmail.com nha")
    assert text == "[tên] Anh ơi gọi [sđt] hoặc [email] nha"


def test_review_id_is_stable_and_differs_by_source():
    assert review_id("moveek", "1") == review_id("moveek", "1") != review_id("youtube", "1")


def test_split_sentences_joins_fragments():
    assert split_sentences("Phim rất hay. Quá đã! Cái kết buồn thật\nNên xem ở rạp nhé…") == [
        "Phim rất hay. Quá đã!",
        "Cái kết buồn thật",
        "Nên xem ở rạp nhé…",
    ]


def test_parse_moveek_ignores_the_writer():
    html = """<div><p><b>Tên Người Viết</b></p><p class="mt-1 break-words">Phim hay</p>
      <div><button data-id="X1"></button></div></div>"""
    assert parse_moveek(html) == [("X1", "Phim hay")]


def test_parse_article_keeps_paragraphs():
    assert parse_article("<nav><p>Menu</p></nav><article><p>Một</p><p>Hai</p></article>") == (
        "Một\nHai"
    )


def test_wiki_paragraphs_keep_story_sections_only():
    plot, crew = "Nhân vật chính rời làng. " * 5, "Đoàn phim quay trong sáu tháng. " * 4
    text = f"Mở đầu.\n\nNội dung \n{plot}\n\n{plot}\n\nSản xuất\n\n{crew}"
    assert wiki_paragraphs(text) == ["Mở đầu.", plot.strip(), plot.strip()]


def _raw(i: int, text: str, work: str = "bo-gia") -> dict:
    return {"review_id": f"r{i}", "work_id": work, "source": "moveek", "text": text}


def test_clean_drops_duplicates_and_caps():
    rows = [_raw(i, f"Bộ phim này đáng xem lần thứ {i}") for i in range(5)]
    rows.append(_raw(9, "BỘ PHIM này đáng xem, lần thứ 0!"))
    kept, dropped = clean(rows, cap=3)
    assert len(kept) == 3
    assert dropped["duplicate"] == 1
    assert dropped["over_cap"] == 2


def test_batches_never_split_a_review():
    rows = [_raw(i, "Câu này là một. Câu này là hai. Câu này là ba.") for i in range(10)]
    batches: dict[str, set[int]] = {}
    for s in to_sentences(rows, [10, 20]):
        batches.setdefault(s["review_id"], set()).add(s["batch"])
    assert all(len(b) == 1 for b in batches.values())
    assert {b for v in batches.values() for b in v} == {1, 2}


def test_kappa():
    assert kappa([0, 1, 2, 0], [0, 1, 2, 0]) == 1
    # observed 0.75, expected 0.5
    assert kappa([0, 0, 1, 1], [0, 0, 1, 0]) == pytest.approx(0.5)


def test_agreement_and_validation():
    a = {"s1": (2, "end"), "s2": (0, ""), "s3": (1, "S1E5")}
    b = {"s1": (2, "cuoi"), "s2": (0, ""), "s3": (1, "S1E5")}
    result = agreement(a, b)
    assert result["kappa"] == 1
    assert result["progress_match"] == 0.5
    assert problems(a, {"s1", "s2", "s3"}) == []
    assert len(problems({"x": (0, "end"), "s1": (1, "tap 5")}, {"s1"})) == 3
