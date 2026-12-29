import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import sharp from 'sharp';
import jsQR from 'jsqr';
import { challenges } from '../../lib/play/catalog';
import { playLink } from '../../lib/play/campaign';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url());
    return u.origin === 'http://127.0.0.1:3000' && !u.pathname.startsWith('/api/')
      ? route.continue()
      : route.abort();
  });
});
async function answer(page: Page, indices = [0, 1, 2]) {
  for (const n of indices) {
    const block = page.locator('main [role=group]');
    const before = await block.getAttribute('aria-label');
    await block.getByRole('button').nth(n).click();
    if (before)
      await expect
        .poll(() => block.evaluateAll((nodes) => nodes[0]?.getAttribute('aria-label') ?? null))
        .not.toBe(before);
  }
}
test('the complete playable catalog is browsable without starting an account', async ({
  page,
}, info) => {
  await page.goto('/play?id=stage-01');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://koreaexperience.com/play',
  );
  const shelf = page.locator('#collection');
  const links = await shelf
    .locator('details a')
    .evaluateAll((nodes) =>
      nodes.map((node) => new URL((node as HTMLAnchorElement).href).searchParams.get('id')),
    );
  expect(links).toEqual(challenges.map((c) => c.id));
  await expect(page.getByRole('button', { name: 'Freeze, then blink' })).toBeEnabled();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath('play.jpg') });
  await shelf.getByRole('searchbox').fill('games-01');
  await shelf.getByRole('link', { name: /Light stick loop/ }).click();
  await expect(page.getByText(/The lights repeat/)).toBeVisible();
  await answer(page, [1, 2, 0]);
  await expect(page.getByText(/Score 3\/3/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play again' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const results = await new AxeBuilder({ page })
    .include('main')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(results.violations.map((v) => [v.id, v.nodes[0].target])).toEqual([]);
});
test('a result card and its reusable friend link open the same comparison safely', async ({
  page,
}, info) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (s: string) => document.body.setAttribute('data-copied', s) },
    }),
  );
  await page.goto('/play?id=stage-01&note=SECRET');
  await expect(page.getByText(/The camera finds you/)).toBeVisible();
  await answer(page);
  await expect(page.getByText('Still-frame star', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Copy invite' }).click();
  const link = await page.locator('body').getAttribute('data-copied');
  expect(link).toEqual(playLink('stage-01', 'friend', 'link') + '#match=stage-01.2');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save card' }).click();
  const file = info.outputPath('card.png');
  await (await download).saveAs(file);
  const img = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  expect([img.info.width, img.info.height]).toEqual([1080, 1350]);
  expect(jsQR(new Uint8ClampedArray(img.data), 1080, 1350)?.data).toBe(
    playLink('stage-01', 'friend', 'card') + '#match=stage-01.2',
  );
  const u = new URL(link!);
  await page.goto(u.pathname + u.search + u.hash);
  await expect(page.getByText(/A friend invited you/)).toBeVisible();
  await answer(page, [0, 1, 2]);
  await expect(page.getByRole('heading', { name: 'Kindred spirits' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your Seoul night' })).toBeVisible();
  await page.getByRole('button', { name: 'Copy our plan' }).click();
  const plan = await page.locator('body').getAttribute('data-copied');
  expect(plan).toContain('Pick a street snack to split.');
  expect(plan).toContain('Choose a dessert by its color.');
  expect(plan).not.toContain('SECRET');
  await page.locator('main').screenshot({ path: info.outputPath('duo.jpg') });
  await expect(
    page
      .getByRole('region', { name: 'Play another' })
      .or(page.getByRole('heading', { name: 'Play another' })),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Clear history' }).click();
  await expect(page.getByText('Recently played')).toHaveCount(0);
});
test('localized rounds preserve a safe invite and tolerate unavailable local storage', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw Error('Blocked');
    };
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await page.goto('/play?id=stage-01&lang=ko&x=PRIVATE#match=stage-01.4');
  await expect(page.getByText(/A friend invited you/)).toBeVisible();
  await expect(page.getByRole('banner').locator('a[lang="ja"]').first()).toHaveAttribute(
    'href',
    '/play?id=stage-01&lang=ja#match=stage-01.4',
  );
  for (const loc of ['ja', 'es', 'id', 'th']) {
    const menu = page.locator('main select');
    await menu.selectOption(loc);
    await expect(page.locator('main [role=group] button').first()).toHaveAttribute('lang', loc);
    expect(new URL(page.url()).hash).toBe('#match=stage-01.4');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await answer(page);
  await page.getByRole('button', { name: 'คัดลอกลิงก์ชวนเพื่อน' }).click();
  await expect(page.locator('main input[readonly]')).toHaveValue(
    playLink('stage-01', 'friend', 'link') + '&edition=th#match=stage-01.2',
  );
});
test('invalid URL inputs are discarded and the next round works', async ({ page }) => {
  await page.goto('/play?id=oops&name=PRIVATE#match=stage-01.9');
  await expect(page.getByText(/This link is incomplete/)).toBeVisible();
  await answer(page);
  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(page.getByRole('group', { name: 'Round 1' })).toBeVisible();
  await expect(page.getByRole('main')).not.toContainText('PRIVATE');
});

test('clearing play history also removes the code in an open tab', async ({ page, context }) => {
  await page.goto('/play?id=food-01');
  await expect(
    page.getByRole('group', { name: 'Round 1' }).getByRole('button').first(),
  ).toBeEnabled();
  await answer(page);
  const other = await context.newPage();
  await other.route('**/*', (r) =>
    new URL(r.request().url()).origin === 'http://127.0.0.1:3000' ? r.continue() : r.abort(),
  );
  await other.goto('/play?id=stage-01');
  await expect(other.getByText('Recently played')).toBeVisible();
  await page.getByRole('button', { name: 'Clear history' }).click();
  await expect(other.getByText('Recently played')).toHaveCount(0);
  await other.close();
});

test('the keyboard can jump to search without discarding an invitation',async ({page})=>{
 await page.goto('/play?id=stage-01#match=stage-01.0');
 const jump=page.getByRole('button',{name:/Explore all 300/});
 await expect(page.getByText(/A friend invited you/)).toBeVisible();
 await jump.press('Enter'); await page.keyboard.press('Tab');
 await expect(page.getByRole('searchbox')).toBeFocused();
 expect(new URL(page.url()).hash).toBe('#match=stage-01.0');
});

test('an invite with different styles keeps both roles when copying is unavailable', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          throw new Error('Clipboard unavailable');
        },
      },
    }),
  );
  await page.goto('/play?id=food-01#match=food-01.2');
  await expect(page.getByText(/A friend invited you/)).toBeVisible();
  await answer(page, [0, 0, 0]);
  await page.getByRole('button', { name: 'Copy our plan' }).click();
  const fallback = page.getByRole('textbox', { name: 'Your Seoul night' });
  await expect(fallback).toHaveValue(
    'Your Seoul night\nInvite sender · Pick a street snack to split.\nInvited player · Pick a song for the walk home.',
  );
  await expect(fallback).toHaveAttribute('readonly', '');
});
