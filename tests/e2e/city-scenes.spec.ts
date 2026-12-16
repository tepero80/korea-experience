import { test, expect } from '@playwright/test';
import sharp from 'sharp';
import { getDestinations } from '../../lib/destinations';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== 'http://127.0.0.1:3000' || u.pathname.startsWith('/api/'))
      return route.abort();
    return route.continue();
  });
});

test.describe('before the interactive controls load', () => {
  test.use({ javaScriptEnabled: false });

  test('postcard routes remain usable while photo buttons are inactive', async ({ page }) => {
    await page.goto('/');
    const postcard = page.locator('#postcard');
    await expect(page.getByRole('button', { name: 'Next destination' })).toBeDisabled();
    await postcard.getByRole('link', { name: /Explore Busan/ }).click();
    const album = page.locator('[data-city-gallery="busan"]');
    await expect(album.getByRole('button', { name: 'Next photo' })).toBeDisabled();
    await expect(album.getByRole('button', { name: 'Show Haedong Yonggungsa' })).toBeDisabled();
    await album.getByRole('link', { name: 'Dadaepo Beach' }).click();
    await expect(page).toHaveURL(/\/blog\/dadaepo-beach-from-busan-metro$/);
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

test('Busan navigation and captions stay readable while the sunset is pending or missing', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/busan-dadaepo-beach-sunset-*.webp', async (route) => {
    await pending;
    await route.abort();
  });
  await page.goto('/destinations/busan', { waitUntil: 'domcontentloaded' });
  const album = page.locator('[data-city-gallery]');
  const photo = album.getByRole('img');
  const checkContrast = async () => {
    const { data, info } = await sharp(await album.screenshot({ scale: 'css' }))
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const luminance = (rgb: number[]) =>
      rgb.reduce((sum, value, i) => {
        const channel = value / 255;
        const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        return sum + linear * [0.2126, 0.7152, 0.0722][i];
      }, 0);
    for (const item of [album.getByText('Back to map'), album.locator('h1'), album.locator('h2')]) {
      const { color, y } = await item.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return {
          color: getComputedStyle(el).color.match(/\d+/g)!.map(Number),
          y: Math.floor(
            box.top + box.height / 2 - el.closest('section')!.getBoundingClientRect().top,
          ),
        };
      });
      // Sample the empty left margin at the same height as each text row.
      const offset = (y * info.width + 2) * info.channels;
      const background = luminance([...data.subarray(offset, offset + 3)]);
      const ink = luminance(color);
      const contrast = (Math.max(ink, background) + 0.05) / (Math.min(ink, background) + 0.05);
      expect.soft(contrast, await item.innerText()).toBeGreaterThanOrEqual(4.5);
    }
  };
  try {
    expect(await photo.evaluate((img: HTMLImageElement) => img.complete)).toBe(false);
    await checkContrast();
  } finally {
    release();
  }
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && !img.naturalWidth))
    .toBe(true);
  await checkContrast();
  await expect(photo).toHaveAttribute('alt', /Dadaepo/);
  await expect(photo).toHaveCSS('animation-name', 'none');
  await expect(album.locator('button[aria-pressed]').first()).toHaveCSS(
    'transition-duration',
    '0s',
  );
  await album.getByRole('button', { name: 'Next photo' }).click();
  await expect(album.locator('h2')).toHaveText('Haedong Yonggungsa');
});

test.describe('high-density displays', () => {
  test.use({ deviceScaleFactor: 3 });

  test('Seoul thumbnails defer to the hero and keep the variant already shown', async ({
    page,
  }) => {
    const downloads: string[] = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'image' && request.url().includes('bukchon-evening'))
        downloads.push(new URL(request.url()).pathname);
    });
    await page.goto('/destinations/seoul');
    const album = page.locator('[data-city-gallery]');
    const picks = album.locator('button[aria-pressed]');
    const source = (img: HTMLImageElement) => img.decode().then(() => img.currentSrc);
    await expect(
      page.locator('link[rel="preload"][as="image"][imagesrcset*="/images/editorial/"]'),
    ).toHaveCount(1);
    for (const pick of await picks.all()) {
      await expect(pick.locator('img')).toHaveAttribute('loading', 'lazy');
      await expect(pick.locator('img')).toHaveAttribute('fetchpriority', 'low');
      await pick.click();
      await expect(pick).toHaveAttribute('aria-pressed', 'true');
      const hero = await album.getByRole('img').evaluate(source);
      expect(await pick.locator('img').evaluate(source)).toBe(hero);
    }
    expect(downloads).toEqual(['/images/editorial/bukchon-evening.webp']);
  });
});

test('Jeju and Sokcho captions identify dated views and current access in the active scene', async ({
  page,
}) => {
  const caption = page.locator('[data-city-gallery] [aria-live]');
  const date = caption.locator('time');
  const next = page.getByRole('button', { name: 'Next photo' });
  await page.goto('/destinations/jeju');
  await expect(date).toBeVisible();
  await expect(date).toHaveAttribute('datetime', '2024-06-17');
  await expect(date).toContainText(/Jun(e)? 2024/);
  await expect(caption).toContainText(/check .*before dawn/i);
  await next.click();
  await expect(date).toHaveAttribute('datetime', '2026-05-07');
  await expect(caption).not.toContainText(/before dawn/i);
  await page.goto('/ko/destinations/jeju');
  await expect(date).toContainText(/2024년 6월/);
  await expect(caption).toContainText(/(새벽|일출 전).*입장.*확인/);
  await expect(caption.locator('a')).toHaveAttribute(
    'href',
    '/ko/blog/seongsan-ilchulbong-by-bus-from-jeju-city',
  );
  await page.goto('/destinations/sokcho');
  await expect(date).toHaveAttribute('datetime', '2015-10-18');
  await expect(caption).toContainText(/cable car/i);
  await next.click();
  await expect(date).toHaveAttribute('datetime', '2022-12-09');
  await expect(caption).toContainText(/check .*ferry/i);
  await next.click();
  await expect(date).toHaveAttribute('datetime', '2008-08-31');
  await expect(caption).toContainText(/today.s (menu|stalls)/i);
  await page.goto('/destinations/pocheon');
  await expect(date).toHaveAttribute('datetime', '2008');
  await expect(date).toHaveText('2008');
  await next.click();
  await expect(date).toHaveAttribute('datetime', '2016-12');
  await expect(date).toContainText(/Dec(ember)? 2016/);
});

test('only completed horizontal swipes change the city photo', async ({ page }) => {
  await page.goto('/destinations/busan');
  const album = page.locator('[data-city-gallery]');
  const swipe = (dx: number, dy: number, cancel = false) =>
    album.evaluate(
      (target, { dx, dy, cancel }) => {
        const touch = (x: number, y: number) =>
          new Touch({ identifier: 1, target, clientX: x, clientY: y });
        const start = touch(150, 200);
        const end = touch(150 + dx, 200 + dy);
        target.dispatchEvent(new TouchEvent('touchstart', { touches: [start], bubbles: true }));
        if (cancel) target.dispatchEvent(new TouchEvent('touchcancel', { bubbles: true }));
        target.dispatchEvent(new TouchEvent('touchend', { changedTouches: [end], bubbles: true }));
      },
      { dx, dy, cancel },
    );
  await swipe(-90, 4);
  await expect(album.locator('h2')).toHaveText('Haedong Yonggungsa');
  await swipe(60, 120);
  await expect(album.locator('h2')).toHaveText('Haedong Yonggungsa');
  await swipe(90, 4, true);
  await expect(album.locator('h2')).toHaveText('Haedong Yonggungsa');
  await swipe(90, 4);
  await expect(album.locator('h2')).toHaveText('Dadaepo Beach');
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
