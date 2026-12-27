import { expect, test, type Page } from '@playwright/test';
import jsQR from 'jsqr';
import sharp from 'sharp';
import { quizQuestions as food } from '../../lib/korean-food-quiz';
import { quizQuestions as city } from '../../lib/korean-city-quiz';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.origin === 'http://127.0.0.1:3000' && !url.pathname.startsWith('/api/')
      ? route.continue()
      : route.abort();
  });
});

async function play(page: Page, slug: string) {
  const main = page.getByRole('main');
  if (slug === 'korean-name') {
    await expect(main.getByRole('textbox')).toHaveCount(0);
    await main.getByRole('button', { name: 'Generate Korean names' }).click();
    const names = main.getByRole('group', { name: 'Pick a different card' }).getByRole('button');
    await expect(names).toHaveCount(6);
    const first = await main.locator('canvas').getAttribute('aria-label');
    await names.nth(1).click();
    await expect(main.locator('canvas')).not.toHaveAttribute('aria-label', first!);
  } else if (slug === 'korean-typing-test') {
    await main.getByRole('button', { name: /Start Test/ }).click();
    await main.getByRole('textbox', { name: 'Type the Korean prompt' }).fill('PRIVATE');
    await main.getByRole('button', { name: 'Stop Test' }).click();
  } else if (slug === 'convenience-store-meals') {
    await main.getByRole('button', { name: /Generate My Combo/ }).click();
  } else {
    const questions = slug === 'korean-food-quiz' ? food : city;
    for (const question of questions) {
      await main.getByRole('button', { name: question.options[0].text, exact: true }).click();
    }
  }
}

for (const slug of [
  'korean-name',
  'korean-food-quiz',
  'korean-city-quiz',
  'korean-typing-test',
  'convenience-store-meals',
]) {
  test(slug + ' gives friends a clean invitation and a scannable PNG', async ({ page }, info) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text: string) => {
            document.body.dataset.copied = text;
          },
        },
      });
    });
    const path = '/tools/' + slug;
    const canonical = 'https://koreaexperience.com' + path;
    await page.goto(path + '?lang=ko&note=PRIVATE');
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', canonical);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      'https://koreaexperience.com/images/cards/tool-' + slug + '.jpg',
    );
    await expect(page.locator('main a[href="/ko/tools"]').first()).toBeVisible();
    await play(page, slug);
    const region = page.getByRole('region', { name: 'Share your result' });
    await expect(region.locator('canvas')).not.toHaveAttribute('aria-label', /PRIVATE/);
    await expect(region.getByRole('link')).toHaveAttribute(
      'href',
      '/tools/kpop-stage-name?lang=ko',
    );
    await region.getByRole('button', { name: 'Copy invite link' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-copied', canonical);
    const download = page.waitForEvent('download');
    await region.getByRole('button', { name: 'Download PNG' }).click();
    const imagePath = info.outputPath(slug + '.png');
    await (await download).saveAs(imagePath);
    expect(await sharp(imagePath).metadata()).toMatchObject({
      width: 1080,
      height: 1350,
      format: 'png',
    });
    const image = await sharp(imagePath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const code = jsQR(new Uint8ClampedArray(image.data), image.info.width, image.info.height);
    expect(code?.data).toBe(canonical);
    await page.screenshot({ path: info.outputPath('result.png'), fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    expect(errors).toEqual([]);
  });
}

test('a denied copy exposes a manual link and never claims success', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          throw new Error('denied');
        },
      },
    });
  });
  await page.goto('/tools/korean-name?lang=ko&note=PRIVATE');
  await expect(page.locator('main a[href="/ko/tools"]').first()).toBeVisible();
  await page.getByRole('button', { name: 'Generate Korean names' }).click();
  const region = page.getByRole('region', { name: 'Share your result' });
  await region.getByRole('button', { name: 'Copy invite link' }).click();
  await expect(region.getByRole('status')).toHaveText(/manually/);
  await expect(region.getByRole('textbox')).toHaveValue(
    'https://koreaexperience.com/tools/korean-name',
  );
});

test('a file-capable share menu receives the PNG with a fresh link and no typed text', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', {
      value: async (data: ShareData) => {
        document.body.dataset.shared = JSON.stringify([
          data.url,
          data.files?.[0].name,
          data.files?.[0].type,
          data.text,
        ]);
      },
    });
  });
  await page.goto('/tools/korean-typing-test?lang=ko&note=PRIVATE');
  await expect(page.locator('main a[href="/ko/tools"]').first()).toBeVisible();
  await play(page, 'korean-typing-test');
  await page.getByRole('button', { name: 'Share result', exact: true }).click();
  const data = JSON.parse((await page.locator('body').getAttribute('data-shared'))!);
  expect(data.slice(0, 3)).toEqual([
    'https://koreaexperience.com/tools/korean-typing-test',
    'korean-typing-test.png',
    'image/png',
  ]);
  expect(data[3]).not.toContain('PRIVATE');
});

test('typing stops at the deadline even between timer callbacks', async ({ page }) => {
  await page.goto('/tools/korean-typing-test');
  await page.getByRole('button', { name: /Start Test/ }).click();
  const input = page.getByRole('textbox', { name: 'Type the Korean prompt' });
  await input.evaluate((node: HTMLTextAreaElement) => {
    const now = performance.now();
    Object.defineProperty(performance, 'now', { configurable: true, value: () => now + 61000 });
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(node, 'abc');
    node.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(page.locator('div').getByText('0 CPM', { exact: true }).first()).toBeVisible();
  await expect(input).toHaveCount(0);
});
