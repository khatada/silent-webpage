import { expect, test } from '@playwright/test';

test('a failed night scene can be retried from the page without losing reduced motion', async ({ page, hasTouch }) => {
  if (hasTouch) await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/art/tokyo-night.png', route => route.abort());

  await page.goto('./');
  const status = page.locator('#status');
  await expect(status).toContainText('夜景を表示できませんでした');
  await expect(page.locator('canvas')).toHaveCount(0);
  const retry = page.getByRole('button', { name: '夜景を読み込み直す' });
  await expect(retry).toBeVisible();

  await page.unroute('**/art/tokyo-night.png');
  if (hasTouch) {
    expect((await retry.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await retry.tap();
  } else {
    await page.keyboard.press('Tab');
    await expect(retry).toBeFocused();
    await page.keyboard.press('Enter');
  }

  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute('data-motion', 'paused');
  await expect(retry).toBeHidden();
  await expect(status).toBeHidden();
});
