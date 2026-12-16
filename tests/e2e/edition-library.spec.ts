import { expect, test } from '@playwright/test';
import { homeCategories } from '../../data/localization/home';
import { libraryCopy } from '../../data/localization/library';
import release from '../../data/localization/release.json';
import { getDestinations } from '../../lib/destinations';
import { getAllPosts } from '../../lib/posts';

test.skip(
  !release.published && process.env.KE_LOCALIZATION_PREVIEW !== '1',
  'Requires a localized export',
);
test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.origin === 'http://127.0.0.1:3000' && !url.pathname.startsWith('/api/')
      ? route.continue()
      : route.abort();
  });
});

test('Korean guides open planning tools, translated guides and English collections with the same interface', async ({
  page,
}) => {
  const main = page.getByRole('main');
  const topic = (slug: string) => main.locator(`.filter-links a[href="/ko/blog/category/${slug}"]`);
  await page.goto('/ko/blog');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(libraryCopy('ko')('title'));
  await expect(main.locator('a.guide-card, .guide-directory a')).toHaveCount(getAllPosts().length);
  const archive = main.locator('#archive details').first();
  const earlier = archive.locator('a').first();
  await expect(earlier).toBeHidden();
  await archive.locator('summary').press('Enter');
  await expect(earlier).toBeVisible();
  await expect(earlier).toHaveAttribute('hreflang', 'en');
  await expect(earlier).toHaveAttribute('href', /^\/blog\/[a-z0-9-]+\?lang=ko$/);
  await topic('plan-your-trip').click();
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(
    homeCategories['plan-your-trip'].title.ko,
  );
  await expect(main.locator('a[href="/ko/blog/first-trip-to-korea-planning-guide"]')).toBeVisible();
  for (const slug of ['trip-budget', 'itinerary', 'packing-checklist']) {
    await expect(main.locator(`a[href="/ko/tools/${slug}"]`)).toBeVisible();
  }
  await topic('shopping-kbeauty').click();
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(
    homeCategories['shopping-kbeauty'].title.ko,
  );
  const original = main.locator('#english details').first();
  await original.locator('summary').press('Enter');
  const article = original.locator('a').first();
  await expect(article).toHaveAttribute('lang', 'en');
  await expect(article).toHaveAttribute('hreflang', 'en');
  const target = await article.getAttribute('href');
  expect(target).toMatch(/^\/blog\/[a-z0-9-]+\?lang=ko$/);
  await article.click();
  await expect(page).toHaveURL(target!);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('the Gangwon shortcut and destination directory keep English cities alongside translated ones', async ({
  page,
}) => {
  await page.goto('/ko');
  await page.locator('main a[href="/ko/destinations#gangwon"]').click();
  await expect(page.locator('main #gangwon')).toBeInViewport();
  const cities = page.locator('main a.home-destination-card');
  await expect(cities).toHaveCount(getDestinations().length);
  await expect(page.locator('main a[href="/ko/destinations/sokcho"]')).toBeVisible();
  const city = page.locator('main a[href="/destinations/gangneung?lang=ko"]');
  await expect(city).toHaveAttribute('hreflang', 'en');
  await expect(city).toContainText('영어');
  await expect(city).toContainText('강릉');
  await city.click();
  await expect(page).toHaveURL('/destinations/gangneung?lang=ko');
  await expect(page.locator('main h1')).toHaveText('Gangneung');
});
