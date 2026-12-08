# Draper /work: page topology

Single scroll column on `#060606`, all text Inter 700, no fixed layers (template badges ignored).

| #   | Section          | Layout                                                         | Interaction model                      |
| --- | ---------------- | -------------------------------------------------------------- | -------------------------------------- |
| 1   | Header           | 72 px row, logo left, comma nav centered, CTA right            | hover (letter roll); phone: click Menu |
| 2   | Intro            | h1 + two-tone paragraph, padding 222/40/80                     | load reveal                            |
| 3   | Filter bar       | pills left, count right, hairline below                        | click to filter                        |
| 4   | Project rows ×10 | sticky info column (1) + 3:2 image (2)                         | scroll reveal, hover pill + dot        |
| 5   | Footer           | CTA heading + pills, 3 link columns, giant wordmark, copyright | scroll reveal, hover letter roll       |

## StoryVerse mapping

| Draper                       | StoryVerse                                                                              |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| Nav "Work, Studio, Journal"  | "Khám phá, Bảng tin, Thư viện, Premium"                                                 |
| "Book a call ↗"              | "Đăng nhập", "Đăng ký ↗" (guest) / avatar menu (user) plus search, theme, notifications |
| /work page                   | /kham-pha (Browse): h1 "Khám phá", type pills, work rows                                |
| Project image                | Generated wide poster art (`posterArt(p, true)`), no copyrighted images                 |
| Project dot color            | Poster palette shape color                                                              |
| "Type, Year" + result line   | "Anime, 2024" + community score                                                         |
| "Read the story ↗"           | "Xem review ↗"                                                                          |
| Giant "Draper" (SVG letters) | Giant "StoryVerse" (live text)                                                          |

Components: see `components/*.spec.md`.
