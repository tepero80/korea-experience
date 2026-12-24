import { expect, test } from '@playwright/test';
import { SITE_CONFIG } from '../../lib/constants';
import { getAllPosts } from '../../lib/posts';
import { analyticsZone, localDate } from '../../lib/reporting-date';

test.use({ javaScriptEnabled: false });

test('the homepage links to seven new guides without JavaScript', async ({ page }, info) => {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.origin === 'http://127.0.0.1:3000' && !url.pathname.startsWith('/api/')
      ? route.continue()
      : route.abort();
  });
  await page.goto('/');
  const latest = page.getByRole('region', { name: 'Latest guides' });
  const links = latest.getByRole('link');
  await expect(links).toHaveCount(7);
  await expect(latest.locator('img')).toHaveCount(0);

  const today = localDate(new Date(), analyticsZone);
  const releases = getAllPosts()
    .filter((post) => post.editorial?.changeType === 'new' && post.indexable && post.date <= today)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || a.slug.localeCompare(b.slug));
  for (const [i, post] of releases.slice(0, 7).entries()) {
    const link = links.nth(i);
    await expect(link).toBeVisible();
    await expect(link).toHaveAccessibleName(post.title);
    await expect(link).toHaveAttribute('href', '/blog/' + post.slug);
    await expect(latest.locator('time').nth(i)).toHaveAttribute('datetime', post.date);
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await latest.screenshot({ path: info.outputPath('latest-guides.png') });
  await links.first().press('Enter');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    SITE_CONFIG.url + '/blog/' + releases[0].slug,
  );
});
