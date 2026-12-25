# Vietnamese spoiler dataset (SARP-15, SARP-20, SARP-24)

Collects public Vietnamese reviews, cleans and anonymises them, and splits them into sentences for
labelling. All output goes to `research/data/`, which Git ignores. Share it through the team Drive.

```bash
cd research/spoiler_dataset
pip install -r requirements.txt
python crawl.py moveek          # robots.txt is respected, 1 request per second
python crawl.py wikipedia       # plot and criticism paragraphs from the public dump
python crawl.py spiderum
YOUTUBE_API_KEY=... python crawl.py youtube
python prepare.py               # reviews.csv, sentences.csv, label-studio-1.json, label-studio-2.json
pytest -q
```

## Sources

| Source    | Notes                                                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Moveek    | Agreed source. Covers films only, so it has nothing on Squid Game or Harry Potter.                                                    |
| Wikipedia | **Not on the original list.** CC BY-SA, `wikimedia/wikipedia` dump 20231101. Encyclopedic style, so keep `source` as a feature split. |
| Spiderum  | Agreed source, but the site answered 503 (maintenance) up to 25 Dec 2026, so nothing was collected. Slugs are in `works.json`.        |
| YouTube   | Agreed source, not used in this version: it needs a YouTube Data API key. The code has not been run against the real API.             |
| VOZ       | Removed: robots.txt says `ai-train=no` and the site blocks automated clients.                                                         |
| Tinhte    | Not collected: robots.txt opts out of AI crawlers.                                                                                    |

`works.json` lists the six demo works, then extra films marked `"supplement": true`, added because
the six works alone give too few sentences.

## Current version (25 Dec 2026)

2,651 reviews, 5,792 sentences: 2,565 reviews from Moveek and 86 paragraphs from Wikipedia.
The target was 150 to 400 reviews per demo work. Only Bố Già reaches it:

| Demo work          | User reviews | Wikipedia paragraphs | Sentences | User reviews short of 150 |
| ------------------ | -----------: | -------------------: | --------: | ------------------------: |
| Bố Già             |          291 |                   10 |       560 |                         0 |
| Parasite           |           32 |                   16 |       365 |                       118 |
| Mắt Biếc           |           27 |                    6 |       246 |                       123 |
| Attack on Titan    |            9 |                   14 |       106 |                       141 |
| HP và Hoàng tử lai |            0 |                   26 |       166 |                       150 |
| Squid Game S1      |            0 |                   14 |        78 |                       150 |

The other 2,206 reviews come from the 32 supplement films.

| Batch       | Sentences | Label 0 | Label 1 | Label 2 |
| ----------- | --------: | ------: | ------: | ------: |
| 1 (SARP-20) |     2,003 |   1,749 |     178 |      76 |
| 2 (SARP-24) |     3,789 |   3,411 |     272 |     106 |

**These labels are a machine draft.** Claude assigned them; no person has checked them yet, and
kappa has not been measured. 699 short sentences made only of generic opinion words ("phim hay
lắm") were set to 0 by a word-list rule. Attack on Titan episode numbers are approximate.

Watch out when training: Wikipedia is 9% of the sentences but 59% of label 2 and 43% of label 1. A model can learn
"encyclopedic style = spoiler". Report results on Moveek sentences separately.

## Privacy

Writers' names and avatars are never stored. `review_id` is a one-way hash. Emails, phone numbers
and @mentions inside a text are replaced. Raw files stay on the machine of whoever crawled them.

## Labels

One label per sentence; a review's label is the highest label among its sentences.

| Label | Meaning                                                                        |
| ----- | ------------------------------------------------------------------------------ |
| 0     | No spoiler: opinion, acting, music, or facts from the trailer / official blurb |
| 1     | Light spoiler: setup beyond the blurb, side details, hints that a twist exists |
| 2     | Heavy spoiler: the twist itself, a character's death, the ending               |

`progress` is set only for labels 1 and 2: `S1E5`, a chapter number, `dau` / `giua` / `cuoi`,
`end`, or `unknown`.

- A guess that turns out right is labelled like a real spoiler; a wrong guess is 0.
- Ignore the writer's own "[spoil]" tag; label the content.

## Labelling and agreement

Import `label-studio-N.json` with `label_config.xml`. Then:

```bash
python labels.py from-studio export.json quan.csv   # "JSON-MIN" export
python labels.py check quan.csv
python labels.py agree quan.csv bao.csv             # needs kappa >= 0.6, progress match >= 70%
```
