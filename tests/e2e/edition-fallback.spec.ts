import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { LANGUAGES, TRANSLATED_LOCALES } from '../../lib/i18n';
import { getAllPosts } from '../../lib/posts';
import { navCopy } from '../../data/localization/navigation';
import { savedCopy } from '../../data/localization/saved';

const story = '/blog/dadaepo-beach-from-busan-metro';
const older =
  '/blog/' +
  getAllPosts().find((post) => !post.reviewed && post.categoryId === 'food-dining')!.slug;

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://127.0.0.1:3000' || url.pathname.startsWith('/api/'))
      return route.abort();
    return route.continue();
  });
});

test('each English-only guide keeps the English source and local controls for onward navigation', async ({
  page,
}) => {
  await page.goto(story);
  const title = await page.locator('h1').innerText();
  const body = await page.locator('.article-body').innerText();
  for (const locale of TRANSLATED_LOCALES) {
    const nav = navCopy(locale);
    const tag = LANGUAGES[locale].tag;
    await page.goto(story + '?lang=' + locale);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toHaveText(title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://koreaexperience.com' + story,
    );
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
    await expect(page.getByRole('banner')).toHaveAttribute('lang', tag);
    const main = page.getByRole('main');
    await expect(main.locator('[data-reading-language]')).toContainText(nav('english'), {
      ignoreCase: true,
    });
    const crumbs = main.locator('.breadcrumbs');
    await expect(crumbs.getByRole('link', { name: nav('home'), exact: true })).toHaveAttribute(
      'href',
      '/' + locale,
    );
    await expect(crumbs.getByRole('link', { name: nav('guides'), exact: true })).toHaveAttribute(
      'href',
      '/' + locale + '/blog',
    );
    await expect(main.locator('.article-body')).toHaveText(body, { useInnerText: true });
    await expect(main.locator('.save-action button')).toHaveText(savedCopy(locale)('save'));
    await expect(main.locator('.article-actions a[href="#places-and-map"]').first()).not.toHaveText(
      'Places & map',
    );
    await expect(
      main.locator('#guide-planning-links a[href="/' + locale + '/destinations"]'),
    ).toBeVisible();
    await expect(main.locator('#share-guide .share-box')).toHaveAttribute('lang', tag);
    await expect(main.locator('#places-and-map button').first()).not.toHaveText(
      'Load interactive map',
    );
    await expect(main.locator('.correction-callout a')).toHaveAttribute(
      'href',
      '/contact?lang=' + locale,
    );
    await expect(main.locator('a[href^="/community"], #discussion')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
    const targets = await main
      .locator('.next-steps a[href*="/blog/"]')
      .evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(targets.length).toBeGreaterThan(0);
    expect(
      targets.every(
        (href) => href?.startsWith('/' + locale + '/') || href?.includes('?lang=' + locale),
      ),
    ).toBe(true);
  }
});

test('an archive page and an English-only destination retain their language and safe URLs', async ({
  page,
}) => {
  await page.goto(older + '?lang=ko');
  await expect(page.locator('.archive-notice').first()).toContainText('검토');
  await expect(page.getByRole('link', { name: '가이드 공유', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('banner')).toHaveAttribute('lang', 'ko');
  const picker = page.getByRole('banner').locator('summary').filter({ hasText: '한국어' });
  await picker.click();
  await page.getByRole('link', { name: '日本語', exact: true }).click();
  await expect(page).toHaveURL(older + '?lang=ja');
  await expect(page.getByRole('banner')).toHaveAttribute('lang', 'ja');
  await page.goBack();
  await expect(page.getByRole('banner')).toHaveAttribute('lang', 'ko');
  await page.goto('/destinations/gangneung?lang=ko');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Gangneung');
  await expect(main.locator('[data-city-gallery] a[href="/ko/destinations"]')).toContainText(
    '여행지',
  );
  await expect(main.locator('.breadcrumbs a')).toHaveAttribute('href', '/ko/destinations');
  await expect(main.locator('.guide-card').first()).toHaveAttribute(
    'href',
    /^(?:\/ko\/blog\/|\/blog\/[^?]+\?lang=ko)/,
  );
  await main.locator('.guide-card').first().click();
  await expect(page.getByRole('banner')).toHaveAttribute('lang', 'ko');
});

test('language selection keeps the English page number and opens available category translations', async ({
  page,
}) => {
  await page.goto('/blog/page/2?lang=ko');
  await expect(page.locator('main h1')).toHaveText('한국 여행 가이드');
  const main = page.getByRole('main');
  await expect(main.locator('.filter-links a').first()).toHaveAttribute('href', '/ko/blog');
  await expect(main.locator('.pagination a').last()).toHaveAttribute(
    'href',
    '/blog/page/3?lang=ko',
  );
  await expect(main.locator('.pagination')).toContainText('다음');
  await main.locator('.pagination a').last().click();
  await expect(page).toHaveURL('/blog/page/3?lang=ko');
  await expect(page.getByRole('banner')).toHaveAttribute('lang', 'ko');
  await main.locator('.filter-links a[href="/ko/blog/category/plan-your-trip"]').click();
  await expect(page).toHaveURL('/ko/blog/category/plan-your-trip');
  await expect(page.locator('[data-reading-language]')).toHaveCount(0);
});

test('a map link announces the same service name readers see, followed by the place', async ({
  page,
}) => {
  await page.goto('/ko/tools/rainy-day');
  const actions = page.locator('.place-actions');
  for (const label of ['네이버 지도', '카카오맵', 'Google 지도']) {
    const link = actions.locator('a').filter({ hasText: label });
    await expect(link).toBeVisible();
    expect(await link.getAttribute('aria-label')).toMatch(
      new RegExp('^' + label + ' · 서울공예박물관$'),
    );
  }
  const audit = await new AxeBuilder({ page })
    .include('.place-actions')
    .withRules(['label-content-name-mismatch'])
    .analyze();
  expect(audit.violations).toEqual([]);
});

test('Korean guide sharing uses its article summary, keeps the local link and drops other inputs', async ({
  page,
  context,
}) => {
  test.skip(process.env.KE_LOCALIZATION_PREVIEW === '1', 'Preview articles are never distributed');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const path = '/ko/blog/gwangjang-market-complete-food-guide';
  await page.goto(path + '?token=PRIVATE');
  await page.locator('.article-actions a[href="#share-guide"]').click();
  const share = page.locator('#share-guide');
  await expect(share).toBeInViewport();
  await expect(share).not.toContainText('계산');
  await expect(share.locator('.share-source-url')).toHaveAttribute(
    'href',
    'https://koreaexperience.com' + path,
  );
  await share.getByRole('button', { name: '요약 복사' }).click();
  await expect(share.getByRole('status')).toContainText('복사했습니다');
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('광장시장');
  const condition = await page.locator('.answer-conditions li').first().textContent();
  expect(condition).toBeTruthy();
  expect(text).toContain(condition);
  expect(text).toContain('https://koreaexperience.com' + path);
  expect(text).not.toContain('PRIVATE');
});

test('archived activities and editorial pages hand back to the chosen edition', async ({
  page,
}) => {
  for (const slug of ['korean-name', 'kpop-stage-name', 'medical-cost-estimator']) {
    await page.goto('/tools/' + slug + '?lang=ko&email=PRIVATE');
    const main = page.getByRole('main');
    await expect(page.getByRole('banner')).toHaveAttribute('lang', 'ko');
    await expect(main.locator('a[href="/ko/tools"]').first()).toContainText('여행 도구');
    await expect(main.locator('a[href="/tools"]')).toHaveCount(0);
    await main.locator('a[href="/ko/tools"]').first().click();
    await expect(page).toHaveURL('/ko/tools');
  }
  await page.goto('/editorial-policy?lang=ja&note=PRIVATE');
  await page.locator('main a[href="/contact?lang=ja"]').first().click();
  await expect(page).toHaveURL('/contact?lang=ja');
  await expect(page.getByRole('banner')).toHaveAttribute('lang', 'ja');
});

test('older FAQ contact and inline article links retain the edition', async ({ page }) => {
  await page.goto('/blog/korean-dessert-trends-2026?lang=ko');
  const article = page.locator('article.article-body');
  await expect(article.locator('a[href="/contact"]')).toHaveCount(0);
  const contact = article.locator('a[href="/contact?lang=ko"]');
  await expect(contact).toContainText('문의하기');
  await contact.click();
  await expect(page).toHaveURL('/contact?lang=ko');
  await page.goto('/blog/seouls-hidden-lp-bars-2026?lang=ko');
  await expect(
    article
      .locator('a.inline-content-link')
      .filter({ hasText: /Lovely Runner/ })
      .first(),
  ).toHaveAttribute('href', '/ko/blog/lovely-runner-filming-locations-2026');
});

test('a discussion login keeps the account edition and only the public article anchor', async ({ page }) => {
  await page.route('**/api/**', (route) =>
    route.fulfill({
      status: route.request().url().endsWith('/api/me') ? 401 : 200,
      json: { items: [], count: 0, mine: false },
    }),
  );
  await page.goto(story + '?lang=ko&other=PRIVATE#discussion');
  const draft = page.locator('#guide-comment');
  await draft.fill('PRIVATE fixture question about the station.');
  const login = page.locator('#discussion a[href^="/community/account"]');
  await expect(login).toHaveAttribute('hreflang', 'ko');
  await expect(login).toHaveAttribute(
    'href',
    '/community/account?lang=ko&returnTo=' + encodeURIComponent(story + '#discussion'),
  );
});
