import { expect, test } from '@playwright/test';
import { SAVED_KEY } from '../../lib/saved';

test('account-only retired guides stay visible and removal can be undone locally', async ({
  page,
}) => {
  await page.route('**/api/saved', (route) =>
    route.fulfill({
      headers: { 'X-Saved-Session': 'test-session' },
      json: { items: [{ guide_id: 'guide:retired-example' }] },
    }),
  );
  await page.route('**/api/saved/**', (route) =>
    route.fulfill({
      status: route.request().method() === 'PUT' ? 400 : 200,
      headers: { 'X-Saved-Session': 'test-session' },
      json: { removed: true },
    }),
  );
  await page.goto('/saved');
  await expect(page.getByRole('heading', { name: 'Unavailable saved guide' })).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVED_KEY)).toBeNull();
  await expect(page.getByText('This guide is no longer published.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Find a current alternative.' })).toHaveClass(
    /text-link/,
  );
  await page.getByRole('button', { name: 'Remove' }).click();
  const undo = page.getByRole('button', { name: 'Undo' });
  await expect(undo).toBeFocused();
  await undo.press('Enter');
  await expect(page.getByRole('button', { name: 'Remove' })).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Unavailable saved guide' })).toBeVisible();
  await expect(
    page.getByText('Restored on this browser; account restoration could not be confirmed.'),
  ).toBeVisible();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVED_KEY)).toEqual([
    expect.objectContaining({ id: 'guide:retired-example', unavailable: true }),
  ]);
});
