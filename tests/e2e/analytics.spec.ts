import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs/promises';
import { existsSync, statSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { activeCampaigns, socialQueue } from '../../lib/social-queue';
import { getPostBySlug } from '../../lib/posts';
import { TRANSLATED_LOCALES } from '../../lib/i18n';
import { consentCopy } from '../../data/localization/consent';
import { debutLink, DEBUT_EVENTS, DEBUT_PATH } from '../../lib/debut-campaign';
import { leaveByLink } from '../../lib/leave-by-campaign';

const origin = 'https://koreaexperience.com';
test.afterEach(async ({ page }) => {
  // Next may still have static-route prefetches in flight after the assertion.
  // Finish handlers before Playwright disposes their API response context.
  await page.unrouteAll({ behavior: 'wait' });
});
async function isolatedProductionOrigin(
  page: Page,
  blockWrites = false,
  recordCalls = true,
  retainCallsPerTab = false,
) {
  // All apex requests are fulfilled by the local export. No real analytics,
  // advertising, authentication, mail or contribution request can leave this fixture.
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin && !url.pathname.startsWith('/api/')) {
      // Do not hold an intercepted request open across a second HTTP fetch:
      // Next can cancel a prefetch while that fetch is still in flight. Serve
      // the same export bytes directly, without an APIResponse lifecycle race.
      const root = path.resolve('out');
      const candidate = path.resolve(root, '.' + decodeURIComponent(url.pathname));
      if (candidate !== root && !candidate.startsWith(root + path.sep))
        return route.fulfill({ status: 403, body: '' });
      const file = [candidate, candidate + '.html', path.join(candidate, 'index.html')].find(
        (file) => existsSync(file) && statSync(file).isFile(),
      );
      const types: Record<string, string> = {
        '.html': 'text/html',
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.txt': 'text/plain',
        '.json': 'application/json',
        '.woff2': 'font/woff2',
        '.ttf': 'font/ttf',
        '.webp': 'image/webp',
        '.svg': 'image/svg+xml',
        '.ico': 'image/x-icon',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
      };
      return route.fulfill({
        status: file ? 200 : 404,
        contentType: types[path.extname(file || '')] || 'text/html',
        body: readFileSync(file || path.join(root, '404.html')),
      });
    }
    if (url.hostname === 'www.googletagmanager.com')
      return route.fulfill({
        contentType: 'application/javascript',
        body: '/* isolated no-network tag fixture */',
      });
    if (url.hostname === 'pagead2.googlesyndication.com')
      return route.fulfill({ contentType: 'application/javascript', body: '/* isolated ad fixture */' });
    if (url.origin === origin && url.pathname.startsWith('/api/'))
      return route.fulfill({ status: 401, contentType: 'application/json', body: '{}' });
    return route.abort();
  });
  await page.addInitScript(
    ({ blockWrites, recordCalls, retainCallsPerTab }) => {
      if (recordCalls) {
        const fixtureKey = 'ke-fixture-event-log';
        const calls: unknown[][] = retainCallsPerTab
          ? JSON.parse(sessionStorage.getItem(fixtureKey) ?? '[]')
          : [];
        Object.assign(window, {
          __keFixtureEvents: calls,
          gtag: (...args: unknown[]) => {
            calls.push(args);
            if (retainCallsPerTab) sessionStorage.setItem(fixtureKey, JSON.stringify(calls));
          },
        });
      }
      if (blockWrites)
        Storage.prototype.setItem = () => {
          throw new DOMException('Fixture blocked storage', 'SecurityError');
        };
    },
    { blockWrites, recordCalls, retainCallsPerTab },
  );
}
async function events(page: Page, name: string) {
  return page.evaluate(
    (event) =>
      (window as unknown as { __keFixtureEvents: unknown[][] }).__keFixtureEvents.filter(
        (call) => call[0] === 'event' && call[1] === event,
      ),
    name,
  );
}
const campaign = activeCampaigns(socialQueue).find((entry) => entry.approved && entry.rightsApproved);
test('the Instagram bio page opens the selected guide with its reviewed campaign code', async ({ page }) => {
  await isolatedProductionOrigin(page);
  if (campaign) await page.clock.install({ time: new Date(campaign.day + 'T19:59:30+09:00') });
  const response = await page.goto(origin + '/instagram');
  expect(response?.status()).toBe(200);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  if (!campaign) {
    await expect(page.locator('main a[href*="utm_campaign=ke90"]')).toHaveCount(0);
    await expect(page.locator('main a[href="/tools/trip-finder"]')).toBeVisible();
    return;
  }
  const link = page.getByRole('link', { name: campaign.title ?? getPostBySlug(campaign.slug)!.title, exact: true });
  await expect(link).toHaveCount(0);
  await page.clock.fastForward(65000);
  await expect(link).toBeVisible();
  if (campaign.tip) await expect(link).toContainText(campaign.tip);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await link.click();
  await expect(page).toHaveURL(new RegExp('/blog/' + campaign.slug + '\\?utm_source=instagram'));
  await expect.poll(async () => (await events(page, 'page_view')).length).toBe(1);
  expect((await events(page, 'page_view'))[0][2]).toMatchObject({
    campaign_source: 'instagram', campaign_content: campaign.contentId,
  });
});

test('social landing attributes only a verified campaign and keeps the page URL clean', async ({ page }) => {
  await isolatedProductionOrigin(page);
  const landing = origin + '/blog/' + (campaign?.slug ?? 'first-trip-to-korea-planning-guide');
  const query = '?utm_campaign=ke90&utm_medium=social&utm_source=pinterest&utm_content=' + (campaign?.contentId ?? 'unapproved');
  await page.goto(landing + query + '&email=PRIVATE#SECRET');
  await expect.poll(async () => (await events(page, 'page_view')).length).toBe(1);
  const [event] = await events(page, 'page_view');
  expect(event[2]).toMatchObject({page_location: landing});
  if (campaign) {
    expect(event[2]).toMatchObject({
      campaign_source: 'pinterest',
      campaign_medium: 'social',
      campaign_name: 'ke90',
      campaign_content: campaign.contentId,
    });
  } else expect(JSON.stringify(event)).not.toMatch(/campaign_/);
  expect(JSON.stringify(event)).not.toMatch(/PRIVATE|SECRET|utm_/);
  await page.goto(landing + query + '&utm_content=PRIVATE');
  await expect.poll(async () => (await events(page, 'page_view')).length).toBe(1);
  expect(JSON.stringify(await events(page, 'page_view'))).not.toMatch(/campaign_|PRIVATE/);
});

test('a public view queues with storage denied before a choice and is not repeated on opt-in', async ({
  page,
}) => {
  await isolatedProductionOrigin(page, false, false);
  await page.goto(origin);
  const consent = page.getByRole('button', { name: 'Allow analytics', exact: true });
  await expect(consent).toBeVisible();
  await expect(page.locator('#ke-ga')).toHaveCount(1);
  const initial = await page.evaluate(() =>
    (window.dataLayer ?? []).map((entry) => Array.from(entry as IArguments)),
  );
  expect(initial[0]).toEqual(['consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  }]);
  expect(JSON.stringify(initial)).not.toContain('granted');
  expect(initial.filter(([kind, name]) => kind === 'event' && name === 'page_view')).toHaveLength(1);
  await consent.click();
  await expect(page.locator('#ke-ga')).toHaveCount(1);
  const commands = await page.evaluate(() =>
    (window.dataLayer ?? []).map((entry) => ({
      type: Object.prototype.toString.call(entry),
      values: Array.from(entry as IArguments).slice(0, 2),
    })),
  );
  expect(commands).toContainEqual({ type: '[object Arguments]', values: ['event', 'page_view'] });
  expect(commands.filter((command) => command.values[0] === 'config')).toHaveLength(1);
  expect(commands.filter((command) => command.values[1] === 'page_view')).toHaveLength(1);
});

test('an essential-only choice stops the tag and prevents loading it on the next visit', async ({ page }) => {
  await isolatedProductionOrigin(page);
  await page.goto(origin);
  await page.getByRole('button', { name: 'Essential only', exact: true }).click();
  expect(await page.evaluate(() => Reflect.get(window, 'ga-disable-G-8D8HNVWDR9'))).toBe(true);
  await page.reload();
  await expect(page.locator('#ke-ga')).toHaveCount(0);
  await page.getByRole('button', { name: 'Cookie settings', exact: true }).click();
  await page.getByRole('button', { name: 'Allow analytics', exact: true }).click();
  await expect(page.locator('#ke-ga')).toHaveCount(1);
  expect(await page.evaluate(() => Reflect.get(window, 'ga-disable-G-8D8HNVWDR9'))).toBe(false);
  expect(await events(page, 'page_view')).toHaveLength(1);
});

test('changing the choice in another tab updates measurement without replaying views', async ({ page }) => {
  await isolatedProductionOrigin(page);
  await page.goto(origin);
  await page.getByRole('button', { name: 'Essential only', exact: true }).click();
  const other = await page.context().newPage();
  await isolatedProductionOrigin(other);
  await other.goto(origin);
  await other.getByRole('button', { name: 'Cookie settings', exact: true }).click();
  await other.getByRole('button', { name: 'Allow analytics', exact: true }).click();
  const disabled = () => page.evaluate(() => Reflect.get(window, 'ga-disable-G-8D8HNVWDR9'));
  await expect.poll(disabled).toBe(false);
  await other.getByRole('button', { name: 'Cookie settings', exact: true }).click();
  await other.getByRole('button', { name: 'Essential only', exact: true }).click();
  await expect.poll(disabled).toBe(true);
  expect(await events(page, 'page_view')).toHaveLength(1);
});

test('consent, SPA context and first-completion measurement preserve the traveler task', async ({
  page,
}) => {
  await isolatedProductionOrigin(page);
  await page.goto(origin + '/tools/trip-budget?email=PRIVATE@example.invalid#private-token');
  await page.getByRole('button', { name: 'Build my budget', exact: true }).click();
  expect(await events(page, 'tool_complete')).toHaveLength(0);
  await page.getByRole('button', { name: 'Allow analytics', exact: true }).click();
  await page.getByRole('button', { name: 'Build my budget', exact: true }).click();
  expect(await events(page, 'tool_start')).toHaveLength(1);
  expect(await events(page, 'tool_complete')).toHaveLength(1);
  await page.getByRole('button', { name: 'Build my budget', exact: true }).click();
  expect(await events(page, 'tool_complete')).toHaveLength(1);
  expect(await events(page, 'tool_recalculate')).toHaveLength(1);
  await page.getByRole('button', { name: 'Cookie settings', exact: true }).click();
  await page.getByRole('button', { name: 'Allow analytics', exact: true }).click();
  expect(await events(page, 'page_view')).toHaveLength(1);
  await page.getByRole('link', { name: 'Travel tools', exact: true }).first().click();
  await expect(page).toHaveURL(origin + '/tools');
  await expect.poll(async () => (await events(page, 'page_view')).length).toBe(2);
  const calls = await page.evaluate(
    () => (window as unknown as { __keFixtureEvents: unknown[][] }).__keFixtureEvents,
  );
  expect(JSON.stringify(calls)).not.toContain('PRIVATE');
  expect(JSON.stringify(calls)).not.toContain('private-token');
  const views = await events(page, 'page_view');
  expect(views.at(-1)?.[2]).toMatchObject({
    page_location: origin + '/tools',
    page_referrer: origin + '/tools/trip-budget',
  });
  await page.getByRole('button', { name: 'Cookie settings', exact: true }).click();
  await page.getByRole('button', { name: 'Essential only', exact: true }).click();
  await page.evaluate(() => {
    Storage.prototype.getItem = () => {
      throw new DOMException('Fixture blocked storage reads', 'SecurityError');
    };
  });
  await page
    .getByRole('navigation', { name: 'Resources', exact: true })
    .getByRole('link', { name: 'All guides', exact: true })
    .click();
  await expect(page).toHaveURL(origin + '/blog');
  expect(await events(page, 'page_view')).toHaveLength(2);
});

test('returning from an excluded SPA path records a public view without the private referrer', async ({
  page,
}) => {
  await isolatedProductionOrigin(page);
  const guide = '/blog/first-trip-to-korea-planning-guide';
  await page.goto(origin + guide, { referer: 'https://www.google.com/search?q=FIXTURE_PRIVATE' });
  await page.getByRole('button', { name: 'Allow analytics', exact: true }).click();
  await expect.poll(async () => (await events(page, 'page_view')).length).toBe(1);
  await page.evaluate(() => document.documentElement.setAttribute('data-spa-fixture', 'same'));
  // The real community link opens a Worker document. Exercise the Next history integration
  // here so this case still covers an excluded pathname inside the same document.
  await page.evaluate(() => window.history.pushState(null, '', '/community'));
  await expect(page).toHaveURL(origin + '/community');
  await expect(page.locator('html')).toHaveAttribute('data-spa-fixture', 'same');
  expect(await events(page, 'page_view')).toHaveLength(1);
  await page.goBack();
  await expect(page).toHaveURL(origin + guide);
  await expect(page.locator('html')).toHaveAttribute('data-spa-fixture', 'same');
  await expect.poll(async () => (await events(page, 'page_view')).length).toBe(2);
  const views = await events(page, 'page_view');
  expect(views[0]?.[2]).toMatchObject({
    page_location: origin + guide,
    page_referrer: 'https://www.google.com',
  });
  expect(views[1]?.[2]).toMatchObject({ page_location: origin + guide, page_referrer: '' });
  expect(JSON.stringify(views)).not.toMatch(/FIXTURE_PRIVATE|\/community/);
});

test('failed consent writes keep cookies and calculator tracking off after the initial view', async ({
  page,
}, info) => {
  await isolatedProductionOrigin(page, true);
  await page.goto(origin + '/tools/trip-budget');
  await page.getByRole('button', { name: 'Allow analytics', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Your browser could not save this choice' }),
  ).toBeVisible();
  await page.screenshot({
    path: info.outputPath('consent-storage-error.jpg'),
    fullPage: true,
    type: 'jpeg',
    quality: 85,
  });
  await fs.writeFile(
    info.outputPath('consent-error-info.json'),
    JSON.stringify({
      path: '/tools/trip-budget',
      width: page.viewportSize()?.width,
      imageFile: 'consent-storage-error.jpg',
      test: info.title,
    }),
  );
  expect(await events(page, 'page_view')).toHaveLength(1);
  expect(await page.evaluate(() => Reflect.get(window, 'ga-disable-G-8D8HNVWDR9'))).toBe(true);
  await page.getByRole('button', { name: 'Essential only', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'may resume' })).toBeVisible();
  await page.getByRole('button', { name: 'Dismiss', exact: true }).click();
  await page.getByRole('button', { name: 'Build my budget', exact: true }).click();
  await expect(page.locator('.tool-result')).toBeVisible();
  expect(await events(page, 'tool_complete')).toHaveLength(0);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Essential only', exact: true })).toBeVisible();
});

test('engaged reading qualifies only after consent and is counted once', async ({ page }) => {
  await isolatedProductionOrigin(page);
  await page.clock.install();
  await page.goto(origin + '/blog/first-trip-to-korea-planning-guide?token=PRIVATE#draft');
  await page
    .locator('.article-body')
    .evaluate((element) => element.scrollIntoView({ block: 'end', behavior: 'instant' }));
  await expect
    .poll(() =>
      page.locator('.article-body').evaluate((element) => {
        const box = element.getBoundingClientRect();
        return box.top + box.height / 2 < innerHeight;
      }),
    )
    .toBe(true);
  await page.clock.runFor(46000);
  expect(await events(page, 'guide_engaged')).toHaveLength(0);
  // Exclude real browser scheduling time from the measured 45 seconds after consent.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 5000));
  await page.getByRole('button', { name: 'Allow analytics', exact: true }).click();
  await page
    .locator('.article-body')
    .evaluate((element) => element.scrollIntoView({ block: 'end', behavior: 'instant' }));
  await expect
    .poll(() =>
      page.locator('.article-body').evaluate((element) => {
        const box = element.getBoundingClientRect();
        return box.top + box.height / 2 < innerHeight;
      }),
    )
    .toBe(true);
  await page.clock.runFor(44000);
  expect(await events(page, 'guide_engaged')).toHaveLength(0);
  await page.clock.runFor(2000);
  expect(await events(page, 'guide_engaged')).toHaveLength(1);
  await page.clock.runFor(46000);
  expect(await events(page, 'guide_engaged')).toHaveLength(1);
});

test('discovery records the chosen path after consent and keeps the ad below the guide links', async ({
  page,
}) => {
  // Links load a new document. Keep the fixture-only queue through that navigation.
  await isolatedProductionOrigin(page, false, true, true);
  await page.goto(origin);
  const home = page.getByRole('navigation', { name: 'Start exploring Korea', exact: true });
  const destinations = home.getByRole('link', { name: 'Explore destinations', exact: true });
  await page.getByRole('button', { name: 'Essential only', exact: true }).click();
  await destinations.press('Enter');
  await expect(page).toHaveURL(origin + '/#explore-destinations');
  expect(await events(page, 'home_destinations')).toHaveLength(0);

  await page.getByRole('button', { name: 'Cookie settings', exact: true }).click();
  await page.getByRole('button', { name: 'Allow analytics', exact: true }).click();
  await destinations.press('Enter');
  expect(await events(page, 'home_destinations')).toEqual([
    ['event', 'home_destinations', { page_path: '/', page_location: origin + '/', page_referrer: '' }],
  ]);

  const regional = '/blog/gwangju-u-square-bus-terminal-to-asia-culture-center';
  await page.goto(origin + regional, { referer: 'https://www.google.com/search?q=PRIVATE_FIXTURE' });
  const next = page.getByRole('navigation', { name: 'Destination guides', exact: true });
  await expect(page.locator('.ad-slot')).toHaveCount(1);
  expect(
    await next.evaluate((nav) => {
      const article = document.querySelector('.article-body');
      const ad = document.querySelector('.ad-slot');
      return (
        article && ad &&
        Boolean(article.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING) &&
        Boolean(nav.compareDocumentPosition(ad) & Node.DOCUMENT_POSITION_FOLLOWING)
      );
    }),
  ).toBe(true);

  await next.getByRole('link', { name: /^Plan your first trip/ }).click();
  await expect(page).toHaveURL(origin + '/blog/first-trip-to-korea-planning-guide');
  expect(await events(page, 'guide_first_trip')).toEqual([
    ['event', 'guide_first_trip', {
      page_path: regional,
      page_location: origin + regional,
      page_referrer: 'https://www.google.com',
    }],
  ]);
});

test('an English article in a Korean interface offers the same analytics choice without sending the query', async ({ page }) => {
  await isolatedProductionOrigin(page);
  await page.goto(origin + '/blog/dadaepo-beach-from-busan-metro?lang=ko&email=PRIVATE');
  const banner = page.locator('.consent-banner');
  await expect(banner).toHaveAttribute('lang', 'ko');
  await expect(banner.getByRole('link')).toHaveAttribute('href', '/privacy?lang=ko');
  await banner.getByRole('button', { name: '필수 항목만', exact: true }).click();
  await expect(banner).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('ke-consent-v1'))).toBe('essential');
  const views = await events(page, 'page_view');
  expect(JSON.stringify(views)).not.toMatch(/PRIVATE|lang=ko/);
});

test('a save uses the public topic ID only after opt-in and never includes the guide title or query', async ({ page }) => {
  await isolatedProductionOrigin(page);
  const story = getPostBySlug('dadaepo-beach-from-busan-metro')!;
  await page.goto(origin + '/blog/' + story.slug + '?lang=ko&note=PRIVATE');
  const save = page.locator('.save-action button');
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  expect(await events(page, 'guide_save')).toHaveLength(0);
  await page.getByRole('button', { name: '분석 허용', exact: true }).click();
  for (const name of ['guide_unsave', 'guide_save']) {
    await save.click();
    const calls = await events(page, name);
    expect(calls).toHaveLength(1);
    expect(calls[0][2]).toMatchObject({ content_id: story.id, category: story.categoryId });
    expect(JSON.stringify(calls)).not.toContain(story.title);
    expect(JSON.stringify(calls)).not.toMatch(/PRIVATE|lang=ko/);
  }
  await page.getByRole('button', { name: '쿠키 설정' }).click();
  await page.getByRole('button', { name: '필수 항목만' }).click();
  await save.click();
  expect(await events(page, 'guide_unsave')).toHaveLength(1);
});

for (const locale of TRANSLATED_LOCALES) {
  test('edition measurement and one approved ad · ' + locale, async ({ page }) => {
    await isolatedProductionOrigin(page);
    const copy = consentCopy(locale);
    const article = '/' + locale + '/blog/first-trip-to-korea-planning-guide';
    await page.goto(origin + article);
    await expect(page.locator('.consent-banner')).toBeVisible();
    await expect.poll(async () => (await events(page, 'page_view')).length).toBe(1);
    expect((await events(page, 'page_view'))[0][2]).toMatchObject({ page_path: article });
    await expect(page.locator('#ke-adsense')).toHaveCount(1);
    await expect(page.locator('.ad-slot')).toHaveCount(1);
    await expect(page.locator('#guide-planning-links + .ad-slot > span')).toHaveText(copy('advertisement'));
    await page.getByRole('button', { name: copy('allow'), exact: true }).click();
    await expect(page.locator('.consent-banner')).toHaveCount(0);
    expect(await events(page, 'page_view')).toHaveLength(1);
    expect(await page.evaluate(() => window.adsbygoogle?.length ?? 0)).toBe(0);
    await page.locator('.ad-slot').scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() => window.adsbygoogle?.length)).toBe(1);
    await page.locator('.cookie-settings').click();
    await page.getByRole('button', { name: copy('essential'), exact: true }).click();
    await page.goto(origin + '/' + locale);
    await expect(page.locator('.ad-slot')).toHaveCount(1);
    await expect(page.locator('#ke-ga')).toHaveCount(0);
    expect(await events(page, 'page_view')).toHaveLength(0);
  });
}

test('public content has one placement and private or navigation surfaces have none', async ({ page }) => {
  await isolatedProductionOrigin(page);
  for (const route of ['/', '/destinations', '/ko/destinations/seoul', '/blog/category/food-dining', '/ja/blog', '/tools', '/tools/trip-budget', '/ko/tools/trip-budget']) {
    await page.goto(origin + route);
    await expect(page.locator('.ad-slot:visible'), route).toHaveCount(1);
    await expect(page.locator('#ke-adsense')).toHaveCount(1);
    await expect(page.locator('button .ad-slot, form .ad-slot, nav .ad-slot, a .ad-slot')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  for (const route of ['/saved', '/ko/saved', '/instagram', '/contact', '/ko/tools/trip-budget?email=PRIVATE#token', '/tools/itinerary#account-plan=PRIVATE', '/ko/tools/itinerary#account-plan=PRIVATE12345', '/tools/itinerary']) {
    await page.goto(origin + route);
    await expect(page.locator('.consent-banner')).toBeVisible();
    await expect(page.locator('.ad-slot, #ke-adsense'), route).toHaveCount(0);
    expect(await page.evaluate(() => window.adsbygoogle?.length ?? 0)).toBe(0);
    expect(JSON.stringify(await events(page, 'page_view'))).not.toContain('PRIVATE');
  }
});

test('unfilled and blocked ads leave translated reading and privacy controls usable', async ({ page }) => {
  await isolatedProductionOrigin(page);
  const article = origin + '/ko/blog/first-trip-to-korea-planning-guide';
  await page.goto(article);
  await expect(page.locator('.ad-slot')).toBeVisible();
  await page.locator('.adsbygoogle').evaluate((ad) => ad.setAttribute('data-ad-status', 'unfilled'));
  await expect(page.locator('.ad-slot')).toBeHidden();
  await page.route('https://pagead2.googlesyndication.com/**', (route) => route.abort());
  await page.reload();
  await expect(page.locator('#ke-adsense')).toHaveCount(1);
  await expect(page.locator('.ad-slot')).toBeHidden();
  await expect(page.locator('#share-guide')).toBeVisible();
  await page.goto(origin + '/privacy?lang=ko#advertising-choices');
  const button = page.getByRole('button', {name: consentCopy('ko')('manageAdPrivacy')});
  await expect(button).toBeDisabled();
  await expect(page.locator('#advertising-choices')).toHaveAttribute('lang', 'ko');
  await expect(page.locator('.ad-slot')).toHaveCount(0);
});

test('translated reading and discovery only count after acceptance on the actual body', async ({page}) => {
  await isolatedProductionOrigin(page, false, true, true);
  await page.clock.install();
  const path = '/ko/blog/first-trip-to-korea-planning-guide';
  await page.goto(origin + path);
  const copy = consentCopy('ko');
  await expect(page.locator('.consent-banner')).toBeVisible();
  await page.clock.runFor(46000);
  expect(await events(page, 'guide_engaged')).toHaveLength(0);
  await page.getByRole('button', {name: copy('allow'),exact:true}).click();
  const beforeBody = await page.locator('[data-guide-body]').evaluate(el => {
    el.scrollIntoView({block:'start', behavior:'instant'});
    window.dispatchEvent(new Event('scroll'));
    const bounds = el.getBoundingClientRect();
    return bounds.top + bounds.height/2 > innerHeight;
  });
  expect(beforeBody).toBe(true);
  await page.clock.runFor(46000);
  expect(await events(page, 'guide_engaged')).toHaveLength(0);
  await page.locator('[data-guide-body]').evaluate(el => {
    el.scrollIntoView({block:'end', behavior:'instant'});
    window.dispatchEvent(new Event('scroll'));
  });
  await page.clock.runFor(47000);
  const read = await events(page, 'guide_engaged');
  expect(read).toHaveLength(1);
  expect(read[0][2]).toMatchObject({content_id:'plan-first-trip',page_path:path});
  await page.locator('#guide-planning-links a[href="/ko/blog/category/plan-your-trip"]').click();
  await expect(page).toHaveURL(origin + '/ko/blog/category/plan-your-trip');
  await expect.poll(async () => (await events(page, 'guide_more_planning')).length).toBe(1);
});

test('a shared calculator excludes ads and keeps its inputs out of analytics', async ({page}) => {
  await isolatedProductionOrigin(page);
  await page.goto(origin + '/ko/tools/trip-budget?note=PRIVATE#account-plan=SECRET');
  await expect(page.locator('.consent-banner')).toBeVisible();
  await expect(page.locator('#ke-adsense, .ad-slot')).toHaveCount(0);
  await expect.poll(async () => (await events(page,'page_view')).length).toBe(1);
  expect(JSON.stringify(await events(page,'page_view'))).not.toMatch(/PRIVATE|SECRET/);
});

test('missing content never starts measurement or an ad, including apparent destination URLs', async ({ page }) => {
  await isolatedProductionOrigin(page);
  for (const route of ['/destinations/missing-city', '/ko/destinations/missing-city', '/ko/about']) {
    const res = await page.goto(origin + route);
    expect(res?.status()).toBe(404);
    await expect(page.locator('main h1')).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(await events(page, 'page_view')).toHaveLength(0);
    await expect(page.locator('#ke-ga, #ke-adsense, .ad-slot')).toHaveCount(0);
  }
});

test('translated headings retain a single ad and request through hash jumps', async ({page}) => {
  await isolatedProductionOrigin(page);
  const url = origin + '/ko/blog/first-trip-to-korea-planning-guide';
  await page.goto(url);
  const heading = page.locator('[data-guide-body] h2[id]').first();
  const anchor = await heading.getAttribute('id');
  expect(anchor).toBeTruthy();
  await page.goto(url + '#' + encodeURIComponent(anchor!));
  await page.reload();
  await expect(page.locator('.ad-slot')).toBeVisible();
  await page.locator('.ad-slot').scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => window.adsbygoogle?.length)).toBe(1);
  await page.evaluate(() => { location.hash = 'share-guide'; });
  await expect.poll(() => page.evaluate(() => window.adsbygoogle?.length)).toBe(1);
  await expect(page.locator('.ad-slot')).toHaveCount(1);
});

test('localized no-result searches record only coarse consented signals', async ({page}) => {
  await isolatedProductionOrigin(page);
  await page.clock.install();
  await page.goto(origin + '/ko');
  const input = page.locator('main input[type=search]').first();
  await expect(page.locator('.consent-banner')).toBeVisible();
  await input.fill('NONEXISTENTPRIVATE');
  await page.clock.runFor(400);
  expect(await events(page,'search_no_results')).toHaveLength(0);
  await page.getByRole('button',{name:consentCopy('ko')('allow')}).click();
  await input.fill('NONEXISTENTPRIVATE2');
  await page.clock.runFor(400);
  await input.fill('NONEXISTENTPRIVATE3');
  await page.clock.runFor(400);
  const rows=await events(page,'search_no_results');
  expect(rows).toHaveLength(1);
  expect(rows[0][2]).toMatchObject({term_count:1,intent:'unclassified'});
  expect(JSON.stringify(rows)).not.toContain('PRIVATE');
});

test('privacy choices can recover from an unsafe URL without serving an ad', async ({page}) => {
  await isolatedProductionOrigin(page);
  await page.route('https://pagead2.googlesyndication.com/**', route => route.fulfill({
    contentType: 'application/javascript',
    body: `const pending = window.googlefc?.callbackQueue ?? [];
      const notify = task => typeof task === 'function' ? task() : task.CONSENT_API_READY();
      window.googlefc = {callbackQueue:{push:notify}, showRevocationMessage:()=>{
        document.body.dataset.revoked='yes';
      }};
      pending.forEach(notify);`,
  }));
  await page.goto(origin + '/privacy?lang=ko&secret=PRIVATE');
  await expect(page.locator('.consent-banner')).toBeVisible();
  await expect(page.locator('#ke-adsense')).toHaveCount(0);
  await page.getByRole('button',{name:consentCopy('ko')('essential')}).click();
  await page.locator('footer a[href*="advertising-choices"]').click();
  await expect(page.locator('#ke-adsense')).toHaveCount(1);
  await page.getByRole('button', {name:consentCopy('ko')('manageAdPrivacy')}).click();
  await expect(page.locator('body')).toHaveAttribute('data-revoked','yes');
  await expect(page.locator('.ad-slot')).toHaveCount(0);
  await page.goto(origin + '/privacy?fc=alwaysshow&fctype=gdpr');
  await expect(page.locator('#ke-adsense')).toHaveCount(1);
  await expect(page.getByRole('button',{name:consentCopy('en')('manageAdPrivacy')})).toBeEnabled();
  await expect(page.locator('.ad-slot')).toHaveCount(0);
});

test('a live calculator switches to private inputs without new ad requests', async ({ page }) => {
  await isolatedProductionOrigin(page);
  await page.goto(origin + '/ko/tools/trip-budget');
  await expect(page.locator('.ad-slot')).toBeVisible();
  await page.locator('.ad-slot').scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => window.adsbygoogle?.length)).toBe(1);
  await page.evaluate(() => history.pushState(null,'','?share=PRIVATE'));
  await expect(page.locator('.ad-slot')).toHaveCount(0);
  expect(await page.evaluate(() => window.adsbygoogle?.length)).toBe(1);
  await page.evaluate(() => history.pushState(null,'',location.pathname));
  await expect(page.locator('.ad-slot')).toBeVisible();
  // A public slot can queue between Playwright calls. Sample at the hash change.
  const count = await page.evaluate(() => {
    const before = window.adsbygoogle?.length;
    location.hash = 'account-plan=PRIVATE12345';
    return before;
  });
  await expect(page.locator('.ad-slot')).toHaveCount(0);
  expect(await page.evaluate(() => window.adsbygoogle?.length)).toBe(count);
  await expect(page.locator('#ke-adsense')).toHaveCount(1);
});

test('opening saved guides or the itinerary leaves the advertising document', async ({page}) => {
  await isolatedProductionOrigin(page);
  for (const [from, to] of [['/ko','/ko/saved'],['/ja/tools','/ja/tools/itinerary'],['/','/tools/itinerary']]) {
    await page.goto(origin + from);
    await expect(page.locator('#ke-adsense')).toHaveCount(1);
    const choice = page.locator('.consent-banner button').first();
    if (await choice.isVisible()) await choice.click();
    await page.evaluate(() => { document.documentElement.dataset.adDocument='active'; });
    const target = page.locator('a[href="'+to+'"]:visible').first();
    if (to.endsWith('/saved') && !(await target.isVisible())) {
      await page.locator('.mobile-menu-button summary').click();
    }
    await target.click();
    await expect(page).toHaveURL(origin + to);
    await expect(page.locator('html[data-ad-document], #ke-adsense, .ad-slot')).toHaveCount(0);
  }
});

test('offscreen ad keeps the CMP available but queues only once near the reader', async ({ page }) => {
  await isolatedProductionOrigin(page);
  await page.goto(origin + '/blog/first-trip-to-korea-planning-guide');
  const slot = page.locator('.ad-slot');
  await expect(page.locator('#ke-adsense')).toHaveCount(1);
  await expect(slot).not.toBeInViewport({ ratio: 0.01 });
  const calls = () => page.evaluate(() => window.adsbygoogle?.length ?? 0);
  expect(await calls()).toBe(0);
  await slot.scrollIntoViewIfNeeded();
  await expect.poll(calls).toBe(1);
  await page.locator('main h1').first().scrollIntoViewIfNeeded();
  await slot.scrollIntoViewIfNeeded();
  expect(await calls()).toBe(1);
});

test('a hidden tab waits for visibility, including without IntersectionObserver', async ({page}) => {
  await isolatedProductionOrigin(page);
  await page.addInitScript(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    Object.defineProperty(window, 'IntersectionObserver', { configurable: true, value: undefined });
  });
  await page.goto(origin + '/ko/blog/first-trip-to-korea-planning-guide');
  await expect(page.locator('#ke-adsense')).toHaveCount(1);
  await page.locator('.ad-slot').scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => window.adsbygoogle?.length ?? 0)).toBe(0);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(() => page.evaluate(() => window.adsbygoogle?.length)).toBe(1);
});

test('calculator attribution and interactions exclude private values and respect refusal', async ({ page }) => {
  await isolatedProductionOrigin(page);
  await page.goto(leaveByLink('threads') + '&note=PRIVATE#last-ride');
  await expect(page.getByRole('radio', { name: 'Last ride' })).toBeChecked();
  await expect.poll(async () => (await events(page, 'page_view')).length).toBe(1);
  expect((await events(page, 'page_view'))[0][2]).toMatchObject({
    campaign_source: 'threads', campaign_name: 'leave_by', campaign_content: 'flight_math',
    page_location: origin + '/tools/leave-by',
  });
  await page.getByRole('button', { name: 'Try last ride example' }).click();
  await expect(page.locator('#leave-answer')).toHaveText('00:15');
  expect(await events(page, 'tool_complete')).toHaveLength(0);
  await page.getByRole('button', { name: 'Allow analytics', exact: true }).click();
  await page.locator('#leave-date').fill('2031-02-03');
  await page.locator('#leave-time').fill('00:09');
  await page.getByRole('button', { name: 'Calculate leave time' }).click();
  await expect(page.locator('#leave-answer')).toHaveText('23:34');
  await expect.poll(async () => (await events(page, 'tool_complete')).length).toBe(1);
  expect((await events(page, 'tool_complete'))[0][2]).toMatchObject({tool: 'leave-by'});
  expect(await events(page, 'tool_start')).toHaveLength(1);
  await page.getByRole('button', { name: 'Try flight example' }).click();
  await expect.poll(async () => (await events(page, 'leave_by_example')).length).toBe(1);
  expect(await events(page, 'tool_recalculate')).toHaveLength(0);
  expect(await events(page, 'page_view')).toHaveLength(1);
  expect(await page.evaluate(() => JSON.stringify((window as unknown as { __keFixtureEvents: unknown[] }).__keFixtureEvents)))
    .not.toMatch(/PRIVATE|2031-02|00:09|23:34/);
  await expect(page.locator('#ke-adsense, .ad-slot')).toHaveCount(0);
  await page.locator('.cookie-settings').click();
  await page.getByRole('button', { name: 'Essential only', exact: true }).click();
  await page.goto(leaveByLink('shared'));
  await page.getByRole('button', { name: 'Try flight example' }).click();
  await expect(page.locator('#leave-answer')).toHaveText('16:20');
  expect(await events(page, 'page_view')).toHaveLength(0);
  expect(await events(page, 'tool_complete')).toHaveLength(0);
});

test('a refused visitor can still use and share the empty calculator without analytics', async ({ page }) => {
  await isolatedProductionOrigin(page);
  await page.addInitScript(() => {
    localStorage.setItem('ke-consent-v1', 'essential');
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw Error('blocked'); } } });
  });
  await page.goto(leaveByLink('shared'));
  await expect(page.locator('#leave-time')).toHaveValue('');
  await expect(page.locator('#leave-result')).toHaveCount(0);
  await page.getByRole('button', { name: 'Try flight example' }).click();
  await page.locator('#leave-journey').fill('90');
  await page.getByRole('button', {name:'Calculate leave time'}).click();
  await expect(page.locator('#leave-answer')).toHaveText('16:10');
  await page.locator('#leave-spare').fill('30');
  await page.getByRole('button', {name:'Calculate leave time'}).click();
  await expect(page.locator('#leave-answer')).toHaveText('16:00');
  await page.getByRole('button', {name:'Copy group text'}).click();
  await expect(page.locator('#leave-result details')).toHaveAttribute('open','');
  await expect(page.locator('#leave-result details p')).toContainText('16:00 KST');
  const png=page.waitForEvent('download');
  await page.getByRole('button', {name:'Download PNG'}).click();
  await png;
  for (const event of ['page_view','tool_start','tool_complete','tool_recalculate','leave_by_example','share_copy','share_card_download'])
    expect(await events(page,event)).toHaveLength(0);
});

test('a delayed copy never credits a new page, and an image failure leaves a retry', async ({ page }) => {
  await isolatedProductionOrigin(page);
  await page.addInitScript(() => {
    localStorage.setItem('ke-consent-v1', 'accepted');
    Object.defineProperty(navigator, 'clipboard', {value: {
      writeText: () => new Promise<void>(resolve => { Object.assign(window, { finishCopy: resolve }); }),
    }});
    HTMLCanvasElement.prototype.toBlob = function (callback) { callback(null); };
  });
  await page.goto(leaveByLink('pinterest'));
  await page.getByRole('button', {name:'Try flight example'}).click();
  const save = page.getByRole('button', {name:'Download PNG'});
  await save.click();
  await expect(page.getByText(/make the image/)).toBeVisible();
  await expect(save).toBeEnabled();
  expect(await events(page, 'share_card_download')).toHaveLength(0);
  await page.getByRole('button', {name:'Copy group text'}).click();
  await page.evaluate(async () => {
    history.pushState(null, '', '/tools');
    (window as unknown as {finishCopy:()=>void}).finishCopy();
    await Promise.resolve();
  });
  expect(await events(page, 'share_copy')).toHaveLength(0);
});

for (const consent of ['essential','accepted']) {
  test('a group invitation respects ' + consent + ' and keeps its roster local', async ({page})=>{
    await isolatedProductionOrigin(page);
    await page.addInitScript(choice => localStorage.setItem('ke-consent-v1',choice),consent);
    await page.goto(debutLink('friend')+'&note=PRIVATE#crew=a');
    await expect(page.getByText(/invited you to join LUNALOOP/)).toBeVisible();
    if (consent==='accepted') {
      await expect.poll(async()=> (await events(page,'debut_invite_open')).length).toBe(1);
      expect((await events(page,'page_view'))[0][2]).toMatchObject({
        campaign_source:'friend',campaign_name:'k_debut',page_location:origin+DEBUT_PATH,
      });
    }
    for(let i=1;i<=5;i++) {
      await page.getByRole('group',{name:'Question '+i+' of 5'}).getByRole('button').first().click();
    }
    await expect(page.getByText('2 of 4 spots filled')).toBeVisible();
    const measured = ['debut_invite_open','debut_start','debut_complete','debut_join'];
    for(const key of DEBUT_EVENTS) {
      expect(await events(page,key)).toHaveLength(consent==='accepted' && measured.includes(key) ? 1 : 0);
    }
    const recorded = await page.evaluate(()=>JSON.stringify((window as unknown as {__keFixtureEvents: unknown[]}).__keFixtureEvents));
    expect(recorded).not.toMatch(/PRIVATE|crew=|LUNALOOP|NUVAE|a single high note/i);
  });
}

test('a culture card copy completed on a different page is not attributed there', async ({ page }) => {
  await isolatedProductionOrigin(page);
  await page.addInitScript(() => {
    localStorage.setItem('ke-consent-v1', 'accepted');
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: () => new Promise<void>(resolve => { Object.assign(window, { finishCopy: resolve }); }),
    } });
  });
  await page.goto(origin + '/tools/korean-name');
  await page.getByRole('button', { name: 'Generate Korean names' }).click();
  await page.getByRole('button', { name: 'Copy invite link' }).click();
  await page.evaluate(async () => {
    history.pushState(null, '', '/tools');
    (window as unknown as { finishCopy: () => void }).finishCopy();
    await Promise.resolve();
  });
  expect(await events(page, 'share_copy')).toHaveLength(0);
});

test('a native handoff records only a completed share on the original page', async ({ page }) => {
  await isolatedProductionOrigin(page);
  await page.addInitScript(() => {
    localStorage.setItem('ke-consent-v1', 'accepted');
    let call = 0;
    Object.defineProperty(navigator, 'share', { value: async () => {
      call++;
      if (call === 1) throw new DOMException('Cancelled', 'AbortError');
      if (call === 3) return new Promise<void>(resolve => Object.assign(window, { finishShare: resolve }));
    } });
  });
  await page.goto(debutLink('friend')+'#crew=abcd');
  const button = page.getByRole('main').getByRole('button', {name:'Share', exact:true});
  await button.click();
  expect(await events(page,'debut_native')).toHaveLength(0);
  await button.click();
  await expect.poll(async () => (await events(page,'debut_native')).length).toBe(1);
  await button.click();
  await page.evaluate(async () => {
    history.pushState(null, '', '/tools');
    (window as unknown as { finishShare: () => void }).finishShare();
    await Promise.resolve();
  });
  const calls = await events(page, 'debut_native');
  expect(calls).toHaveLength(1);
  expect(JSON.stringify(calls)).not.toMatch(/crew=|NUVAE|LUNALOOP|abcd/i);
});

for (const consent of ['essential', 'accepted']) {
  test('culture share handoff respects ' + consent + ' and cancellation', async ({ page }) => {
    await isolatedProductionOrigin(page);
    await page.addInitScript(choice => {
      localStorage.setItem('ke-consent-v1', choice);
      let cancelled = true;
      Object.defineProperty(navigator, 'share', { value: async () => {
        if (cancelled) {
          cancelled = false;
          throw new DOMException('Cancelled', 'AbortError');
        }
      } });
    }, consent);
    await page.goto(origin + '/tools/korean-name');
    await page.getByRole('button', {name: 'Generate Korean names'}).click();
    const share = page.getByRole('button', {name:'Share result', exact:true});
    await share.click();
    expect(await events(page, 'share_handoff')).toHaveLength(0);
    await share.click();
    await expect(page.getByText('Opened your device’s share menu.')).toBeVisible();
    const sent = await events(page, 'share_handoff');
    expect(sent).toHaveLength(consent === 'accepted' ? 1 : 0);
    if (sent.length) expect(sent[0][2]).toMatchObject({content_id: 'korean-name'});
  });
}

for (const choice of ['accepted','essential']) {
 test('Play Korea counts only approved actions under '+choice,async ({page})=>{
  await isolatedProductionOrigin(page);
  await page.addInitScript(pref=>{localStorage.setItem('ke-consent-v1',pref);Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{}}});},choice);
  const url=origin+'/play?id=stage-01&utm_source=friend&utm_medium=referral&utm_campaign=ke31&utm_content=stage-01--link&note=PRIVATE#match=stage-01.1';
  await page.goto(url);
  await expect(page.getByText(/A friend invited you/)).toBeVisible();
  if(choice==='accepted'){
    await expect.poll(async()=> (await events(page,'play_invite_open')).length).toBe(1);
    expect((await events(page,'page_view'))[0][2]).toMatchObject({page_location:origin+'/play',campaign_source:'friend',campaign_name:'ke31',campaign_content:'stage-01--link'});
  }
  for(let i=1;i<=3;i++)await page.getByRole('group',{name:'Round '+i}).getByRole('button').first().click();
  await page.getByRole('button',{name:'Copy invite'}).click();
  await expect(page.getByText('Invite link copied.')).toBeVisible();
  for(const key of ['play_start','play_complete','play_join','play_copy','play_invite_open']){
    const calls=await events(page,key);
    expect(calls).toHaveLength(choice==='accepted'?1:0);
    if(calls.length)expect(calls[0][2]).toMatchObject({content_id:'stage-01',page_location:origin+'/play'});
  }
  const log=await page.evaluate(()=>JSON.stringify((window as unknown as {__keFixtureEvents:unknown[][]}).__keFixtureEvents));
  expect(log).not.toMatch(/match=|PRIVATE|Still-frame|Moonbeam|Freeze, then blink/);
 });
}

test('a new play visit stays generic until the user opts in', async ({page})=>{
  await isolatedProductionOrigin(page);
  await page.goto(origin+'/play?id=stage-01&utm_source=friend&utm_medium=referral&utm_campaign=ke31&utm_content=stage-01--link#match=stage-01.3');
  await expect.poll(async()=>(await events(page,'page_view')).length).toBe(1);
  expect(JSON.stringify(await events(page,'page_view'))).not.toMatch(/stage-01|ke31|match=/);
  await expect(page.getByText(/A friend invited you/)).toBeVisible();
  expect(await events(page,'play_invite_open')).toHaveLength(0);
  await page.getByRole('button',{name:'Allow analytics',exact:true}).click();
  await expect.poll(async()=>(await events(page,'play_invite_open')).length).toBe(1);
  expect(await events(page,'page_view')).toHaveLength(1);
});
