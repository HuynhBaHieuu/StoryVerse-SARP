# Draper /404: page topology

Same template as the home hero (see `../root-8a5edab2/`), with the Orbit word "404" and different settings.

| #   | Section    | Notes                                                                                                                                                                                                    |
| --- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Header     | shared                                                                                                                                                                                                   |
| 2   | Hero       | Orbit word "404": 561.02 / 350.64 / 188.81 px; settings tiltX −14, tiltZ −10, band .24, centreY .44, inset 200 (tablet centreY .42, ring .40, inset 80; phone band .28, centreY .40, ring .46, inset 20) |
| 2b  | Bottom row | left "This page has moved, or it never existed." (30 px); right "Lost your way?" + "Back to home ↗"                                                                                                      |
| 3   | Footer     | shared                                                                                                                                                                                                   |

Behaviors are those of the home hero (load, spin, hover, drag, wheel, click).

## StoryVerse mapping

- `NotFoundPage` (inside AppShell): Orbit "404" with poster cards, bottom row `vi.system.notFoundBody` / `vi.system.lost` + "Về trang chủ ↗".
- `ErrorPage`, `MaintenancePage` (outside AppShell): same full-height dark frame and bottom row, without the ring; the giant word is "Lỗi" / "Bảo trì" fitted the same way (static).
