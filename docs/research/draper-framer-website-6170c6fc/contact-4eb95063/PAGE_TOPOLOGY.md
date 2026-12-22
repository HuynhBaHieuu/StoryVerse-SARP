# /contact — page topology

Source: https://draper.framer.website/contact (scans: `docs/design-references/draper-framer-website-6170c6fc/contact-4eb95063/scan-*.json`).
StoryVerse targets: `/dang-nhap` (LoginPage) and `/dang-ky` (RegisterPage), rendered inside AppShell like every Draper page (shared header and footer).

| #   | Section           | Layout (1440)                                                                                                                                           | Interaction model                               |
| --- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 0   | Header (shared)   | absolute, 72px, z 10                                                                                                                                    | static, hover letter roll                       |
| 1   | Intro             | flex column, gap 32, padding 222/40/80 (72 header + 150); h1 150px; two-tone 30px statement, max 780                                                    | load-driven appear                              |
| 2   | Enquiry           | flex row, gap 40, padding 0 40 150                                                                                                                      | load-driven appear; form is click/typing driven |
| 2a  | Next steps (left) | 517 wide, sticky top 110, gap 28; heading 30px (max 420); `ol` of three 88px rows (56px icon, gap 20, padding 16/0, hairlines); note line (muted + ink) | static, sticky while the form scrolls           |
| 2b  | Form (right)      | 803 wide, flex column gap 64: choice group (heading + 46px pills, gap 8), fields (gap 28), radio group, 52px submit                                     | click / typing                                  |
| 3   | Footer (shared)   | as on every page                                                                                                                                        | scroll reveal                                   |

Below 1200px the enquiry stacks: form first, then the next-steps block with a top hairline and 60px top padding (tablet gap 80, phone gap 60). Phone gutter 20px, form gap 48.

StoryVerse mapping:

- Intro: h1 "Đăng nhập" / "Đăng ký"; muted lead + ink ending from `vi.auth`.
- Next steps: what the account gives you, three rows with lucide icons on ink tiles (Draper's 3D icon renders are not copied); note line = demo account (login) or "already have an account" (register).
- Form: register gets one radio group ("which medium do you love most") that sends the new member to `/kham-pha?type=…`; login has none. Fields are the existing ones (labels unchanged for e2e). Submit is the 52px primary pill with letter roll and arrow; Google is an outline pill beside it.
