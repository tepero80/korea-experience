import { expect, test } from '@playwright/test';

test('a late comment receipt never clears a newer question when the discussion is reopened', async ({
  page,
}) => {
  // Only the isolated local export receives these requests. All account and provider calls are fixtures.
  const posted = Promise.withResolvers<void>();
  const finish = Promise.withResolvers<void>();
  const reaction = Promise.withResolvers<void>();
  let votes = 0;
  await page.route('**/*', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== 'http://127.0.0.1:3000') return route.abort();
    const path = url.pathname;
    if (!path.startsWith('/api/')) return route.continue();
    if (path === '/api/contributions') {
      posted.resolve();
      await finish.promise;
      return route.fulfill({ status: 201, json: { ok: true } });
    }
    if (path.startsWith('/api/reactions') && req.method() !== 'GET') {
      votes++;
      await reaction.promise;
      return route.fulfill({ json: { ok: true } });
    }
    return route.fulfill({
      json:
        path === '/api/config'
          ? { turnstileSiteKey: 'local-fixture' }
          : path.startsWith('/api/reactions/')
            ? { count: 0, mine: false }
            : { items: [] },
    });
  });
  await page.addInitScript(() => {
    Object.assign(window, {
      turnstile: {
        render: (_node: Element, options: { callback: (token: string) => void }) => {
          queueMicrotask(() => options.callback('synthetic-local-only'));
          return 'fixture';
        },
        remove() {},
        reset() {},
      },
    });
  });
  await page.goto('/blog/first-trip-to-korea-planning-guide#discussion');
  const draft = page.getByLabel('Your question or update');
  await draft.fill('Does the transfer work for the last train?');
  await page.getByRole('button', { name: 'Send for review' }).click();
  await posted.promise;
  await page.evaluate(() => {
    location.hash = 'main-content';
  });
  await expect(draft).toHaveCount(0);
  await page.evaluate(() => {
    location.hash = 'discussion';
  });
  await expect(draft).toHaveValue('Does the transfer work for the last train?');
  const next = 'Which stop should I use if the train has already left?';
  await draft.fill(next);
  const receipt = page.waitForResponse((r) => r.url().endsWith('/api/contributions'));
  finish.resolve();
  await (await receipt).finished();
  await expect(draft).toHaveValue(next);
  await page.reload();
  await expect(draft).toHaveValue(next);
  const vote = page.locator('#discussion button[aria-pressed]');
  await vote.click();
  await expect.poll(() => votes).toBe(1);
  await expect(vote).toBeDisabled();
  await vote.evaluate((b) => (b as HTMLButtonElement).click());
  reaction.resolve();
  await expect(vote).toHaveText('Marked helpful · 1');
  expect(votes).toBe(1);
});
