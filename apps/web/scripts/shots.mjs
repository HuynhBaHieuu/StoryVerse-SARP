/**
 * Screenshots of the running app for visual review:
 *   node scripts/shots.mjs <baseUrl> <outDir> [width=1440] [names,comma,separated]
 * Signs in with the seed account through the API the page itself uses.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [base = 'http://localhost:5174', out = 'screenshots/review', w = '1440', only] =
  process.argv.slice(2);
const width = Number(w);
const PAGES = [
  ['landing', '/', 'guest'],
  ['home-movie', '/trang-chu', 'user', 'movie'],
  ['home-book', '/trang-chu', 'user', 'book'],
  ['discover-movie', '/kham-pha', 'user', 'movie'],
  ['discover-book', '/kham-pha', 'user', 'book'],
  ['work-series', '/tac-pham/ben-do-cuoi', 'user', 'movie'],
  ['work-book', '/tac-pham/thanh-pho-khong-ngu-ln?tab=chuyen-the', 'user', 'book'],
  ['work-wiki', '/tac-pham/ben-do-cuoi?tab=wiki', 'user', 'movie'],
  ['library', '/thu-vien', 'user', 'movie'],
  ['shelf', '/tu-sach', 'user', 'book'],
  ['community', '/cong-dong', 'user', 'movie'],
  ['profile', '/ho-so', 'user', 'movie'],
  ['settings', '/cai-dat', 'user', 'movie'],
  ['premium', '/premium', 'user', 'movie'],
  ['player', '/xem/ben-do-cuoi', 'user', 'movie'],
  ['login', '/dang-nhap', 'guest'],
  ['register', '/dang-ky', 'guest'],
  ['admin', '/admin', 'admin'],
  ['admin-users', '/admin/nguoi-dung', 'admin'],
  ['notifications', '/thong-bao', 'user', 'movie'],
  ['guidelines', '/quy-tac', 'guest'],
  ['forgot', '/quen-mat-khau', 'guest'],
  ['reader', '/doc/nguoi-gac-hai-dang', 'user', 'book'],
  ['not-found', '/khong-co-trang-nay', 'guest'],
  ['library-book', '/thu-vien', 'user', 'book'],
  ['work-units', '/tac-pham/ben-do-cuoi?tab=tap', 'user', 'movie'],
  ['work-reviews', '/tac-pham/ben-do-cuoi?tab=danh-gia', 'user', 'movie'],
];
const ACCOUNTS = { user: 'linh@storyverse.vn', admin: 'admin@storyverse.vn' };

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? 'chrome' });
const tokens = {};
for (const [as, email] of Object.entries(ACCOUNTS)) {
  const res = await fetch('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: process.env.SEED_PASSWORD ?? 'StoryVerse@123' }),
  });
  tokens[as] = (await res.json()).data.tokens;
}
for (const [name, path, as, mode] of PAGES) {
  if (only && !only.split(',').includes(name)) continue;
  const ctx = await browser.newContext({
    viewport: { width, height: width < 700 ? 800 : 900 },
    deviceScaleFactor: 1,
    reducedMotion: process.env.MOTION ? 'no-preference' : 'reduce',
  });
  await ctx.addInitScript(
    ([t, mode]) => {
      if (mode) localStorage.setItem('sv-mode', mode);
      if (t) {
        localStorage.setItem('sv-access', t.accessToken);
        localStorage.setItem('sv-refresh', t.refreshToken);
      }
    },
    [tokens[as] ?? null, mode ?? null],
  );
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  try {
    await page.goto(base + path, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/${name}-${width}.png` });
    if (process.env.FULL)
      await page.screenshot({ path: `${out}/${name}-${width}-full.png`, fullPage: true });
  } catch (e) {
    errors.push(String(e));
  }
  console.log(name, errors.length ? errors.slice(0, 3) : 'ok');
  await ctx.close();
}
await browser.close();
