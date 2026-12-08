# Features (Phase 1)

## Real (API + database)

- **Auth**: register, login, logout, refresh token rotation, roles (USER / MODERATOR / ADMIN). Google login is a stub.
- **Browse**: search without diacritics, filter by type/genre, sort, pagination.
- **Work detail**: info, rating, review count.
- **Progress**: +1 unit, pick milestone, set status.
- **Spoiler-aware reviews**: reviews past your progress are blurred and can be revealed. Your own reviews are always visible; COMPLETED sees all; guests count as progress 0.
- **Library**: your tracked works with progress.
- **Admin**: user list, work list.

## Mock (MSW, marked in UI)

Home shelves (new units, adaptations), wiki, discussions, AI assistant, adaptation compare, feed, profile stats, premium, reader, notifications, admin stats/reports.

## AI service

`POST /spoiler/predict`: keyword baseline. To be replaced by a real model.

## UI

Light/dark, responsive (375/768/1280), GSAP scroll motion (parallax, pinned spoiler demo, reveals) with reduced-motion support, generated posters.
