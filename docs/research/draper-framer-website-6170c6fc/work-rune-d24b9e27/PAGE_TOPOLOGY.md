# Draper /work/rune (project page): page topology

| #   | Section   | Layout (1440)                                                                                                                                                                                                     | Interaction model        |
| --- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| 1   | Header    | shared                                                                                                                                                                                                            | hover roll               |
| 2   | Hero      | padding-top 222 (150 below our 72px header); heading row (title + 24px dot, align end, gap 8); statement block 32 below (max 780: 30px text, chips 24 below); facts 56 below (grid 4×322, gap 24); cover 80 below | load appear              |
| 3   | Cover     | 1360×680 (2:1), phone 350×438 (4:5)                                                                                                                                                                               | load appear (y56)        |
| 4   | Body      | 150 below the cover; sticky contents 432 wide (top 40) + right column 864 at x536                                                                                                                                 | scroll-spy contents      |
| 5   | More work | section padding 150/40, gap 40: h2 + "All 10 projects ↗" pill, then project rows (info column sticky top 96)                                                                                                      | scroll reveal, row hover |
| 6   | Footer    | shared                                                                                                                                                                                                            |                          |

## StoryVerse mapping (`/tac-pham/:slug`)

| Draper                            | StoryVerse                                                                                                                                                  |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Rune." + brand-blue dot          | work title + palette dot                                                                                                                                    |
| Statement + chips                 | description (30px) + genre chips linking to /kham-pha?genre=                                                                                                |
| Facts Client / Year / Team / Took | Loại / Phát hành / Số lượng / Điểm StoryVerse                                                                                                               |
| Cover photo                       | wide generated art with a slow parallax                                                                                                                     |
| Contents 01–05 (scroll-spy)       | the five tabs 01 Review … 05 Trợ lý AI as a vertical contents list (click-driven, `?tab=` kept); the active item's line fills as you read through its panel |
| Brief / sections                  | progress tracker, then the active tab panel                                                                                                                 |
| More identity work                | "Thêm {loại}" + "Tất cả ↗" + WorkRow list of the same type                                                                                                  |
