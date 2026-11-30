import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const guides = [
  'jeju-winter-ferry-checklist-udo-gapa-marado',
  'seoul-snow-transit-topis-checklist',
  'busan-modern-contemporary-history-museum-visit',
  'seoul-museum-of-craft-art-visitor-guide',
  'busan-museum-un-memorial-cemetery-respectful-half-day',
  'bukchon-village-library-visitor-guide',
  'korea-cold-wave-travel-day-plan',
  'walking-on-icy-sidewalks-in-korea',
  'korean-packaged-food-allergy-labels',
  'korea-ice-festival-opening-check',
];

const onwardGuides: Record<string, { slug: string; name: string | RegExp; scope?: string }> = {
  'busan-modern-contemporary-history-museum-visit': {
    slug: 'seoul-to-busan-weekend-planner-train-neighborhood-base-and-route-choices',
    name: 'Plan a weekend in Busan around your train and museum visit',
    scope: '.article-body',
  },
  'busan-museum-un-memorial-cemetery-respectful-half-day': {
    slug: 'seoul-to-busan-weekend-planner-train-neighborhood-base-and-route-choices',
    name: /^Plan the rail journey to Busan\b/,
  },
  'seoul-museum-of-craft-art-visitor-guide': {
    slug: 'unhyeongung-anguk-traditional-house-visit',
    name: /^Explore another Anguk stop\b/,
  },
  'bukchon-village-library-visitor-guide': {
    slug: 'unhyeongung-anguk-traditional-house-visit',
    name: /^Continue to a public hanok near Anguk\b/,
  },
};

for (const slug of guides) test(`${slug}: rendered travel guide`, async ({ page, context }, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.route('**/api/**', route => route.fulfill({ status: 401, json: {} }));
  const response = await page.goto('/blog/' + slug);
  expect(response?.status()).toBe(200);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  const onwardGuide = onwardGuides[slug];
  if (onwardGuide) {
    const link = page
      .locator(onwardGuide.scope ?? '.next-steps')
      .getByRole('link', { name: onwardGuide.name, exact: true });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', `/blog/${onwardGuide.slug}`);
  }
  const hero = page.locator('main img').first();
  await hero.evaluate(async (img: HTMLImageElement) => img.decode());
  await page.screenshot({ path: info.outputPath('top.png') });
  const articleHeading = page.locator('#guide-details h2').first();
  await expect(articleHeading).toBeVisible();
  await articleHeading.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('body.png') });
  for (const link of await page.locator('main a[href^="#"]').all()) {
    const href = await link.getAttribute('href');
    if (href && href.length > 1) await expect(page.locator(`[id="${href.slice(1)}"]`)).toHaveCount(1);
  }
  // The body screenshot can leave a control partially clipped by the sticky header.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForFunction(() => window.scrollY === 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
  const credit = page.locator('.photo-credit details').first();
  await credit.locator('summary').click();
  await expect(credit).toHaveAttribute('open', '');
  await page.getByRole('button', { name: 'Save guide' }).click();
  await expect(page.getByRole('button', { name: 'Saved', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Share', exact: true }).first().click();
  await page.getByRole('button', { name: 'Copy summary' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('koreaexperience.com/blog/');
});
