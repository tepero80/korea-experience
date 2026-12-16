import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('a brand can inspect the example, prepare a brief and print the media kit', async ({
  page,
}, info) => {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://127.0.0.1:3000') return route.abort();
    if (url.pathname.startsWith('/api/')) {
      return route.fulfill({ status: 401, contentType: 'application/json', body: '{}' });
    }
    return route.continue();
  });
  await page.goto('/about');
  const footer = page.getByRole('navigation', { name: 'Resources' });
  await footer.locator('a[href="/advertise"]').press('Enter');
  await expect(page).toHaveURL(/\/advertise$/);
  const kit = page.getByRole('main');
  await expect(kit.getByRole('heading', { level: 1 })).toHaveText(
    'Advertise with Korea Experience',
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://koreaexperience.com/advertise',
  );
  const sample = kit.getByRole('figure');
  await expect(sample).toContainText('Sponsored by');
  await expect(sample.locator('a, button, iframe, ins')).toHaveCount(0);
  await expect(kit.locator('a[href^="/blog/"]')).toHaveCount(3);
  await expect(kit.locator('a[href="/editorial-policy"]')).toBeVisible();
  const mail = kit.getByRole('link', { name: 'Request a proposal' });
  const draft = new URL((await mail.getAttribute('href'))!);
  expect(draft.protocol).toBe('mailto:');
  expect(draft.pathname).toBe('contact@koreaexperience.com');
  expect(draft.searchParams.get('subject')).toMatch(/sponsorship/i);
  const body = draft.searchParams.get('body');
  for (const field of ['Brand', 'Traveler', 'Dates', 'Guides', 'Landing page']) {
    expect(body).toContain(field);
  }
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width + 1,
  );
  await page.screenshot({ path: info.outputPath('advertise.png'), fullPage: true });
  const { violations } = await new AxeBuilder({ page })
    .include('main')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations).toEqual([]);

  await page.evaluate(() => {
    window.print = () => document.body.setAttribute('data-print-requested', 'true');
  });
  const print = kit.getByRole('button', { name: /print media kit/i });
  await print.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-print-requested', 'true');
  await page.emulateMedia({ media: 'print' });
  await expect(print).toBeHidden();
  await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.locator('.site-footer')).toBeHidden();
  await expect(kit.getByText('koreaexperience.com/advertise', { exact: true })).toBeVisible();
  await expect(kit.getByText('contact@koreaexperience.com', { exact: true })).toBeVisible();
  await expect(sample).toBeVisible();
});
