import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import sharp from 'sharp';
import jsQR from 'jsqr';
import { leaveByLink } from '../../lib/leave-by-campaign';

const slug = '/tools/leave-by';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url());
    return u.origin === 'http://127.0.0.1:3000' && !u.pathname.startsWith('/api/')
      ? route.continue()
      : route.abort();
  });
});

test('travelers can find the departure planner outside the guide queue', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.locator('main a[href="' + slug + '"]')).toBeVisible();
  await page.goto('/tools');
  await expect(page.locator('main a[href="' + slug + '"]')).toBeVisible();
  await page.goto('/ko/tools');
  await expect(page.locator('main a[href="' + slug + '?lang=ko"]')).toBeVisible();
  await page.locator('main a[href="' + slug + '?lang=ko"]').click();
  const breadcrumb = page.locator('main .breadcrumbs a');
  await expect(breadcrumb).toHaveAttribute('href', '/ko/tools');
  await expect(page.locator('main a[href*="seoul-new-years-eve-bosingak-or-ddp"]')).toHaveAttribute(
    'href',
    /\?lang=ko$/,
  );
  await breadcrumb.click();
  await expect(page).toHaveURL('http://127.0.0.1:3000/ko/tools');
  await page.goto('/instagram');
  await expect(page.locator('main a[href="' + leaveByLink('instagram') + '"]')).toBeVisible();
  await page.screenshot({ path: info.outputPath('directory.png') });
  await page.goto('/blog/seoul-new-years-eve-bosingak-or-ddp');
  const prompt = page.locator('main a[href="' + slug + '#last-ride"]');
  await expect(prompt).toBeVisible();
  await prompt.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('referral.png') });
  await prompt.click();
  await expect(page.getByRole('radio', { name: 'Last ride' })).toBeChecked();
});

test('traveler can check, correct, copy and save a Korean departure time', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          (window as unknown as { copied: string }).copied = text;
        },
      },
    });
  });
  await page.goto(slug);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('When should I leave?');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://koreaexperience.com' + slug,
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath('start.png'), fullPage: true });
  await page.getByRole('button', { name: 'Try flight example' }).press('Enter');
  await expect(page.locator('#leave-answer')).toHaveText('16:20');
  await page.screenshot({ path: info.outputPath('flight.png'), fullPage: true });
  await page.locator('#leave-journey').fill('');
  await expect(page.locator('#leave-result')).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Download PNG' })).not.toBeVisible();
  await page.getByRole('button', { name: 'Calculate leave time' }).click();
  await expect(page.locator('#leave-journey')).toBeFocused();
  await page.screenshot({ path: info.outputPath('correct.png') });

  await page.getByRole('button', { name: 'Try last ride example' }).click();
  await expect(page.locator('#leave-answer')).toHaveText('00:15');
  await page.locator('#leave-date').fill('2031-01-01');
  await page.locator('#leave-time').fill('00:10');
  await page.getByRole('button', { name: 'Calculate leave time' }).click();
  await expect(page.locator('#leave-answer')).toHaveText('23:35');
  await page.getByRole('button', { name: 'Copy group text' }).click();
  const copied = await page.evaluate(() => (window as unknown as { copied: string }).copied);
  expect(copied).toContain('2030-12-31 23:35 KST');
  expect(copied).toContain(leaveByLink('shared'));
  expect(page.url()).not.toMatch(/2031|00:10|23:35/);
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG' }).click();
  const download = await pending;
  const path = info.outputPath('group.png');
  await download.saveAs(path);
  expect(await sharp(path).metadata()).toMatchObject({ width: 1080, height: 1350, format: 'png' });
  const image = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const code = jsQR(new Uint8ClampedArray(image.data), image.info.width, image.info.height);
  expect(code?.data).toBe(leaveByLink('shared'));
  await page.screenshot({ path: info.outputPath('ride.png'), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  const results = await new AxeBuilder({ page })
    .include('main')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
  const destination = new URL(code!.data);
  await page.goto(destination.pathname + destination.search);
  await expect(page.locator('#leave-time')).toBeEnabled();
  await expect(page.locator('#leave-time')).toHaveValue('');
  await expect(page.locator('#leave-result')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('skipping navigation and going back keeps the planned departure intact', async ({ page }) => {
  for (const hash of ['', '#last-ride']) {
    await page.goto(slug + hash);
    await expect(page.locator('#leave-date')).toBeEnabled();
    await page.getByRole('link', { name: 'Skip to content' }).press('Enter');
    await expect(page).toHaveURL(/#main-content$/);
    await page.getByRole('button', { name: 'Try last ride example' }).click();
    await expect(page.locator('#leave-answer')).toHaveText('00:15');
    await page.goBack();
    await expect(page).toHaveURL('http://127.0.0.1:3000' + slug + hash);
    await expect(page.locator('#leave-answer')).toHaveText('00:15');
  }
});

test('the result and group text warn about missed times while a page stays open', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2030-12-31T23:34:00+09:00') });
  await page.goto(slug);
  await page.getByRole('button', { name: 'Try last ride example' }).click();
  await page.locator('#leave-time').fill('00:10');
  await page.getByRole('button', { name: 'Calculate leave time' }).click();
  await expect(page.locator('#leave-answer')).toHaveText('23:35');
  await page.getByText('View group text', { exact: true }).click();
  const result = page.locator('#leave-result');
  await expect(result).not.toContainText('has passed');
  await page.clock.fastForward(120_000);
  await expect(
    result.getByRole('status').filter({ hasText: 'Leave time has passed.' }),
  ).toHaveCount(1);
  await expect(result.locator('details')).toContainText('Leave time has passed.');
  await page.clock.fastForward(36 * 60_000);
  await expect(result.locator('details')).toContainText('Departure time has passed.');
  await page.locator('#leave-journey').fill('45');
  await expect(result).toHaveCount(0);
});
