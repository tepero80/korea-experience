import { expect, test } from '@playwright/test';
import { toolCopy } from '../../components/localized-tools/copy';
import { destinationCopy } from '../../data/localization/destinations';
import release from '../../data/localization/release.json';
import { uiCopy } from '../../data/localization/ui';
import { LANGUAGES, TRANSLATED_LOCALES, localePath } from '../../lib/i18n';
import { passShareUrl } from '../../lib/tool-share';

const firstGuide = '/blog/first-trip-to-korea-planning-guide';
test.skip(!release.published && process.env.KE_LOCALIZATION_PREVIEW !== '1', 'Requires a localized export');

for (const locale of TRANSLATED_LOCALES) {
  const prefix = localePath(locale, '/');
  const copy = uiCopy[locale];
  const t = toolCopy(locale);

  test(`${locale} switches language, finds a guide and opens a destination`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    const languageMenu = page.getByRole('banner').locator('details').filter({
      has: page.locator('summary').getByText('English', { exact: true }),
    });
    await languageMenu.locator('summary').click();
    const menuBounds = await languageMenu.locator('ul').boundingBox();
    expect(menuBounds!.x).toBeGreaterThanOrEqual(0);
    expect(menuBounds!.x + menuBounds!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    await languageMenu.getByRole('link', { name: LANGUAGES[locale].label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${prefix}$`));
    await expect(page.locator('html')).toHaveAttribute('lang', LANGUAGES[locale].tag);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.headline);
    await expect(page.locator('main #featured-guides-title')).toBeVisible();
    await expect(page.locator('main #winter-trip-planning')).toBeVisible();
    await expect(page.locator('main #home-categories-title')).toBeVisible();
    await page.waitForLoadState('load');
    const layout = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(layout.content).toBeLessThanOrEqual(layout.viewport);
    if (locale === 'ko') {
      const font = await page.locator('main h1').evaluate(async (heading) => {
        const faces = await document.fonts.load('500 20px "Pretendard Variable"', '가나다');
        return { family: getComputedStyle(heading).fontFamily, loaded: faces.some((face) => face.status === 'loaded') };
      });
      expect(font.family).toContain('Pretendard Variable');
      expect(font.loaded).toBe(true);
    }

    const search = page.getByRole('searchbox', { name: copy.searchLabel });
    const allGuides = page.locator('#guides details');
    if (await allGuides.count()) {
      const lastGuide = allGuides.locator('a').last();
      await expect(lastGuide).toBeHidden();
      await allGuides.locator('summary').click();
      await expect(lastGuide).toBeVisible();
      await expect(allGuides.locator('summary')).toHaveAccessibleName(copy.listFewer);
      await allGuides.locator('summary').click();
      await expect(lastGuide).toBeHidden();
    }
    const guideResult = page.locator(`#guides a[href="${prefix}${firstGuide}"]`);
    const title = await guideResult.innerText();
    await search.fill('ke-no-match-7y2');
    await expect(page.locator('#guides')).toContainText(copy.noResults, { timeout: 300 });
    await search.fill(title);
    await expect(guideResult).toBeVisible({ timeout: 300 });
    if (locale === 'ko' && [390, 1440].includes(page.viewportSize()!.width)) {
      await page.screenshot({ path: info.outputPath('localized-home.png') });
    }
    await guideResult.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('#quick-answer')).toBeVisible();
    await page.locator('.answer-conditions > summary').click();
    await expect(page.locator('.quick-choices > li').first()).toBeVisible();
    await page.locator('#guide-details > summary').click();
    const firstTopic = page.locator('#guide-details nav a').first();
    const headingId = (await firstTopic.getAttribute('href'))!.slice(1);
    const headingText = await firstTopic.innerText();
    await firstTopic.click();
    await expect(page.locator(`article h2[id=${JSON.stringify(headingId)}]`)).toHaveText(headingText);
    await expect.poll(() => decodeURIComponent(new URL(page.url()).hash.slice(1)), { timeout: 300 }).toBe(headingId);
    await expect(page.locator('#sources-and-checks li a').first()).toBeVisible();
    await expect(page.locator('#sources-and-checks li time').first()).toHaveAttribute('datetime', /\d{4}-\d{2}-\d{2}/);
    const localMenu = page.locator('details').filter({ has: page.locator('summary').getByText(LANGUAGES[locale].label, { exact: true }) });
    await localMenu.locator('summary').click();
    await localMenu.getByRole('link', { name: 'English', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${firstGuide}$`));
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.goto(`${prefix}/destinations`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.destinations);
    await page.locator(`main a[href="${prefix}/destinations/seoul"]`).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(destinationCopy.seoul[locale].name);
    await expect(page.locator('[aria-labelledby="travel-tips-title"] h3')).toHaveCount(3);
    const directory = page.locator('.guide-directory');
    await directory.locator('summary').click();
    await expect(directory.getByRole('link').first()).toBeVisible();
    await expect(page.locator('[aria-labelledby="destination-places-title"] .place-card').first()).toBeVisible();
    await expect(page.locator('[aria-labelledby="destination-sources-title"] time').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test(`${locale} calculates transit and budget and preserves a saved itinerary`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${prefix}/tools/transit-pass`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('transitTitle'));
    await page.locator('#journeys').fill('12');
    await page.getByRole('button', { name: t('comparePass'), exact: true }).click();
    await expect(page.locator('.tool-result h2').first()).toBeVisible({ timeout: 300 });
    await page.locator('#journeys').fill('13');
    await expect(page.getByText(t('stalePass'))).toBeVisible({ timeout: 300 });
    if (locale === 'ko' && [390, 1440].includes(page.viewportSize()!.width)) {
      await page.screenshot({ path: info.outputPath('localized-transit-result.png'), fullPage: true });
    }

    await page.goto(`${prefix}/tools/trip-budget`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('budgetTitle'));
    await page.getByRole('button', { name: t('budgetComfort'), exact: true }).click();
    await page.getByRole('button', { name: t('budgetCalculate'), exact: true }).click();
    await expect(page.locator('.tool-result h2').first()).toBeVisible({ timeout: 300 });
    await page.getByRole('button', { name: t('budgetKeep'), exact: true }).click();
    await expect(page.getByRole('heading', { name: t('budgetCompare') })).toBeVisible({ timeout: 300 });
    await page.reload();
    await expect(page.locator('.tool-result h2').first()).toBeVisible();

    await page.goto(`${prefix}/tools/itinerary`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('itineraryTitle'));
    const stop = 'Gyeongbokgung QA';
    await page.getByLabel(t('boardPlace'), { exact: true }).fill(stop);
    await page.getByRole('button', { name: t('boardSave'), exact: true }).click();
    await expect(page.getByRole('heading', { name: stop, exact: true })).toBeVisible({ timeout: 300 });
    await page.reload();
    await expect(page.getByRole('heading', { name: stop, exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('language switching retains only validated public calculation inputs', async ({ page }) => {
  const share = new URL(passShareUrl({ days: 3, journeys: 17, averageFare: 1550, needsCard: true, uncoveredCost: 0 }));
  await page.goto('/ko' + share.pathname + share.search + '&extra=private-test-value');
  const english = page.getByRole('link', { name: 'English', exact: true });
  await page.locator('summary').getByText(LANGUAGES.ko.label, { exact: true }).click();
  await expect(english).toHaveAttribute('href', share.pathname + share.search);
  await english.click();
  await expect(page).toHaveURL((url) => url.pathname === share.pathname && url.search === share.search);
  await expect(page.locator('#journeys')).toHaveValue('17');
  expect(new URL(page.url()).searchParams.has('extra')).toBe(false);
});

test('Busan recommendations and routes open full articles in Korean', async ({ page }) => {
  await page.goto('/ko/destinations/busan');
  const cards = page.locator('#destination-guides .guide-card');
  const planningLinks = page.locator('#travel-plans a[href*="/blog/"]');
  await expect(cards).toHaveCount(6);
  await expect(planningLinks).toHaveCount(3);
  expect(await cards.evaluateAll((links) => links.every((a) => a.getAttribute('href')?.startsWith('/ko/blog/')))).toBe(true);
  expect(await planningLinks.evaluateAll((links) => links.every((a) => a.getAttribute('href')?.startsWith('/ko/blog/')))).toBe(true);
  for (const [section, slug] of [
    ['#destination-guides', 'haeundae-sky-capsule-vs-beach-train'],
    ['#travel-plans', 'gimhae-airport-to-busan'],
  ]) {
    const guide = `/ko/blog/${slug}`;
    await page.locator(`${section} a[href="${guide}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${guide}$`));
    await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
    await page.locator('#guide-details > summary').click();
    await expect(page.locator('#guide-details nav a').first()).toBeVisible();
    await expect(page.locator('#sources-and-checks li a').first()).toBeVisible();
    await page.goBack();
    await expect(cards).toHaveCount(6);
  }
});
