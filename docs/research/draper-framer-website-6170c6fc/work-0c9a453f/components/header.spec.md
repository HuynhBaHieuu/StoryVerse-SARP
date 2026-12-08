# Header

INTERACTION MODEL: static (not sticky); hover letter roll; phone menu is click-to-toggle.

## Desktop / tablet (≥ 810)

- Height 72 px, padding `0 40px`, three zones: logo left, nav centered, CTA right.
- Logo: "Draper" text, 18 px / 700.
- Nav: links 18 px / 700 / -0.03em, gap 6 px, a comma after every link but the last.
  Each link uses the letter roll (see BEHAVIORS.md).
- CTA: "Book a call" + 18 px arrow, gap 10 px, letter roll on the text.

## Phone (< 810)

- Height 64 px, padding `0 20px`, logo left, text toggle "Menu" / "Close" right.
- Open: the header grows to ~241 px over the content (not pushing it), background `#060606`.
  Links stack (gap 10 px) under the bar, then the CTA with arrow.

## StoryVerse

- Nav: Khám phá, Bảng tin, Thư viện, Premium. Active link (`aria-current="page"`) gets a 1.5 px
  underline so the current section stays visible.
- Right zone: search link (to /kham-pha), theme toggle, notifications (signed in),
  then "Đăng nhập" and "Đăng ký ↗" (guest) or the avatar menu (`data-testid="user-menu"`).
- Phone toggle labels "Menu" / "Đóng"; Escape and route changes close it. Replaces the old bottom tab bar.
