# /privacy — page topology

Source: https://draper.framer.website/privacy (scans in `docs/design-references/draper-framer-website-6170c6fc/privacy-0ece7f7c/`).
StoryVerse target: `/quy-tac` (GuidelinesPage, new; linked from the footer "Quy tắc cộng đồng").

| #   | Section     | Layout (1440)                                                                                                                          | Interaction model                  |
| --- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| 1   | Intro       | padding 222/40/80, gap 32: h1 150px, two-tone 30px statement (max 780), muted "Updated …" 18px                                         | load appear                        |
| 2   | Body        | padding 0 40 150; columns (pt 60, gap 24): side 580 (pr 40) with the index `nav` (max 420, sticky top 40) and the content column (756) | scroll-driven index; scroll reveal |
| 2a  | Index entry | 89px: 1px hairline with an ink progress bar, then padding 28/0 row: number 28 wide (18px muted) gap 14 title 30px                      | active entry ink, others muted     |
| 2b  | Question    | gap 24: question 30px, answer max 640 with 18px paragraphs gap 20; sections ≈72px apart                                                | reveal y 32                        |
| 3   | Footer      | shared                                                                                                                                 | —                                  |

Below 1200 the index is hidden and the questions run full width (StoryVerse prefixes each with its number).
