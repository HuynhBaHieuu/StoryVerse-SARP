import { expect, test } from '@playwright/test';

/** register → login → browse → open work → update progress → see a hidden review → reveal it */
test('spoiler-aware review flow', async ({ page }) => {
  const email = `e2e-${Date.now()}@storyverse.vn`;
  const password = 'Matkhau123';

  await test.step('register', async () => {
    await page.goto('/dang-ky');
    await page.getByLabel('Tên hiển thị').fill('Người Thử E2E');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
    await expect(page).toHaveURL(/\/trang-chu/);
  });

  await test.step('log out and log back in', async () => {
    await page.getByTestId('user-menu').click();
    await page.getByRole('menuitem', { name: 'Đăng xuất' }).click();
    await page.goto('/dang-nhap');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByTestId('user-menu')).toBeVisible();
  });

  await test.step('search without diacritics finds a work', async () => {
    await page.goto('/trang-chu');
    await page.getByTestId('open-search').click();
    await page.getByTestId('search-input').fill('trai giam');
    await page
      .getByRole('option', { name: /Trại Giam Hạnh Phúc/ })
      .first()
      .click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Trại Giam Hạnh Phúc' }),
    ).toBeVisible();
  });

  await test.step('open the fixture work that carries seeded reviews', async () => {
    // The invented sample works are hidden from lists but stay in the demo data as fixtures.
    await page.goto('/tac-pham/ben-do-cuoi');
    await expect(page.getByRole('heading', { level: 1, name: 'Bến Đò Cuối' })).toBeVisible();
    await expect(page.getByTestId('progress-label')).toHaveText('Chưa bắt đầu');
  });

  await test.step('update progress with +1', async () => {
    await page.getByTestId('progress-increment').click();
    await expect(page.getByTestId('progress-label')).toHaveText('Đang ở S1E1');
  });

  await test.step('a review beyond my progress is hidden, then revealed on request', async () => {
    await page.getByRole('tab', { name: 'Review' }).click();
    // Locate by the milestone badge, which stays after the veil is lifted.
    const card = page
      .getByTestId('review-card')
      .filter({ has: page.getByText('S2E5', { exact: true }) });
    await expect(card).toContainText('Có nội dung tới S2E5');
    await expect(card).not.toContainText('con trai ông Tư');
    await card.getByRole('button', { name: /Hiện nội dung/ }).click();
    await expect(card.getByTestId('review-content')).toContainText('con trai ông Tư');
  });
});
