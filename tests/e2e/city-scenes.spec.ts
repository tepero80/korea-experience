import { test, expect } from '@playwright/test';
import { getDestinations } from '../../lib/destinations';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== 'http://127.0.0.1:3000' || u.pathname.startsWith('/api/'))
      return route.abort();
    return route.continue();
  });
});

test('city photos open the matching guide and the return link restores the map pin', async ({
  page,
}, info) => {
  await page.goto('/destinations/busan');
  const album = page.getByRole('region', { name: 'Busan photographs', exact: true });
  await expect(album.getByRole('heading', { level: 1 })).toHaveText('Busan');
  const next = album.getByRole('button', { name: 'Next photo' });
  const previous = album.getByRole('button', { name: 'Previous photo' });
  const temple = album.getByRole('button', { name: 'Show Haedong Yonggungsa' });
  const link = album.locator('a[href^="/blog/"]');
  await expect(link).toHaveAttribute('href', '/blog/dadaepo-beach-from-busan-metro');
  await expect(link).toHaveAccessibleDescription('Take the metro to the sand flats for sunset.');
  await previous.click();
  await expect(link).toHaveAttribute('href', '/blog/haeundae-sky-capsule-vs-beach-train');
  await next.press('Enter');
  await expect(link).toHaveAttribute('href', '/blog/dadaepo-beach-from-busan-metro');
  await temple.press('ArrowRight');
  await expect(link).toHaveAttribute('href', '/blog/haeundae-sky-capsule-vs-beach-train');
  await temple.press('Enter');
  await expect(temple).toHaveAttribute('aria-pressed', 'true');
  await expect(link).toHaveAttribute('href', '/blog/osiria-to-haedong-yonggungsa-temple');
  await expect(link).toHaveAccessibleDescription('Follow the path down to a temple on the rocks.');
  await temple.press('ArrowLeft');
  await expect(link).toHaveAttribute('href', '/blog/dadaepo-beach-from-busan-metro');
  await album
    .locator('img')
    .first()
    .evaluate((img: HTMLImageElement) => img.decode());
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath('busan.jpg') });
  await link.click();
  await expect(page.locator('header[data-campaign-id],.article-header').first()).toContainText(
    'Dadaepo Beach',
  );
  await page.goBack();
  await album.getByRole('link', { name: 'Back to map' }).click();
  await expect(page.getByRole('button', { name: 'Busan', pressed: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Where to in Korea?' })).toBeInViewport();
});

test('each city scene uses a distinct real image and a guide for the selected region', async ({
  page,
}) => {
  for (const region of getDestinations()) {
    await page.goto('/destinations/' + region.id, { waitUntil: 'domcontentloaded' });
    const album = page.locator('[data-city-gallery]');
    const picks = album.locator('button[aria-pressed]');
    await expect(picks, region.id).toHaveCount(3);
    await page.evaluate(() => document.fonts.ready);
    const headingLines = await album.locator('h1').evaluate((h) => {
      const line = parseFloat(getComputedStyle(h).lineHeight);
      return Math.round(h.getBoundingClientRect().height / line);
    });
    expect(headingLines, region.name).toBe(1);
    for (const item of await album
      .locator('summary, a[href^="/destinations"], a[href^="/#map-"]')
      .all()) {
      const height = await item.evaluate((el) => el.getBoundingClientRect().height);
      expect(height, region.name).toBeLessThanOrEqual(48);
    }
    const photos = new Set<string>();
    for (const pick of await picks.all()) {
      await pick.click();
      await expect(pick).toHaveAttribute('aria-pressed', 'true');
      const url = await album.locator('a[href^="/blog/"]').getAttribute('href');
      expect(
        region.posts.some((guide) => url === '/blog/' + guide.slug),
        region.id + ' ' + url,
      ).toBe(true);
      const img = album.locator('img').first();
      const src = await img.evaluate(async (node: HTMLImageElement) => {
        await node.decode();
        return node.getAttribute('src');
      });
      expect(src).toMatch(/^\/images\//);
      expect(await pick.locator('img').getAttribute('src')).toBe(src);
      photos.add(src!);
    }
    expect(photos.size).toBe(3);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      region.id,
    ).toBe(true);
  }
});
