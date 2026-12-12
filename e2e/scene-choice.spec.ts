import { expect, test } from '@playwright/test';

test('switches scenes in place, remembers the choice, and shares settings', async ({ page, hasTouch }) => {
  if (hasTouch) await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  const resources: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => resources.push(request.url()));
  await page.goto('./');
  const host = page.locator('#scene');
  const opener = page.getByRole('button', { name: '設定を開く' });
  const dialog = page.getByRole('dialog');
  await expect(host).toHaveAttribute('data-active-scene', 'tokyo');
  expect(resources.some(url => url.includes('/art/harbor-'))).toBe(false);
  await opener.click();
  await expect(page.getByRole('button', { name: '東京の屋上' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '月明かりの港町' }).click();
  await expect(host).toHaveAttribute('data-active-scene', 'harbor');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(page).toHaveTitle('HARBOR AFTER HOURS');
  const harbor = page.getByRole('img', { name: /月明かりの港町/ });
  await expect(harbor).toBeVisible();
  await expect(harbor).toHaveAttribute('data-motion', 'paused');
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(page).toHaveURL(/\?scene=harbor$/);

  await page.goto('./');
  await expect(host).toHaveAttribute('data-active-scene', 'harbor');
  await opener.click();
  await expect(page.getByRole('radio', { name: '無音' })).toBeChecked();
  await expect(page.getByRole('button', { name: '月明かりの港町' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '東京の屋上' }).click();
  await expect(host).toHaveAttribute('data-active-scene', 'tokyo');
  await expect(page.locator('canvas')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('a failed second scene leaves the current view in place and can be retried', async ({ page }) => {
  await page.route('**/art/harbor-background.png', route => route.abort());
  await page.goto('./?scene=tokyo');
  const host = page.locator('#scene');
  await expect(host).toHaveAttribute('data-active-scene', 'tokyo');
  await page.getByRole('button', { name: '設定を開く' }).click();
  const harbor = page.getByRole('button', { name: '月明かりの港町' });
  await harbor.click();
  await expect(page.locator('#scene-choice-status')).toContainText('風景を読み込めませんでした');
  await expect(host).toHaveAttribute('data-active-scene', 'tokyo');
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(page.getByRole('button', { name: '東京の屋上' })).toHaveAttribute('aria-pressed', 'true');
  await page.unroute('**/art/harbor-background.png');
  await harbor.click();
  await expect(host).toHaveAttribute('data-active-scene', 'harbor');
  await expect(page.locator('canvas')).toHaveCount(1);
});
