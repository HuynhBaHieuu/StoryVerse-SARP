# Draper /journal: page topology

| #   | Section    | Layout (1440)                                                                                                                            | Interaction model                    |
| --- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| 1   | Header     | shared                                                                                                                                   | hover roll                           |
| 2   | Intro      | padding 222/40/80 (150 below our header), gap 32: h1 + two-tone description (max 780)                                                    | load appear                          |
| 3   | Lead note  | 780×520 photo (3:2) + text column at x843 (557 wide), centred: meta, 64px title, muted excerpt (max 420), primary pill "Read the note ↗" | load appear, image hover 1.03        |
| 4   | Filter bar | sticky top 0, z 5, page background, padding 14/40 (72 tall): 44px pills (padding 0 20, radius 999) left, count right                     | click to filter                      |
| 5   | Notes grid | padding 40/40/150; 3 × 437 columns, gap 72/24; card = 4:3 photo, 20 gap, meta / 30px title / muted excerpt 10 apart                      | scroll reveal, image hover 1.03–1.04 |
| 6   | Footer     | shared                                                                                                                                   |                                      |

## StoryVerse mapping

| Draper               | `/bang-tin` (Feed)                                                                                                        | `/thu-vien` (Library)                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Intro                | "Bảng tin" + subtitle                                                                                                     | "Thư viện của tôi" + subtitle                                 |
| Lead note            | latest activity: work art, "{user} {verb} · {time}", work title, excerpt (veiled if beyond your progress), "Đọc review ↗" | the work you updated last, with its progress and "Xem tiếp ↗" |
| Filter pills + count | Tất cả / Review / Tiến độ / Hoàn thành + "{n} hoạt động"                                                                  | Tất cả + the four statuses (`?status=`) + "{n} tác phẩm"      |
| Notes grid           | one card per activity                                                                                                     | one card per work with a progress line                        |
| (Studio team grid)   | "Gợi ý theo dõi": people as 4-column portraits (generated initials art), name 30px, muted note, outline pill              | –                                                             |
