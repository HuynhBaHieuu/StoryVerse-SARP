import { expect, test, type Page } from '@playwright/test';

/**
 * `pnpm screenshots`: every page, light + dark, 375px + 1280px → apps/web/screenshots/.
 * Reduced motion is emulated so animations land on their final state.
 */
const API = process.env.VITE_API_URL ?? 'http://localhost:3000/api';
const PASSWORD = process.env.SEED_PASSWORD ?? 'StoryVerse@123';

type As = 'guest' | 'user' | 'admin';
const PAGES: [name: string, path: string, as: As][] = [
  ['home', '/', 'guest'],
  ['browse', '/kham-pha', 'guest'],
  ['work-reviews', '/tac-pham/ben-do-cuoi', 'user'],
  ['work-discussions', '/tac-pham/ben-do-cuoi?tab=thao-luan', 'user'],
  ['adaptation-map', '/tac-pham/thanh-pho-khong-ngu-ln?tab=chuyen-the', 'user'],
  ['wiki', '/tac-pham/ben-do-cuoi?tab=wiki', 'user'],
  ['ai-assistant', '/tac-pham/thanh-pho-khong-ngu-anime?tab=tro-ly', 'user'],
  ['login', '/dang-nhap', 'guest'],
  ['register', '/dang-ky', 'guest'],
  ['profile', '/ho-so', 'user'],
  ['library', '/thu-vien', 'user'],
  ['reader', '/doc/nguoi-gac-hai-dang', 'user'],
  ['feed', '/bang-tin', 'user'],
  ['pricing', '/premium', 'guest'],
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

async function prepare(page: Page, as: As, theme: 'light' | 'dark') {
  const t = as === 'guest' ? null : tokens[as]!;
  await page.addInitScript(
    ([theme, t]) => {
      localStorage.setItem('sv-theme', theme as string);
      if (t) {
        const { accessToken, refreshToken } = t as { accessToken: string; refreshToken: string };
        localStorage.setItem('sv-access', accessToken);
        localStorage.setItem('sv-refresh', refreshToken);
      }
    },
    [theme, t] as const,
  );
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme });
}

for (const width of [375, 1280]) {
  for (const theme of ['light', 'dark'] as const) {
    test(`all pages ${theme} ${width}px`, async ({ browser }) => {
      for (const [name, path, as] of PAGES) {
        const context = await browser.newContext({
          viewport: { width, height: width < 600 ? 812 : 800 },
          locale: 'vi-VN',
        });
        const page = await context.newPage();
        await prepare(page, as, theme);
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(400);
        await page.screenshot({
          path: `screenshots/${name}-${theme}-${width}.png`,
          fullPage: true,
        });
        await context.close();
      }
    });
  }
}
