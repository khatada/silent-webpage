import { expect, test } from '@playwright/test';

test('audio failure is visible in settings and the same sound can be retried', async ({ page }) => {
  await page.addInitScript(() => {
    const resume = AudioContext.prototype.resume;
    let calls = 0;
    AudioContext.prototype.resume = function () {
      calls++;
      return calls === 1 || calls === 3
        ? Promise.reject(new Error('Simulated audio interruption'))
        : resume.call(this);
    };
  });

  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await page.getByRole('button', { name: '設定を開く' }).click();
  const settings = page.getByRole('dialog');
  const feedback = settings.locator('#audio-status');
  const off = settings.getByRole('radio', { name: '無音', exact: true });
  const city = settings.getByRole('radio', { name: '街の音', exact: true });
  const ambient = settings.getByRole('radio', { name: 'アンビエント', exact: true });

  await city.click();
  await expect(feedback).toHaveText('音を再生できませんでした。もう一度お試しください。');
  await expect(feedback).toBeVisible();
  await expect(off).toBeChecked();

  await city.click();
  await expect(feedback).toBeEmpty();
  await expect(city).toBeChecked();

  await ambient.click();
  await expect(feedback).toHaveText('音を再生できませんでした。もう一度お試しください。');
  await expect(city).toBeChecked();

  await ambient.click();
  await expect(feedback).toBeEmpty();
  await expect(ambient).toBeChecked();
});
