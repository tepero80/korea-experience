import { expect, test } from '@playwright/test';
import { headerCopy } from '../../data/localization/header';
import { navCopy } from '../../data/localization/navigation';
import release from '../../data/localization/release.json';
import { LANGUAGES, TRANSLATED_LOCALES, localePath } from '../../lib/i18n';

const englishStory = '/blog/dadaepo-beach-from-busan-metro';
const languages = ['en', ...TRANSLATED_LOCALES] as const;
test.skip(
  !release.published && process.env.KE_LOCALIZATION_PREVIEW !== '1',
  'Requires localized pages',
);

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://127.0.0.1:3000' || url.pathname.startsWith('/api/'))
      return route.abort();
    return route.continue();
  });
});

test('every edition exposes the same sections, account actions and language menu', async ({
  page,
}) => {
  for (const locale of languages) {
    const nav = navCopy(locale);
    const tag = LANGUAGES[locale].tag;
    await page.goto(localePath(locale, '/tools'));
    const banner = page.getByRole('banner');
    await expect(banner).toHaveAttribute('lang', tag);
    await expect(page.getByRole('contentinfo')).toHaveAttribute('lang', tag);
    await expect(
      page.locator('.site-header a[href^="/community"], .site-footer a[href^="/community"]'),
    ).toHaveCount(0);
    await expect(banner.getByRole('button', { name: nav('search'), exact: true })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect((await banner.boundingBox())!.height).toBeLessThanOrEqual(89);
    expect(
      await banner.evaluate((node) => node.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true);

    const mobile = page.viewportSize()!.width <= 980;
    const menu = banner.locator('.mobile-menu-button summary');
    if (mobile) {
      await expect(menu).toHaveAccessibleName(headerCopy(locale)('openMenu'));
      await menu.press('Enter');
    }
    const links = banner.getByRole('navigation').getByRole('link');
    const targets = await links.evaluateAll((items) => items.map((node) => node.getBoundingClientRect().width));
    expect(Math.min(...targets)).toBeGreaterThanOrEqual(44);
    const paths = ['/blog/category/plan-your-trip', '/destinations', '/blog', '/tools'];
    if (mobile) paths.push('/saved', '/saved#account');
    expect(
      await links.evaluateAll((items) => items.map((item) => item.getAttribute('href'))),
    ).toEqual(paths.map((path) => localePath(locale, path)));
    await expect(banner.getByRole('link', { name: nav('saved'), exact: true })).toHaveAttribute(
      'href',
      localePath(locale, '/saved'),
    );
    await expect(banner.getByRole('link', { name: nav('account'), exact: true })).toHaveAttribute(
      'href',
      localePath(locale, '/saved#account'),
    );

    const summary = banner.locator('summary').filter({ hasText: LANGUAGES[locale].label });
    await summary.click();
    await expect(banner.locator('.mobile-nav')).toBeHidden();
    const choices = banner.locator('details ul');
    await expect(choices.locator('li')).toHaveText(languages.map((code) => LANGUAGES[code].label));
    await expect(choices.getByRole('link')).toHaveCount(7);
    await expect(choices).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Tab');
    await expect(choices.getByRole('link').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(choices).toBeHidden();
    await expect(summary).toBeFocused();
  }
});

test('search retries and opens translated or English guides without losing the chosen edition', async ({
  page,
}) => {
  test.skip(
    process.env.KE_LOCALIZATION_PREVIEW === '1',
    'Preview translations are excluded from the public search index',
  );
  let loads = 0;
  await page.route('**/search-index-ko.json', (route) =>
    ++loads === 1 ? route.abort() : route.continue(),
  );
  await page.goto('/ko');
  const banner = page.getByRole('banner');
  const summary = banner.locator('summary').filter({ hasText: '한국어' });
  const trigger = banner.getByRole('button', { name: '가이드 검색' });
  await summary.click();
  await page.keyboard.press('Control+k');
  await expect(banner.locator('details[open]')).toHaveCount(0);
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: '다시 시도' }).click();
  const input = dialog.getByRole('searchbox');
  await input.fill('qzflp9xp4zz');
  await expect(dialog.getByText(headerCopy('ko')('noMatches'))).toBeVisible();
  const result = dialog.getByRole('link').first();
  for (const query of ['첫 한국 여행', 'Your First Korea Trip']) {
    await input.fill(query);
    await expect(result).toHaveAttribute('href', '/ko/blog/first-trip-to-korea-planning-guide');
    await expect(result.locator('strong')).toContainText('첫 한국 여행');
    await expect(result.locator('strong')).toHaveAttribute('lang', 'ko');
  }
  await input.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await input.fill('Dadaepo Beach by Metro');
  await expect(result).toHaveAttribute('href', englishStory + '?lang=ko');
  await expect(result).toHaveAttribute('hreflang', 'en');
  await expect(result.locator('strong')).toHaveAttribute('lang', 'en');
  await expect(result).toContainText('영어');
  await result.click();
  await expect(page).toHaveURL((url) => url.pathname === englishStory && url.search === '?lang=ko');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(banner).toHaveAttribute('lang', 'ko');
  await summary.click();
  await banner.getByRole('link', { name: 'English', exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === englishStory && !url.search);
  expect(loads).toBe(2);
});

test('a newly selected postcard city survives a language switch and outside clicks dismiss the menu', async ({
  page,
}) => {
  await page.goto('/?utm_source=fixture');
  const banner = page.getByRole('banner');
  const summary = banner.locator('summary').filter({ hasText: 'English' });
  await summary.click();
  await page.mouse.click(4, 8);
  await expect(banner.locator('details[open]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Seoul', exact: true }).click();
  await summary.click();
  await expect(banner.getByRole('link', { name: '한국어' })).toHaveAttribute(
    'href',
    '/ko#map-seoul',
  );
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the language selector still links to the current English story', async ({ page }) => {
    await page.goto(englishStory);
    const banner = page.getByRole('banner');
    await banner.locator('summary').filter({ hasText: 'English' }).click();
    await expect(banner.getByRole('link', { name: '한국어' })).toHaveAttribute(
      'href',
      englishStory + '?lang=ko',
    );
  });
});

test('the account service can open local guide search without sending a query', async ({
  page,
}) => {
  await page.goto('/ko/blog#search');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('searchbox')).toBeFocused();
  await expect(dialog.getByRole('searchbox')).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});
