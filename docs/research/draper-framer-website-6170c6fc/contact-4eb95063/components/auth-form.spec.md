# Auth (contact template) specification

## Overview

- **Target file:** `apps/web/src/pages/AuthPages.tsx` (LoginPage, RegisterPage)
- **Screenshots:** `docs/design-references/draper-framer-website-6170c6fc/contact-4eb95063/desktop-1440-full.jpeg`, `mobile-390-full.jpeg`
- **Interaction model:** load-driven entrance; click/typing form; sticky left column (desktop)

## DOM structure

```
div[ref=useAppear scope].CONTAINER
  PageIntro(title, lead, strong)              h1 type-h1 words + two-tone type-title paragraph
  section.grid  desktop:grid-cols-[517fr_803fr] gap-x-10, pb SECTION bottom
    form[data-appear] (order 1)              flex-col gap-12 tablet:gap-16
      fieldset? (register only)              legend type-title + radios (pill, h 46)
      div.flex-col.gap-7                      Field × n (label 18px muted, gap 1.5, underline input)
      p[role=alert]                           root error
      div.flex.flex-wrap.gap-3                submit Button lg + RollText + Arrow; Google outline lg
    aside[data-appear] (order 2 / desktop order 0, sticky top-10)
      h2 type-title (max 420)
      ol divide-y border-y (max 420)          li.flex.items-center.gap-5.py-4: 56px tile + type-body text
      p type-body: muted lead + ink link/text
```

## Computed styles (Draper, 1440)

- Column widths 517 / 803, gap 40; left column sticky top 110 (header is in flow here, so top 40).
- Heading in column: 30px/1.08, −0.04em (type-title).
- Step row: height 88 (padding 16 0), gap 20, icon 56×56, text 18px/1.2, ink; rows separated by 1px `--line`.
- Choice pill: height 46, padding 12px 18px, radius 999, border 1px `--line`, text 18px bold (type-body), gap 8 between pills.
- Input: see BEHAVIORS.md (30px/500, underline, padding 14/0/18).
- Submit: Button size lg (h 52, px 26, 18px bold).

## States & behaviours

- Radio pill checked: bg ink, border ink, text background colour; transition 0.3s `cubic-bezier(.25,1,.5,1)`.
- Input focus: bottom border ink (0.3s colour transition). Invalid: bottom border cinnabar.
- Password field: a "Hiện"/"Ẩn" toggle (eye icon) at the right of the underline; keeps aria-label "Hiện mật khẩu" / "Ẩn mật khẩu".

## Text content (StoryVerse)

Kept: every label and button name the e2e test uses ('Tên hiển thị', 'Email', 'Mật khẩu', 'Tạo tài khoản', 'Đăng nhập').
New strings live in `vi.auth` (steps, placeholders, choice heading).

## Responsive behaviour

- ≥1200: two columns; aside on the left, sticky.
- <1200: one column; form first, aside after it with `border-t border-line pt-[60px]`, gap 80 (tablet) / 60 (phone).
