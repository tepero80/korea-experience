import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { SAVED_KEY, type SavedGuide } from '../../lib/saved';
import { savedCopy } from '../../data/localization/saved';

const trip = {
  id: 'plan-first-trip',
  slug: 'first-trip-to-korea-planning-guide',
  title: 'Browser copy',
  category: 'Plan Your Trip',
  savedAt: '2026-01-01',
};
const article = '/blog/' + trip.slug;
const busan = 'dadaepo-beach-from-busan-metro';
const first = 'a'.repeat(64),
  second = 'b'.repeat(64);
const writesPath = '/api/saved/';

async function account(context: BrowserContext, ids: string[] = []) {
  const state = {
    current: first as string | null,
    rows: new Map([
      [first, new Set(ids)],
      [second, new Set<string>()],
    ]),
    writes: [] as string[],
    reads: 0,
    fail: false,
    onRead: async () => {},
    onWrite: async () => {},
  };
  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== 'http://127.0.0.1:3000') return route.abort();
    if (!url.pathname.startsWith('/api/')) return route.continue();
    if (url.pathname !== '/api/saved' && !url.pathname.startsWith(writesPath)) return route.abort();
    const session = state.current;
    if (!session) return route.fulfill({ status: 401, json: {} });
    const rows = state.rows.get(session)!;
    const headers = { 'X-Saved-Session': session };
    if (request.method() === 'GET') {
      const items = Array.from(rows, (guide_id) => ({ guide_id }));
      state.reads++;
      await state.onRead();
      return route.fulfill({ headers, status: state.fail ? 503 : 200, json: { items } });
    }
    const expected = request.headers()['x-saved-session'];
    if (expected !== undefined && expected !== session)
      return route.fulfill({ status: 409, json: {} });
    const id = decodeURIComponent(url.pathname.slice(writesPath.length));
    state.writes.push((session === first ? 'first ' : 'second ') + request.method());
    await state.onWrite();
    if (request.method() === 'PUT') {
      rows.add(id);
      return route.fulfill({ headers, json: { ok: true } });
    }
    return route.fulfill({ headers, json: { ok: true, removed: rows.delete(id) } });
  });
  return state;
}

function stored(page: Page): Promise<SavedGuide[]> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '[]'), SAVED_KEY);
}
function browserTrip(page: Page) {
  return page.addInitScript(({ key, item }) => localStorage.setItem(key, JSON.stringify([item])), {
    key: SAVED_KEY,
    item: trip,
  });
}

for (const fault of ['late', 'failed']) {
  test(
    'Undo does not copy a past guest save into a member list when the lookup is ' + fault,
    async ({ page, context }) => {
      const api = await account(context);
      const hold = Promise.withResolvers<void>();
      if (fault === 'late') api.onRead = () => hold.promise;
      else api.fail = true;
      await browserTrip(page);
      await page.goto('/saved');
      await expect.poll(() => api.reads).toBeGreaterThan(0);
      if (api.fail)
        await expect(page.locator('#account [role=status]')).toHaveText(
          savedCopy('en')('unavailable'),
        );
      await page.getByRole('button', { name: 'Remove', exact: true }).click();
      await page.getByRole('button', { name: 'Undo' }).click();
      await expect(page.locator('.saved-list li')).toHaveCount(1);
      hold.resolve();
      if (!api.fail) await expect(page.locator('#account [role=status]')).toHaveText('Signed in.');
      await expect(page.getByText('Restored on this browser.', { exact: false })).toBeVisible();
      expect(await stored(page)).toEqual([trip]);
      expect(api.writes).not.toContain('first PUT');
      expect([...api.rows.get(first)!]).toEqual([]);
    },
  );
}

test('the original list drops a former account and Undo even in another open window', async ({
  page,
  context,
}) => {
  const api = await account(context, [trip.id, busan]);
  await page.goto('/saved');
  await expect(page.locator('.saved-list li')).toHaveCount(2);
  await page.locator('.saved-list li').first().getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Removed from your account.', { exact: false })).toBeVisible();
  const other = await context.newPage();
  await other.goto(article);
  api.current = null;
  await other.evaluate(() => localStorage.setItem('ke-account-change', 'logout'));
  await expect(page.locator('.saved-list li')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0);
  api.current = second;
  api.rows.get(second)!.add(trip.id);
  await page.bringToFront();
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.locator('.saved-list a')).toHaveAttribute('href', article);
  expect(await stored(page)).toEqual([]);
  expect(api.writes).toEqual(['first DELETE']);
});

test('sign-out cancels a late member response without reloading the saved list', async ({
  page,
  context,
}) => {
  const api = await account(context, [trip.id]);
  const delayed = Promise.withResolvers<void>();
  api.onRead = () => delayed.promise;
  await page.goto('/saved');
  await expect.poll(() => api.reads).toBeGreaterThan(0);
  api.current = null;
  await page.evaluate(() =>
    window.dispatchEvent(new StorageEvent('storage', { key: 'ke-account-change' })),
  );
  delayed.resolve();
  await expect(page.locator('#account [role=status]')).toHaveText(savedCopy('en')('guest'));
  await expect(page.locator('.saved-list li')).toHaveCount(0);
});

test('a queued unsave uses the first session even when cookies change before the reply', async ({
  page,
  context,
}) => {
  const api = await account(context);
  const delayed = Promise.withResolvers<void>();
  api.onWrite = () => delayed.promise;
  await page.goto(article);
  const button = page.locator('.save-action button');
  await button.click();
  await expect.poll(() => api.writes).toEqual(['first PUT']);
  await button.click();
  api.current = second;
  api.rows.get(second)!.add(trip.id);
  const done = page.waitForResponse((res) => res.request().method() === 'DELETE');
  delayed.resolve();
  expect((await done).status()).toBe(409);
  expect(api.writes).toEqual(['first PUT']);
  expect([...api.rows.get(second)!]).toEqual([trip.id]);
  expect(await stored(page)).toEqual([]);
});

test('a stale open member view cannot remove a guide belonging to the next session', async ({
  page,
  context,
}) => {
  const api = await account(context, [trip.id]);
  await page.goto('/saved');
  await expect(page.locator('.saved-list li')).toHaveCount(1);
  api.current = second;
  api.rows.get(second)!.add(trip.id);
  const done = page.waitForResponse((res) => res.request().method() === 'DELETE');
  await page.getByRole('button', { name: 'Remove' }).click();
  expect((await done).status()).toBe(409);
  expect(api.writes).toEqual([]);
  await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0);
  await expect.poll(() => api.reads).toBeGreaterThan(1);
  expect([...api.rows.get(second)!]).toEqual([trip.id]);
});

test('a confirmed save in another tab can be removed from the original open list', async ({
  page,
  context,
}) => {
  const api = await account(context);
  await page.goto('/saved');
  await expect(page.locator('#account [role=status]')).toHaveText('Signed in.');
  const other = await context.newPage();
  await other.goto(article);
  await other.locator('.save-action button').click();
  await expect(other.locator('.save-action [role=status]')).toHaveText(
    'Saved here and in your account.',
  );
  await expect(page.locator('.saved-list li')).toContainText('My account');
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect.poll(() => api.writes).toEqual(['first PUT', 'first DELETE']);
  await page.reload();
  await expect(page.locator('#account [role=status]')).toHaveText('Signed in.');
  await expect(page.locator('.saved-list li')).toHaveCount(0);
  expect(await stored(page)).toEqual([]);
});

test('opening Saved during an article PUT and removing immediately survives reload', async ({
  page,
  context,
}) => {
  const api = await account(context);
  const hold = Promise.withResolvers<void>();
  api.onWrite = () => hold.promise;
  await page.goto(article);
  await page.locator('.save-action button').click();
  await expect.poll(() => api.writes).toEqual(['first PUT']);
  const menu = page.locator('header details.mobile-menu-button summary');
  if (await menu.isVisible()) await menu.click();
  await page.locator('header a[href="/saved"]:visible').first().click();
  // Private pages open in a fresh document only after the old one drains its writes.
  expect(new URL(page.url()).pathname).toBe(article);
  expect(api.reads).toBe(0);
  hold.resolve();
  await expect(page).toHaveURL('/saved');
  await expect(page.locator('.saved-list li')).toHaveCount(1);
  await page.getByRole('button', { name: 'Remove' }).click();
  expect(await stored(page)).toEqual([]);
  await expect.poll(() => api.writes).toEqual(['first PUT', 'first DELETE']);
  await expect(
    page.getByText('Removed from this browser and your account.', { exact: false }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator('#account [role=status]')).toHaveText('Signed in.');
  await expect(page.locator('.saved-list li')).toHaveCount(0);
});

test('a language switch preserves the latest queued edit', async ({ page, context }) => {
  const api = await account(context);
  const hold = Promise.withResolvers<void>();
  api.onWrite = () => hold.promise;
  await page.goto(article);
  const button = page.locator('.save-action button');
  await button.click();
  await expect.poll(() => api.writes).toEqual(['first PUT']);
  await button.click();
  const languages = page.getByRole('banner').locator('details:has(ul)').first();
  await languages.locator('summary').click();
  await languages.locator('a[lang=ko]').click({ noWaitAfter: true });
  hold.resolve();
  await expect(page).toHaveURL('/ko' + article);
  await expect(page.locator('.save-action button')).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => api.writes).toEqual(['first PUT', 'first DELETE']);
  expect([...api.rows.get(first)!]).toEqual([]);
});

test('catalog outage keeps the known browser guide and protects unnamed account entries until retry', async ({
  page,
  context,
}) => {
  await account(context, [busan, 'another-unavailable-id']);
  await browserTrip(page);
  let offline = true;
  await page.route('**/content-catalog.json', (route) =>
    offline ? route.abort() : route.continue(),
  );
  await page.goto('/saved');
  await expect(page.getByText(savedCopy('en')('catalogError'))).toBeVisible();
  await expect(page.locator('#account [role=status]')).toHaveText('Signed in.');
  await expect(page.locator('.saved-list button')).toHaveCount(1);
  await expect(page.locator('.saved-list a')).toHaveAttribute('href', article);
  offline = false;
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.locator('.saved-list li')).toHaveCount(3);
  await expect(page.locator('.saved-list a[href="/blog/' + busan + '"]')).toBeVisible();
});

for (const raw of ['broken', '{}', 'denied']) {
  test(
    'unreadable browser history stays untouched on an attempted save: ' + raw,
    async ({ page, context }) => {
      const api = await account(context);
      await page.addInitScript(
        ({ key, raw }) => {
          localStorage.setItem(key, raw);
          if (raw === 'denied') {
            const get = Storage.prototype.getItem;
            Storage.prototype.getItem = function (k) {
              if (k === key) throw new DOMException('denied');
              return get.call(this, k);
            };
          }
        },
        { key: SAVED_KEY, raw },
      );
      await page.goto(article);
      await page.locator('.save-action button').click();
      await expect(page.locator('.save-action [role=status]')).toHaveText(
        savedCopy('en')('storageError'),
      );
      expect(await page.evaluate((key) => localStorage[key], SAVED_KEY)).toBe(raw);
      await page.goto('/saved');
      await expect(page.getByText(savedCopy('en')('storageError'))).toBeVisible();
      await expect(page.locator('#account [role=status]')).toHaveText('Signed in.');
      await expect(page.getByText(savedCopy('en')('empty'))).toHaveCount(0);
      expect(api.writes).toEqual([]);
    },
  );
}

test('a second removal while Undo is queued wins on the server and after reload', async ({
  page,
  context,
}) => {
  const api = await account(context, [trip.id]);
  const hold = Promise.withResolvers<void>();
  api.onWrite = () => hold.promise;
  await browserTrip(page);
  await page.goto('/saved');
  await expect(page.locator('.saved-list li')).toContainText('My account');
  const remove = page.getByRole('button', { name: 'Remove', exact: true });
  await remove.click();
  await expect.poll(() => api.writes).toEqual(['first DELETE']);
  await page.getByRole('button', { name: 'Undo' }).click();
  await remove.click();
  expect(await stored(page)).toEqual([]);
  hold.resolve();
  await expect.poll(() => api.writes).toEqual(['first DELETE', 'first PUT', 'first DELETE']);
  await expect(
    page.getByText('Removed from this browser and your account.', { exact: false }),
  ).toBeVisible();
  expect([...api.rows.get(first)!]).toEqual([]);
  // Open another page, without the initial browser seed.
  const fresh = await context.newPage();
  await fresh.goto('/saved');
  await expect(fresh.locator('#account [role=status]')).toHaveText('Signed in.');
  await expect(fresh.locator('.saved-list li')).toHaveCount(0);
});

test('a slow article deletion finishes before taking an account snapshot on navigation', async ({
  page,
  context,
}) => {
  const api = await account(context, [trip.id]);
  const hold = Promise.withResolvers<void>();
  api.onWrite = () => hold.promise;
  const seed = await browserTrip(page);
  await page.goto(article);
  await seed.dispose();
  const button = page.locator('.save-action button');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await button.click();
  await expect.poll(() => api.writes).toEqual(['first DELETE']);
  expect(await stored(page)).toEqual([]);
  const menu = page.locator('header details.mobile-menu-button summary');
  if (await menu.isVisible()) await menu.click();
  await page.locator('header a[href="/saved"]:visible').first().click();
  // Private pages open in a fresh document only after the old one drains its writes.
  expect(new URL(page.url()).pathname).toBe(article);
  expect(api.reads).toBe(0);
  hold.resolve();
  await expect(page).toHaveURL('/saved');
  await expect(page.locator('#account')).toBeVisible();
  await expect(page.locator('#account [role=status]')).toHaveText('Signed in.');
  await expect(page.locator('.saved-list li')).toHaveCount(0);
});

test('the session change signal cancels follow-ups before they reach a second account', async ({
  page,
  context,
}) => {
  const api = await account(context);
  const hold = Promise.withResolvers<void>();
  api.onWrite = () => hold.promise;
  const attempted: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes(writesPath)) attempted.push(r.method());
  });
  await page.goto(article);
  const save = page.locator('.save-action button');
  await save.click();
  await expect.poll(() => api.writes).toEqual(['first PUT']);
  await save.click();
  api.current = second;
  api.rows.get(second)!.add(trip.id);
  await page.evaluate(() =>
    window.dispatchEvent(new StorageEvent('storage', { key: 'ke-account-change' })),
  );
  const posted = page.waitForResponse((response) => response.request().method() === 'PUT');
  hold.resolve();
  await (await posted).finished();
  await expect(save).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(save).toHaveAttribute('aria-pressed', 'false');
  expect(attempted).toEqual(['PUT']);
  expect([...api.rows.get(second)!]).toEqual([trip.id]);
});
