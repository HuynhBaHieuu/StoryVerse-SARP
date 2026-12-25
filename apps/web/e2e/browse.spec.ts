import { expect, test, type Page } from '@playwright/test';

/** Khám phá: the IMDb-style front page, and the result list it gives way to. Read-only. */
const API = process.env.VITE_API_URL ?? 'http://localhost:3000/api';
const PASSWORD = process.env.SEED_PASSWORD ?? 'StoryVerse@123';

const heroTitle = (page: Page) =>
  page.getByTestId('spotlight').getByRole('heading', { level: 2 }).first();

const noSidewaysScroll = async (page: Page) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('front page shows every section', async ({ page }) => {
  await page.goto('/kham-pha');
  await expect(page.getByRole('heading', { level: 1, name: 'Khám phá' })).toBeVisible();
  for (const name of [
    'Tác phẩm nổi bật',
    'Bộ sưu tập',
    'Đang chiếu ngoài rạp',
    'Từ thư viện của bạn',
    'Top 10 trên StoryVerse',
    'Sách, manga và light novel',
    'Theo thể loại',
    'Điểm cao nhất',
  ])
    await expect(page.getByRole('region', { name })).toBeAttached();
  await expect(page.getByTestId('top-ten').getByRole('listitem')).toHaveCount(10);
  await expect(page.getByText('Đăng nhập để thấy thư viện của bạn')).toBeAttached();
});

test('spotlight: arrows wrap around, the queue jumps, pause holds, the slide opens', async ({
  page,
}) => {
  await page.goto('/kham-pha');
  const hero = page.getByTestId('spotlight');
  await hero.getByRole('button', { name: 'Dừng tự chuyển' }).click();
  await expect(hero.getByRole('button', { name: 'Tự chuyển tác phẩm' })).toBeVisible();
  // Works can share a title, so slides are told apart by their link.
  const slide = hero.getByRole('heading', { level: 2 }).first().getByRole('link');
  const first = (await slide.getAttribute('href'))!;

  await hero.getByRole('button', { name: 'Tác phẩm trước' }).click();
  await expect(slide).not.toHaveAttribute('href', first);
  await hero.getByRole('button', { name: 'Tác phẩm sau' }).click();
  await expect(slide).toHaveAttribute('href', first);

  const next = hero.getByRole('button', { name: /^Hiện / }).first();
  const title = (await next.getAttribute('aria-label'))!.replace('Hiện ', '');
  await next.click();
  await expect(heroTitle(page)).toHaveText(title);

  const href = (await slide.getAttribute('href'))!;
  await page.mouse.move(0, 0);
  await page.waitForTimeout(7_000);
  await expect(slide).toHaveAttribute('href', href);
  await slide.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test('spotlight moves on by itself, waits under the pointer, stays put with reduced motion', async ({
  page,
}) => {
  await page.goto('/kham-pha');
  const link = heroTitle(page).getByRole('link');
  const first = (await link.getAttribute('href'))!;
  await expect(link).not.toHaveAttribute('href', first, { timeout: 9_000 });

  await page.getByTestId('spotlight').hover();
  const held = (await link.getAttribute('href'))!;
  await page.waitForTimeout(7_000);
  await expect(link).toHaveAttribute('href', held);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(
    page.getByTestId('spotlight').getByRole('button', { name: 'Tự chuyển tác phẩm' }),
  ).toBeVisible();
});

test('shelf arrows page through and hide at the ends', async ({ page }) => {
  await page.goto('/kham-pha');
  const shelf = page.getByRole('region', { name: 'Đang chiếu ngoài rạp' });
  const left = shelf.getByRole('button', { name: 'Cuộn sang trái' });
  const right = shelf.getByRole('button', { name: 'Cuộn sang phải' });
  await expect(left).toBeDisabled();
  await right.click();
  await expect(left).toBeEnabled();
  await expect(async () => {
    if (await right.isEnabled()) await right.click();
    await expect(right).toBeDisabled({ timeout: 700 });
  }).toPass();
  await expect(shelf.getByRole('link').last()).toBeInViewport();
});

test('score chart opens the work under the pointer', async ({ page }) => {
  await page.goto('/kham-pha');
  const chart = page.getByTestId('score-chart');
  const bar = chart.getByRole('listitem').nth(3).getByRole('button');
  await bar.hover();
  await expect(bar).toHaveAttribute('aria-pressed', 'true');
  const title = await bar.locator('.truncate').innerText();
  await expect(chart.locator('a[href^="/tac-pham/"]')).toContainText(title);
});

test('search swaps in results without losing focus; clearing brings the front page back', async ({
  page,
}) => {
  await page.goto('/kham-pha');
  const search = page.getByTestId('browse-search');
  await search.pressSequentially('ben do', { delay: 60 });
  await expect(page).toHaveURL(/q=ben(\+|%20)do/);
  await expect(page.getByTestId('spotlight')).toHaveCount(0);
  await expect(page.getByText('1 tác phẩm', { exact: true })).toBeVisible();
  await expect(search).toBeFocused();
  await search.fill('');
  await expect(page.getByTestId('spotlight')).toBeVisible();

  await search.fill('khongcogikhop');
  await expect(page.getByText('Không có tác phẩm nào khớp')).toBeVisible();
  await page.getByRole('button', { name: 'Xoá bộ lọc' }).first().click();
  await expect(page.getByTestId('spotlight')).toBeVisible();
  await expect(search).toHaveValue('');
});

test('a work opens from the search without waiting for the results', async ({ page }) => {
  await page.goto('/kham-pha');
  await page.getByTestId('browse-search').fill('ben do');
  await page
    .getByRole('link', { name: /Bến Đò Cuối/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Bến Đò Cuối' })).toBeVisible();
  await expect(page).toHaveURL(/\/tac-pham\/ben-do-cuoi$/);
});

test('shortcuts, genres and filters open the list; "Tất cả" keeps it open', async ({ page }) => {
  await page.goto('/kham-pha');
  await page.getByRole('link', { name: 'Anime', exact: true }).click();
  await expect(page).toHaveURL(/type=ANIME/);
  await expect(page.getByRole('button', { name: 'Anime' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Tất cả', exact: true }).click();
  await expect(page).toHaveURL(/sort=popular/);
  await page.getByRole('button', { name: 'Dạng lưới' }).click();
  await page.getByRole('button', { name: 'Trang sau' }).click();
  await expect(page).toHaveURL(/page=2/);

  await page.goto('/kham-pha');
  await page.getByRole('combobox', { name: 'Thể loại' }).click();
  await page.getByRole('option', { name: 'Trinh thám' }).click();
  await expect(page).toHaveURL(/genre=trinh-tham/);
  await page.goBack();

  await page.goto('/kham-pha');
  await page
    .getByRole('region', { name: 'Theo thể loại' })
    .getByRole('link', { name: 'Tâm lý' })
    .click();
  await expect(page).toHaveURL(/genre=tam-ly/);
});

test('signed-in readers get their own shelf', async ({ page, request }) => {
  const login = await request.post(`${API}/auth/login`, {
    data: { email: 'linh@storyverse.vn', password: PASSWORD },
  });
  expect(login.ok()).toBe(true);
  const { accessToken, refreshToken } = (await login.json()).data.tokens;
  await page.addInitScript(
    ([a, r]) => {
      localStorage.setItem('sv-access', a!);
      localStorage.setItem('sv-refresh', r!);
    },
    [accessToken, refreshToken],
  );
  await page.goto('/kham-pha');
  const shelf = page.getByRole('region', { name: 'Từ thư viện của bạn' });
  await expect(shelf.getByRole('link').first()).toBeAttached();
  await expect(shelf.getByText('Đăng nhập để thấy')).toHaveCount(0);
});

test('a failed request shows the retry state', async ({ page, context }) => {
  // On the context: the mock service worker forwards the page's requests itself.
  await context.route('**/api/works?*', (route) => route.fulfill({ status: 500, json: {} }));
  await page.goto('/kham-pha');
  await expect(page.getByRole('button', { name: 'Thử lại' }).first()).toBeVisible({
    timeout: 20_000,
  });
});

// Reduced motion too: without GSAP's transforms the cards position their contents differently.
for (const reducedMotion of ['no-preference', 'reduce'] as const)
  for (const width of [375, 768, 1024, 1280, 1920])
    test(`no sideways scroll at ${width}px, motion ${reducedMotion}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await page.setViewportSize({ width, height: 850 });
      await page.goto('/kham-pha');
      await expect(page.getByTestId('score-chart')).toBeAttached();
      await noSidewaysScroll(page);
      await page.goto('/kham-pha?type=ANIME');
      await expect(page.getByText(/^\d+ tác phẩm$/)).toBeVisible();
      await noSidewaysScroll(page);
    });
