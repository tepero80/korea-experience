import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { toolCopy } from '../../components/localized-tools/copy';
import { destinationCopy } from '../../data/localization/destinations';
import release from '../../data/localization/release.json';
import { uiCopy } from '../../data/localization/ui';
import { LANGUAGES, TRANSLATED_LOCALES, localePath } from '../../lib/i18n';
import { passShareUrl } from '../../lib/tool-share';

const firstGuide = '/blog/first-trip-to-korea-planning-guide';
test.skip(!release.published && process.env.KE_LOCALIZATION_PREVIEW !== '1', 'Requires a localized export');

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://127.0.0.1:3000' || url.pathname.startsWith('/api/')) return route.abort();
    return route.continue();
  });
});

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
    const { violations } = await new AxeBuilder({ page }).include('main').withRules(['color-contrast']).analyze();
    expect(violations).toEqual([]);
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

    const busan = destinationCopy.busan[locale].name;
    const seoul = destinationCopy.seoul[locale].name;
    const postcard = page.locator('#postcard');
    const pins = page.locator('main [aria-controls="postcard regional-guides"]');
    await expect(pins).toHaveCount(6);
    for (const link of await pins.all()) {
      const [width, height] = await link.evaluate((pin: HTMLElement) => [pin.offsetWidth, pin.offsetHeight]);
      expect(width).toBeGreaterThanOrEqual(44);
      expect(height).toBeGreaterThanOrEqual(44);
    }
    await expect(page.getByRole('button', { name: busan, pressed: true, exact: true })).toBeVisible();
    await expect(postcard.locator('a').last()).toHaveAttribute('href', `${prefix}/destinations/busan`);
    const fallback = page.locator(`#regional-guides a[href="/blog/dadaepo-beach-from-busan-metro?lang=${locale}"]`);
    await expect(fallback).toHaveAttribute('hreflang', 'en');
    await expect(fallback).toContainText(copy.english);
    await page.getByRole('button', { name: seoul, exact: true }).click();
    await expect(postcard.locator('a').last()).toHaveAttribute('href', `${prefix}/destinations/seoul`);
    await expect(page.locator('#regional-guides h2')).toContainText(seoul);
    await postcard.locator('a').last().click();
    const gallery = page.locator('[data-city-gallery="seoul"]');
    await expect(gallery.getByRole('heading', { level: 1 })).toHaveText(seoul);
    await expect(gallery.locator('button[aria-pressed]')).toHaveCount(3);
    await gallery.locator('button[aria-pressed]').last().click();
    const market = '/blog/gwangjang-market-complete-food-guide';
    await gallery.locator(`a[href="${prefix}${market}"]`).click();
    await expect(page.locator('html')).toHaveAttribute('lang', LANGUAGES[locale].tag);
    await expect(page.locator('#guide-planning-links')).toBeVisible();
    await page.goBack();
    await gallery.locator(`a[href="${prefix}#map-seoul"]`).click();
    await expect(page.getByRole('button', { name: seoul, pressed: true, exact: true })).toBeVisible();

    const search = page.getByRole('searchbox', { name: copy.searchLabel });
    const allGuides = page.locator('#guides details');
    await expect(allGuides).toHaveCount(1);
    const lastGuide = allGuides.locator('a').last();
    await expect(lastGuide).toBeHidden();
    await allGuides.locator('summary').click();
    await expect(lastGuide).toBeVisible();
    await expect(allGuides.locator('summary')).toHaveAccessibleName(copy.listFewer);
    await allGuides.locator('summary').click();
    await expect(lastGuide).toBeHidden();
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
    const stationPhoto = page.locator('.guide-photo img').first();
    await expect(stationPhoto).toHaveAccessibleName(/Exit 6 at Hongik University Station/);
    await expect(stationPhoto).toHaveAttribute('lang', 'en');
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
    const account = page.getByRole('link', { name: t('accountOpen'), exact: true });
    const path = '/community/account?lang=' + locale;
    await expect(account).toHaveAttribute('href', path);
    await expect(account).toHaveAttribute('hreflang', LANGUAGES[locale].tag);
    await page.route('**/api/plans', (route) => route.fulfill({ status: 401, json: {} }));
    await page.getByRole('button', { name: t('accountSave'), exact: true }).click();
    const signIn = page.getByRole('link', { name: t('accountSignIn'), exact: true });
    await expect(signIn).toHaveAttribute('href', path + '&returnTo=' + encodeURIComponent(prefix + '/tools/itinerary'));
    await expect(signIn).toHaveAttribute('hreflang', LANGUAGES[locale].tag);
    await expect(page.getByRole('heading', { name: stop, exact: true })).toBeVisible();
    const audit = await new AxeBuilder({ page }).include('.itinerary-list')
      .withRules(['label-content-name-mismatch']).analyze();
    expect(audit.violations).toEqual([]);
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
  const gallery = page.getByRole('region', { name: '부산 사진', exact: true });
  const sunset = gallery.locator('a[href="/blog/dadaepo-beach-from-busan-metro?lang=ko"]');
  await expect(sunset).toHaveAttribute('hreflang', 'en');
  await expect(sunset).toContainText('다대포해수욕장');
  await expect(gallery).toContainText('(영어)');
  await expect(gallery.getByRole('img')).toHaveAttribute('alt', /다대포/);
  await gallery.getByRole('button', { name: '다음 사진' }).click();
  await expect(gallery.locator('a[href="/ko/blog/osiria-to-haedong-yonggungsa-temple"]')).toContainText('해동용궁사');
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

test('a language switch keeps the last confirmed calculation and ignores private or unfinished input', async ({ page }) => {
  const shared = new URL(passShareUrl({ days: 3, journeys: 17, averageFare: 1550, needsCard: true, uncoveredCost: 0 }));
  const menu = page.getByRole('banner').locator('details').filter({ has: page.locator('summary').getByText('한국어', { exact: true }) });
  for (const link of [shared.pathname + shared.search + '&email=private', shared.pathname]) {
    await page.goto('/ko' + link);
    await page.locator('#journeys').fill('13');
    await page.getByRole('button', { name: '내 교통비 비교하기' }).click();
    await expect(page.locator('.tool-result')).toBeVisible();
    await page.locator('#journeys').fill('14');
    await menu.locator('summary').click();
    const japanese = menu.getByRole('link', { name: '日本語', exact: true });
    await expect(japanese).toHaveAttribute('href', /journeys=13&/);
    await japanese.click();
    await expect(page.locator('#journeys')).toHaveValue('13');
    expect(new URL(page.url()).searchParams.has('email')).toBe(false);
  }
});

test('an English checklist keeps its local progress across editions without leaking it into a link', async ({ page }) => {
  await page.goto('/tools/packing-checklist');
  await page.getByLabel('Visit month', { exact: true }).selectOption('7');
  await page.getByLabel('Dietary requirements').check();
  await page.getByLabel(/Check visa\/authorization/).check();
  const header = page.getByRole('banner');
  await header.locator('summary').filter({ hasText: 'English' }).click();
  const korean = header.getByRole('link', { name: '한국어', exact: true });
  await expect(korean).toHaveAttribute('href', '/ko/tools/packing-checklist');
  await korean.click();
  await expect(page.getByLabel('방문 월', { exact: true })).toHaveValue('7');
  await expect(page.getByLabel('식단·알레르기 고려')).toBeChecked();
  await expect(page.getByLabel(/여권과 방문일/)).toBeChecked();
  expect(new URL(page.url()).search).toBe('');
});

test('the English original link and save action are separate touch targets on a translated guide', async ({ page }) => {
  for (const locale of TRANSLATED_LOCALES) {
    await page.goto('/' + locale + '/blog/a-guide-to-korean-regional-flavors-jeolla-do-vs-gyeongsang-do-2026');
    const original = page.locator('article .article-byline a[hreflang="en"]');
    const save = page.locator('article .save-action button');
    await expect(original).toBeVisible();
    await expect(save).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const a = await original.boundingBox();
    const b = await save.boundingBox();
    expect(a!.height).toBeGreaterThanOrEqual(44);
    expect(b!.y - (a!.y + a!.height)).toBeGreaterThanOrEqual(8);
    const audit = await new AxeBuilder({page}).include('.article-header').withRules(['target-size']).analyze();
    expect(audit.violations).toEqual([]);
  }
});
