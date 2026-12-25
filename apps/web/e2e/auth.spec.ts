import { expect, test, type Page } from '@playwright/test';

/** Sign-in and sign-up pages. Creates no account: bad logins are answered by the test itself. */
const PASSWORD = process.env.SEED_PASSWORD ?? 'StoryVerse@123';

const submit = (page: Page) => page.getByRole('button', { name: 'Đăng nhập', exact: true });
const luminance = (page: Page, name: string) =>
  page
    .getByRole('button', { name })
    .evaluate((el) => Number(getComputedStyle(el).backgroundColor.match(/\d+/)![0]));

test('login: white buttons, one screen, theme switch flips them', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sv-theme', 'dark'));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/dang-nhap');
  await expect(submit(page)).toBeVisible();
  expect(await luminance(page, 'Đăng nhập')).toBeGreaterThan(230);
  expect(await luminance(page, 'Tiếp tục với Google')).toBeGreaterThan(230);
  await expect(page.getByRole('contentinfo')).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight))
    .toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Chuyển sang giao diện sáng' }).click();
  await expect.poll(() => luminance(page, 'Đăng nhập')).toBeLessThan(30);
});

test('login: field errors, then a wrong password', async ({ page, context }) => {
  await context.route('**/api/auth/login', (route) =>
    route.fulfill({
      status: 401,
      headers: {
        'access-control-allow-origin': new URL(page.url()).origin,
        'access-control-allow-credentials': 'true',
        'access-control-allow-headers': 'content-type, authorization',
      },
      json: { success: false, error: { statusCode: 401, code: 'UNAUTHORIZED', message: 'no' } },
    }),
  );
  await page.goto('/dang-nhap');
  await submit(page).click();
  await expect(page.getByText('Email chưa đúng định dạng')).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
  await page.getByLabel('Email').fill('ai-do@storyverse.vn');
  const password = page.getByLabel('Mật khẩu', { exact: true });
  await password.fill('Saimatkhau1');
  await page.getByRole('button', { name: 'Hiện mật khẩu' }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await submit(page).click();
  await expect(page.getByRole('alert')).toHaveText('Email hoặc mật khẩu chưa đúng');
});

test('login: returns to the page that asked for it', async ({ page }) => {
  await page.goto('/thu-vien');
  await expect(page).toHaveURL(/\/dang-nhap$/);
  await page.getByLabel('Email').fill('linh@storyverse.vn');
  await page.getByLabel('Mật khẩu', { exact: true }).fill(PASSWORD);
  await submit(page).click();
  await expect(page).toHaveURL(/\/thu-vien$/);
  await expect(page.getByTestId('user-menu')).toBeVisible();
});

test('register: mismatched passwords stop at the form', async ({ page }) => {
  await page.goto('/dang-nhap');
  await page.getByRole('main').getByRole('link', { name: 'Đăng ký' }).click();
  await expect(page).toHaveURL(/\/dang-ky$/);
  await page.getByRole('radio', { name: 'Anime' }).check();
  await page.getByLabel('Tên hiển thị').fill('Người Thử');
  await page.getByLabel('Email').fill('ai-do@storyverse.vn');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('Matkhau123');
  await page.getByLabel('Nhập lại mật khẩu').fill('Matkhau124');
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await expect(page.getByText('Mật khẩu nhập lại không khớp')).toBeVisible();
});

test('the smoke drifts, and holds still with reduced motion', async ({ page }) => {
  const frame = async () => (await page.locator('canvas').screenshot()).toString('base64');
  await page.goto('/dang-nhap');
  await page.waitForTimeout(1500); // past the entrance
  const a = await frame();
  await page.waitForTimeout(600);
  expect(await frame()).not.toBe(a);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.waitForTimeout(1000);
  const b = await frame();
  await page.waitForTimeout(600);
  expect(await frame()).toBe(b);
});

test('the book turns to the films, forwards and back', async ({ page }) => {
  await page.goto('/dang-nhap');
  const book = page.getByRole('group', { name: 'Cuốn sách phim' });
  const film = book.getByRole('link'); // the page below is aria-hidden
  await book.getByRole('button', { name: 'Trang sau' }).click();
  await expect(film).toHaveCount(1);
  const first = await film.textContent();
  await page.waitForTimeout(1300);
  await book.getByRole('button', { name: 'Trang sau' }).click();
  await expect(film).not.toHaveText(first!);
  await page.waitForTimeout(300);
  await book.getByRole('button', { name: 'Trang trước' }).click();
  await expect(film).toHaveText(first!);
});

test('the book turns by itself', async ({ page }) => {
  await page.goto('/dang-nhap');
  const book = page.getByRole('group', { name: 'Cuốn sách phim' });
  await expect(book.getByRole('link')).toHaveCount(1, { timeout: 15_000 });
});

for (const width of [320, 375, 820, 1280])
  test(`no sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/dang-nhap', '/dang-ky']) {
      await page.goto(path);
      await expect(page.locator('canvas')).toBeVisible();
      await page.waitForTimeout(1500);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
    }
  });
