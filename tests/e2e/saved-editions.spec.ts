import { expect, test, type Page } from '@playwright/test';
import { navCopy } from '../../data/localization/navigation';
import { savedCopy } from '../../data/localization/saved';
import { LANGUAGES, TRANSLATED_LOCALES } from '../../lib/i18n';
import { SAVED_KEY, type SavedGuide } from '../../lib/saved';

const firstTrip = {
  id: 'plan-first-trip',
  slug: 'first-trip-to-korea-planning-guide',
  category: 'Plan Your Trip',
  title: 'Outdated browser title',
  savedAt: '2026-01-01',
};
const guide = '/blog/' + firstTrip.slug;
const busan = 'dadaepo-beach-from-busan-metro';

function browserSaves(page: Page): Promise<SavedGuide[]> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '[]'), SAVED_KEY);
}

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://127.0.0.1:3000' || url.pathname.startsWith('/api/'))
      return route.abort();
    return route.continue();
  });
});

for (const locale of TRANSLATED_LOCALES) {
  test(`${locale} saves one stable guide, switches to English and removes it as a guest`, async ({
    page,
  }) => {
    const t = savedCopy(locale);
    const requests: string[] = [];
    await page.route(
      (url) => url.pathname.startsWith('/api/saved'),
      (route) => {
        const request = route.request();
        requests.push(`${request.method()} ${new URL(request.url()).pathname}`);
        return route.fulfill({ status: 401, json: {} });
      },
    );
    await page.goto(`/${locale}${guide}`);
    const title = await page.getByRole('heading', { level: 1 }).innerText();
    const action = page.locator('main .save-action');
    await expect(action.getByRole('button', { name: t('save'), exact: true })).toBeVisible();
    expect(requests).toEqual([]);
    await action.getByRole('button').click();
    await expect(action.getByRole('status')).toHaveText(t('savedHere'));
    await expect(action.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => requests).toEqual(['PUT /api/saved/plan-first-trip']);
    const [stored] = await browserSaves(page);
    expect(stored).toMatchObject({ id: firstTrip.id, slug: firstTrip.slug });
    expect(stored.title).not.toBe(title);
    await page.locator(`main a[href="/${locale}/saved"]`).click();
    const account = page.locator('#account');
    await expect(account.getByRole('status')).toHaveText(t('guest'));
    await expect(account).toContainText(t('history'));
    const handoff = account.locator('a[href^="/community/account"]');
    await expect(handoff).toHaveAttribute('href', '/community/account?lang=' + locale);
    await expect(handoff).toHaveAttribute('hreflang', 'en');
    await expect(handoff).toContainText(navCopy(locale)('english'));
    await expect(page.locator(`.saved-list a[href="/${locale}${guide}"]`)).toContainText(title);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    const menu = page
      .getByRole('banner')
      .locator('details')
      .filter({
        has: page.locator('summary').getByText(LANGUAGES[locale].label, { exact: true }),
      });
    await menu.locator('summary').click();
    await menu.getByRole('link', { name: 'English', exact: true }).click();
    await expect(page).toHaveURL(/\/saved$/);
    const english = page.locator(`.saved-list a[href="${guide}"]`);
    await expect(english).toContainText(stored.title);
    await english.click();
    await expect(action.getByRole('button', { name: 'Saved', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const response = page.waitForResponse((result) => result.request().method() === 'DELETE');
    await action.getByRole('button').click();
    expect((await response).status()).toBe(401);
    await expect(action.getByRole('status')).toHaveText('Removed from this browser.');
    expect(await browserSaves(page)).toEqual([]);
    expect(requests.filter((url) => !url.startsWith('GET '))).toEqual([
      'PUT /api/saved/plan-first-trip',
      'DELETE /api/saved/plan-first-trip',
    ]);
  });
}

test('a visitor can reopen the list signed out or under a different account', async ({ page }) => {
  let id: string | null = firstTrip.id;
  const writes: string[] = [];
  await page.route('**/api/saved', (route) =>
    id
      ? route.fulfill({ json: { items: [{ guide_id: id }] } })
      : route.fulfill({ status: 401, json: {} }),
  );
  await page.route('**/api/saved/**', (route) => {
    writes.push(route.request().method());
    return route.fulfill({ json: {} });
  });
  await page.goto('/ko/saved#account');
  const account = page.locator('#account');
  await expect(account).toHaveAttribute('tabindex', '-1');
  await expect(account).toBeInViewport();
  await expect
    .poll(() =>
      account.evaluate(
        (element) =>
          element.getBoundingClientRect().top >=
          (document.querySelector('header')?.getBoundingClientRect().bottom ?? 0) - 1,
      ),
    )
    .toBe(true);
  await expect(page.locator(`.saved-list a[href="/ko${guide}"]`)).toBeVisible();
  await expect(page.getByRole('banner').locator('a[lang="en"]')).toHaveAttribute(
    'href',
    '/saved#account',
  );
  expect(await browserSaves(page)).toEqual([]);
  id = null;
  await page.reload();
  await expect(account.getByRole('status')).toHaveText(savedCopy('ko')('guest'));
  await expect(page.locator('.saved-list li')).toHaveCount(0);
  id = busan;
  await page.reload();
  const fallback = page.locator(`.saved-list a[href="/blog/${busan}?lang=ko"]`);
  await expect(fallback).toHaveAttribute('hreflang', 'en');
  await expect(fallback).toContainText('영어');
  await expect(page.locator('.saved-list li')).toHaveCount(1);
  expect(await browserSaves(page)).toEqual([]);
  await fallback.click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('.save-action button')).toHaveText('가이드 저장');
  expect(writes).toEqual([]);
});

test('a late login snapshot cannot undo a browser removal or hide another member save', async ({
  page,
}) => {
  await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify([seed])), {
    key: SAVED_KEY,
    seed: firstTrip,
  });
  const delayed = Promise.withResolvers<void>();
  await page.route('**/api/saved', async (route) => {
    await delayed.promise;
    await route.fulfill({ json: { items: [{ guide_id: firstTrip.id }, { guide_id: busan }] } });
  });
  const methods: string[] = [];
  await page.route('**/api/saved/**', (route) => {
    methods.push(route.request().method());
    return route.fulfill({
      headers: { 'X-Saved-Session': 'test-session' },
      json: { ok: true, removed: true },
    });
  });
  await page.goto('/saved');
  const first = page.locator(`.saved-list a[href="${guide}"]`);
  await expect(first).toContainText('Your First Korea Trip');
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Removed from this browser and your account.')).toBeVisible();
  delayed.resolve();
  await expect(page.locator(`.saved-list a[href="/blog/${busan}"]`)).toBeVisible();
  await expect(first).toHaveCount(0);
  expect(await browserSaves(page)).toEqual([]);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(first).toBeVisible();
  await expect.poll(() => methods).toEqual(['DELETE', 'PUT']);
  expect((await browserSaves(page)).map(({ id }) => id)).toEqual([firstTrip.id]);
});

test('a quick second press removes the guide even if the account save returns late', async ({
  page,
}) => {
  const delayed = Promise.withResolvers<void>();
  const methods: string[] = [];
  await page.route('**/api/saved/**', async (route) => {
    const method = route.request().method();
    methods.push(method);
    if (method === 'PUT') await delayed.promise;
    await route.fulfill({
      status: method === 'PUT' ? 200 : 401,
      headers: { 'X-Saved-Session': 'test-session' },
      json: {},
    });
  });
  await page.goto(guide);
  const button = page.locator('.save-action button');
  await button.click();
  await expect.poll(() => methods).toEqual(['PUT']);
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  expect(await browserSaves(page)).toEqual([]);
  const response = page.waitForResponse((result) => result.request().method() === 'DELETE');
  delayed.resolve();
  expect((await response).status()).toBe(401);
  await expect(page.locator('.save-action [role="status"]')).toHaveText(
    'Removed from this browser.',
  );
  expect(methods).toEqual(['PUT', 'DELETE']);
});

test('a member can undo a browser-only removal without uploading earlier guest history', async ({
  page,
}) => {
  await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify([seed])), {
    key: SAVED_KEY,
    seed: firstTrip,
  });
  const methods: string[] = [];
  await page.route('**/api/saved', (route) => route.fulfill({ json: { items: [] } }));
  await page.route('**/api/saved/**', (route) => {
    methods.push(route.request().method());
    return route.fulfill({
      headers: { 'X-Saved-Session': 'test-session' },
      json: { ok: true, removed: true },
    });
  });
  await page.goto('/saved');
  await expect(page.locator('#account [role="status"]')).toHaveText('Signed in.');
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Removed from this browser.')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('Restored on this browser.')).toBeVisible();
  expect(await browserSaves(page)).toEqual([firstTrip]);
  expect(methods).toEqual([]);
});

test('an unreachable account and catalog leave browser saves readable with visible warnings', async ({
  page,
}) => {
  await page.route('**/api/saved/**', (route) => route.abort());
  await page.route('**/api/saved', (route) => route.fulfill({ status: 503, json: {} }));
  await page.route('**/content-catalog.json', (route) => route.abort());
  await page.goto(guide);
  await page.locator('.save-action button').click();
  const status = page.locator('.save-action [role="status"]');
  await expect(status).toContainText('Saved in this browser.');
  await expect(status).toContainText(savedCopy('en')('syncFailed'));
  await page.goto('/saved');
  await expect(page.locator('#account [role="status"]')).toHaveText(savedCopy('en')('unavailable'));
  await expect(page.getByText(savedCopy('en')('catalogError'))).toBeVisible();
  await expect(page.locator(`.saved-list a[href="${guide}"]`)).toBeVisible();
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText(savedCopy('en')('syncFailed'), { exact: false })).toBeVisible();
  expect(await browserSaves(page)).toEqual([]);
});

test('a blocked browser write is announced and does not change the account', async ({ page }) => {
  await page.addInitScript((key) => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException('Storage is blocked');
      write.call(this, name, value);
    };
  }, SAVED_KEY);
  const writes: string[] = [];
  await page.route('**/api/saved/**', (route) => {
    writes.push(route.request().method());
    return route.fulfill({ json: {} });
  });
  await page.goto('/ko' + guide);
  const button = page.locator('.save-action button');
  await button.click();
  await expect(page.locator('.save-action [role="status"]')).toHaveText(
    savedCopy('ko')('storageError'),
  );
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  expect(await browserSaves(page)).toEqual([]);
  expect(writes).toEqual([]);
});

test('a guide toggle after 301 valid saves retains the last guide and supports another edit', async ({
  page,
}) => {
  const seed = [
    firstTrip,
    ...Array.from({ length: 300 }, (_, i) => ({
      ...firstTrip,
      id: `guide:earlier-${i}`,
      slug: `earlier-${i}`,
      title: `Earlier guide ${i}`,
    })),
  ];
  await page.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
    key: SAVED_KEY,
    seed,
  });
  await page.route('**/api/saved/**', (route) => route.fulfill({ status: 401, json: {} }));
  await page.goto(guide);
  const action = page.locator('.save-action');
  await action.getByRole('button', { name: 'Saved', exact: true }).click();
  await expect(action.getByRole('status')).toHaveText('Removed from this browser.');
  expect(await browserSaves(page)).toEqual(seed.slice(1));
  await action.getByRole('button', { name: 'Save guide', exact: true }).click();
  const updated = await browserSaves(page);
  expect(updated).toHaveLength(301);
  expect(updated[299]).toEqual(seed[300]);
  expect(updated[300].id).toBe(firstTrip.id);
});
