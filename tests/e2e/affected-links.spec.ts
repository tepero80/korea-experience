import { expect, test } from '@playwright/test';
import { socialLink } from '../../lib/social-link';
import { activeCampaigns, socialQueue } from '../../lib/social-queue';
import { analyticsZone, localDate } from '../../lib/reporting-date';

const slugs: string[] = JSON.parse(process.env.KE_QUALITY_GUIDES ?? '[]');
const pages: string[] = JSON.parse(process.env.KE_QUALITY_SURFACES ?? '[]');
const now = new Date();
const today = localDate(now, analyticsZone);

for (const route of pages) {
  if (!/^\/(?!\/)[a-z0-9/-]*$/.test(route) || !slugs.length) throw Error('Invalid entry page');

  test('Guide entry point ' + route, async ({ page }) => {
    await page.route('**/*', (request) => {
      const url = new URL(request.request().url());
      if (url.origin !== 'http://127.0.0.1:3000') return request.abort();
      if (url.pathname.startsWith('/api/')) return request.fulfill({ status: 401, json: {} });
      return request.continue();
    });
    const failures: string[] = [];
    page.on('pageerror', (e) => failures.push(e.message));
    if (route === '/instagram') await page.clock.setFixedTime(now);
    expect((await page.goto(route))?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    if (route === '/instagram') {
      for (const campaign of activeCampaigns(socialQueue, now)) {
        if (!campaign.approved || !campaign.rightsApproved || campaign.day > today) continue;
        const url = socialLink(campaign.slug, campaign.contentId, 'instagram');
        const link = page.locator('main a[href="' + url + '"]');
        if (Date.parse(campaign.day + 'T20:00:00+09:00') > now.getTime()) {
          await expect(link).toHaveCount(0);
          continue;
        }
        await expect(link).toBeVisible();
        await link.locator('img').evaluate((element: HTMLImageElement) => element.decode());
      }
    } else {
      const matched = await page.locator('a[href]').evaluateAll(
        (items, targets) =>
          items.filter((a) => {
            const u = new URL((a as HTMLAnchorElement).href);
            return u.origin === location.origin && targets.includes(u.pathname);
          }).length,
        slugs.map((s) => '/blog/' + s),
      );
      expect(matched, 'link to the changed guide').toBeGreaterThan(0);
    }
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    ).toBeTruthy();
    expect(failures).toEqual([]);
  });
}
