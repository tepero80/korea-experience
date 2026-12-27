import { expect, test, type Page } from '@playwright/test';
import jsQR from 'jsqr';
import sharp from 'sharp';
import { debutLink, DEBUT_PATH } from '../../lib/debut-campaign';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.origin === 'http://127.0.0.1:3000' && !url.pathname.startsWith('/api/')
      ? route.continue()
      : route.abort();
  });
});

async function perform(page: Page) {
  for (let q = 1; q <= 5; q++) {
    await page
      .getByRole('group', { name: 'Question ' + q + ' of 5' })
      .getByRole('button')
      .first()
      .click();
  }
  await expect(page.getByRole('list', { name: 'Group lineup' })).toBeVisible();
}

test('a stage pass carries a four-person lineup through successive handoffs', async ({
  page,
}, info) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (url: string) => document.body.setAttribute('data-invite', url) },
    }),
  );
  await page.goto(DEBUT_PATH + '?lang=ko&note=PRIVATE');
  await expect(page.getByRole('heading', { name: 'Your K-pop debut' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('textbox')).toHaveCount(0);
  for (const ids of ['a', 'ab', 'abc', 'abcd']) {
    if (ids.length > 1) await expect(page.getByText(/invited you to join LUNALOOP/)).toBeVisible();
    await perform(page);
    const expected = debutLink('friend') + '#crew=' + ids;
    const list = page.getByRole('list', { name: 'Group lineup' });
    await expect(list.getByRole('listitem')).toHaveCount(ids.length);
    await expect(list).toContainText('NUVAE');
    const copy = ids.length === 4 ? 'Copy lineup link' : 'Copy invite link';
    await page.getByRole('button', { name: copy }).click();
    await expect(page.locator('body')).toHaveAttribute('data-invite', expected);
    if (ids.length === 1 || ids.length === 4) {
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Save card' }).click();
      const path = info.outputPath(ids + '.png');
      await (await download).saveAs(path);
      const image = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      expect([image.info.width, image.info.height]).toEqual([1080, 1350]);
      expect(jsQR(new Uint8ClampedArray(image.data), 1080, 1350)?.data).toBe(expected);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    if (ids.length === 4)
      await page.getByRole('main').screenshot({ path: info.outputPath('lineup.png') });
    const next = new URL(expected);
    await page.goto(next.pathname + next.search + next.hash);
  }
  await expect(page.getByText('Lineup complete')).toBeVisible();
  await expect(page.getByRole('group', { name: /Question/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Start a new group' }).click();
  await expect(page.getByRole('group', { name: 'Question 1 of 5' })).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
});

test('invalid invite, clipboard denial and retake leave the quiz usable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 725 });
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined }),
  );
  await page.goto(DEBUT_PATH + '#crew=aa');
  await expect(page.getByText(/This invite didn’t work/)).toBeVisible();
  await perform(page);
  await page.getByRole('button', { name: 'Copy invite link' }).click();
  await expect(page.getByRole('textbox', { name: 'Group link' })).toHaveValue(
    debutLink('friend') + '#crew=a',
  );
  await page.getByRole('button', { name: 'Retake quiz' }).click();
  await expect(page.getByRole('textbox', { name: 'Group link' })).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Question 1 of 5' })).toBeVisible();
});

test('the language menu keeps a friend’s group, without noisy query parameters', async ({
  page,
}) => {
  await page.goto(DEBUT_PATH + '?note=PRIVATE#crew=ab');
  await expect(page.getByText(/invited you to join LUNALOOP/)).toBeVisible();
  const picker = page.getByRole('banner').locator('details').filter({ hasText: '한국어' }).first();
  await picker.locator('summary').click();
  const link = picker.locator('a[lang="ko"]');
  await expect(link).toHaveAttribute('href', DEBUT_PATH + '?lang=ko#crew=ab');
  await link.click();
  await expect(page.getByText(/invited you to join LUNALOOP/)).toBeVisible();
  await perform(page);
  await expect(page.getByText('3 of 4 spots filled')).toBeVisible();
});
