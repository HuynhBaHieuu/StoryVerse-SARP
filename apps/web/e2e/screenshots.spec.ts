import { expect, test, type Page } from '@playwright/test';

/**
 * `pnpm screenshots`: every page in its space (movie or book), 375px + 1280px →
 * apps/web/screenshots/. Reduced motion is emulated so animations land on their final state.
 */
const API = process.env.VITE_API_URL ?? 'http://localhost:3000/api';
const PASSWORD = process.env.SEED_PASSWORD ?? 'StoryVerse@123';

type As = 'guest' | 'user' | 'admin';
type Mode = 'movie' | 'book';
const PAGES: [name: string, path: string, as: As, mode?: Mode][] = [
  ['intro', '/', 'guest'],
  ['home-movie', '/trang-chu', 'user', 'movie'],
  ['home-book', '/trang-chu', 'user', 'book'],
  ['discover-movie', '/kham-pha', 'guest', 'movie'],
  ['discover-book', '/kham-pha', 'guest', 'book'],
  ['work-overview', '/tac-pham/ben-do-cuoi', 'user'],
  ['work-units', '/tac-pham/ben-do-cuoi?tab=tap', 'user'],
  ['work-reviews', '/tac-pham/ben-do-cuoi?tab=danh-gia', 'user'],
  ['work-discussions', '/tac-pham/ben-do-cuoi?tab=thao-luan', 'user'],
  ['adaptation-map', '/tac-pham/thanh-pho-khong-ngu-ln?tab=chuyen-the', 'user'],
  ['wiki', '/tac-pham/ben-do-cuoi?tab=wiki', 'user'],
  ['ai-assistant', '/tac-pham/thanh-pho-khong-ngu-anime?tab=tro-ly', 'user'],
  ['library-movie', '/thu-vien', 'user', 'movie'],
  ['library-book', '/thu-vien', 'user', 'book'],
  ['shelf', '/tu-sach', 'user', 'book'],
  ['community', '/cong-dong', 'user', 'movie'],
  ['notifications', '/thong-bao', 'user'],
  ['profile', '/ho-so', 'user'],
  ['profile-stats', '/ho-so?tab=thong-ke', 'user'],
  ['settings', '/cai-dat', 'user'],
  ['pricing', '/premium', 'guest'],
  ['player', '/xem/ben-do-cuoi', 'user'],
  ['reader', '/doc/nguoi-gac-hai-dang', 'user'],
  ['login', '/dang-nhap', 'guest'],
  ['register', '/dang-ky', 'guest'],
  ['forgot-password', '/quen-mat-khau', 'guest'],
  ['guidelines', '/quy-tac', 'guest'],
  ['admin-dashboard', '/admin', 'admin'],
  ['admin-users', '/admin/nguoi-dung', 'admin'],
  ['not-found', '/trang-khong-ton-tai', 'guest'],
  ['error', '/loi', 'guest'],
  ['maintenance', '/bao-tri', 'guest'],
];

const tokens: Partial<Record<As, { accessToken: string; refreshToken: string }>> = {};

test.beforeAll(async ({ request }) => {
  for (const [as, email] of [
    ['user', 'linh@storyverse.vn'],
    ['admin', 'admin@storyverse.vn'],
  ] as const) {
    const res = await request.post(`${API}/auth/login`, { data: { email, password: PASSWORD } });
    expect(res.ok()).toBeTruthy();
    tokens[as] = (await res.json()).data.tokens;
  }
});

async function prepare(page: Page, as: As, mode: Mode | undefined) {
  const t = as === 'guest' ? null : tokens[as]!;
  await page.addInitScript(
    ([mode, t]) => {
      if (mode) localStorage.setItem('sv-mode', mode as string);
      if (t) {
        const { accessToken, refreshToken } = t as { accessToken: string; refreshToken: string };
        localStorage.setItem('sv-access', accessToken);
        localStorage.setItem('sv-refresh', refreshToken);
      }
    },
    [mode ?? null, t] as const,
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
}

for (const width of [375, 1280]) {
  test(`all pages ${width}px`, async ({ browser }) => {
    for (const [name, path, as, mode] of PAGES) {
      const context = await browser.newContext({
        viewport: { width, height: width < 600 ? 812 : 800 },
        locale: 'vi-VN',
      });
      const page = await context.newPage();
      await prepare(page, as, mode);
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(400);
      await page.screenshot({ path: `screenshots/${name}-${width}.png`, fullPage: true });
      await context.close();
    }
  });
}
