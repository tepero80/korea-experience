import { expect, test, type Page, type TestInfo } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import jsQR from 'jsqr';
import sharp from 'sharp';
import { mapCopy } from '../../data/localization/map';
import { SITE_CONFIG } from '../../lib/constants';
import { placesFor } from '../../lib/editorial';
import { ITINERARY_KEY } from '../../lib/itinerary';
import { mediaFor } from '../../lib/media';
import { getPostBySlug, type Post } from '../../lib/posts';
import { SAVED_KEY } from '../../lib/saved';

// The normal suite enumerates its own guides. A focused request must resolve in full.
function selectedGuides(): Post[] {
  const raw = process.env.KE_QUALITY_GUIDES;
  if (raw === undefined) return [];
  const slugs: unknown = JSON.parse(raw);
  if (!Array.isArray(slugs) || !slugs.length || new Set(slugs).size !== slugs.length)
    throw new Error('KE_QUALITY_GUIDES must be a nonempty array of unique guide slugs');
  return slugs.map((slug) => {
    if (typeof slug !== 'string' || !/^[a-z0-9-]+$/.test(slug))
      throw new Error('Invalid guide slug in KE_QUALITY_GUIDES');
    const post = getPostBySlug(slug);
    if (!post) throw new Error(`No published guide for ${slug}`);
    return post;
  });
}

function links(page: Page, selector: string) {
  return page
    .locator(selector)
    .evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href')));
}

async function inspectGuide(page: Page, post: Post, canonical: string) {
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('h1')).toHaveText(post.title);
  await expect(page.locator('main h1')).toBeVisible();
  await expect(page).toHaveTitle(post.title);
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content', post.excerpt);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', canonical);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', post.title);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute(
    'content',
    post.indexable ? 'index, follow' : 'noindex, follow',
  );
  await expect(page.locator('article.article-body')).toBeVisible();
  await expect(page.locator('#discussion, main a[href^="/community"]')).toHaveCount(0);
  const cover = page.locator('.article-cover > img');
  if (post.image) await expect(cover).toHaveAttribute('src', post.image);
  else await expect(cover).toHaveCount(0);
  const photos = Array.from(
    post.content.matchAll(/<GuidePhoto\s+id="([^"]+)"/g),
    ([, id]) => mediaFor(id)?.src,
  );
  const rendered = page.locator('.article-body .guide-photo img');
  expect(
    await rendered.evaluateAll((images) => images.map((img) => img.getAttribute('src'))),
  ).toEqual(photos);

  const review = post.editorial;
  if (!review) {
    await expect(page.locator('.article-header .archive-notice')).toBeVisible();
    return;
  }
  await expect(page.locator('#quick-answer')).toBeVisible();
  await expect(page.locator('.opening-answer')).toHaveText(review.answer);
  await expect(page.locator('#sources-and-checks')).toBeVisible();
  const sources = review.sources.map((s) => s.url);
  expect(sources.length).toBeGreaterThan(0);
  expect(await links(page, '#sources-and-checks ol a')).toEqual(sources);
  const citations = sources.filter((url) => post.content.includes(`](${url})`));
  expect(await links(page, '.article-body a')).toEqual(expect.arrayContaining(citations));
  const credit = review.imageCredit;
  if (credit?.sourceUrl)
    await expect(page.locator('.article-cover .photo-credit a').first()).toHaveAttribute(
      'href',
      credit.sourceUrl,
    );
  if (credit?.licenseUrl)
    await expect(page.locator('.article-cover a[rel~=license]')).toHaveAttribute(
      'href',
      credit.licenseUrl,
    );
}

async function capture(page: Page, info: TestInfo, state: 'first' | 'menu' | 'expanded') {
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.screenshot({
    path: info.outputPath(state + '.jpg'),
    fullPage: state === 'expanded',
    type: 'jpeg',
    quality: 85,
  });
  const { width, contentWidth } = await page.evaluate(() => ({
    width: innerWidth,
    contentWidth: document.documentElement.scrollWidth,
  }));
  expect(width).toBe(info.project.use.viewport?.width);
  expect(contentWidth).toBeLessThanOrEqual(width + 1);
  if (state === 'menu') return;
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations).toEqual([]);
}

async function expandGuide(page: Page, post: Post) {
  for (const details of await page.locator('main details:visible').all()) {
    if (!(await details.evaluate((node: HTMLDetailsElement) => node.open)))
      await details.locator(':scope > summary').click();
    await expect(details).toHaveAttribute('open', '');
  }
  if (post.editorial) {
    await expect(page.locator('.answer-conditions[open]')).toContainText(post.editorial.forWhom);
    const note = post.editorial.imageCredit?.note;
    if (note) await expect(page.locator('.article-cover details[open] p')).toHaveText(note);
  }
  const broken = await page.locator('main a[href^="#"]').evaluateAll((links) => {
    const ids = Array.from(document.querySelectorAll('[id]'), (el) => el.id);
    return links
      .map((a) => decodeURIComponent(a.getAttribute('href')!.slice(1)))
      .filter((id) => !id || ids.filter((value) => value === id).length !== 1);
  });
  expect(broken, 'Missing or ambiguous anchor targets').toEqual([]);
  const tables = page.locator('.article-body .table-scroll:has(thead th:nth-child(2):last-child)');
  expect(
    await tables.evaluateAll((rows) =>
      rows
        .filter((row) => row.scrollWidth > row.clientWidth + 1)
        .map((row) => row.querySelector('thead')?.textContent),
    ),
    'Two-column tables must fit',
  ).toEqual([]);
  const headings = page.locator('article.article-body h2[id]');
  const targets = await headings.evaluateAll((nodes) => nodes.map((h) => '#' + h.id));
  if (targets.length >= 2) {
    const contents = '.article-toc a:visible';
    expect(await links(page, contents)).toEqual(targets);
    await page.locator(contents).first().click();
    await expect(headings.first()).toBeInViewport();
  }
}

async function checkMap(page: Page, post: Post) {
  const ids = post.editorial?.placeIds ?? [];
  const area = page.locator('#places-and-map');
  if (!ids.length) return expect(area).toHaveCount(0);
  const places = placesFor(ids);
  expect(places).toHaveLength(ids.length);
  const t = mapCopy('en');
  await page.locator('.article-actions a[href="#places-and-map"]').click();
  await expect(area).toBeInViewport();
  await area.getByRole('button', { name: t('load') }).click();
  await expect(area.locator(':scope > [role=status]')).toHaveText(t('tiles'));
  await expect(area.locator('.place-card h3')).toHaveText(places.map((p) => p.name));
  const place = places[0];
  const card = area.locator('.place-card').first();
  await expect(card.getByRole('link', { name: /Naver Map/ })).toHaveAttribute(
    'href',
    /^https:\/\/map\.naver\.com\//,
  );
  await card.getByRole('button', { name: t(place.address ? 'copy' : 'query') }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    [place.nameKo, place.address].filter(Boolean).join('\n'),
  );
  await card.getByRole('button', { name: t('add') + ': ' + place.name, exact: true }).click();
  const trip = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), ITINERARY_KEY);
  expect(trip.plan.items).toMatchObject([{ placeId: place.id, sourceGuideId: post.id }]);
}

async function checkShare(page: Page, info: TestInfo, canonical: string) {
  await page.locator('.article-actions a[href="#share-guide"]').click();
  const share = page.locator('#share-guide');
  await expect(share).toBeInViewport();
  await expect(share.locator('.share-source-url')).toHaveAttribute('href', canonical);
  await share.getByRole('button', { name: 'Copy summary' }).click();
  expect((await page.evaluate(() => navigator.clipboard.readText())).split('\n').at(-1)).toBe(
    canonical,
  );
  if (page.viewportSize()?.width !== 390) return;
  for (const [name, file] of [
    ['Download card', 'card.png'],
    ['Story image', 'story.png'],
  ]) {
    const download = page.waitForEvent('download');
    await share.getByRole('button', { name, exact: true }).click();
    const path = info.outputPath(file);
    await (await download).saveAs(path);
    const image = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect(jsQR(new Uint8ClampedArray(image.data), image.info.width, image.info.height)?.data).toBe(
      canonical,
    );
  }
}

test.use({ reducedMotion: 'reduce', serviceWorkers: 'block' });

for (const post of selectedGuides()) {
  test(`read changed guide ${post.slug}`, async ({ page, baseURL }, info) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('response', (response) => {
      const url = new URL(response.url());
      if (url.origin === baseURL && response.status() >= 400 && !url.pathname.startsWith('/api/'))
        errors.push(response.status() + ' ' + url.pathname);
    });
    await page.context().route('**/*', (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== baseURL) return route.abort();
      if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 401, json: {} });
      return request.method() === 'GET' ? route.continue() : route.abort();
    });
    // Keep clipboard checks local to this page even with parallel browser workers.
    await page.addInitScript(() => {
      let copied = '';
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (value: string) => {
            copied = value;
          },
          readText: async () => copied,
        },
      });
    });
    const path = '/blog/' + post.slug;
    const canonical = SITE_CONFIG.url + path;
    expect((await page.goto(path))?.status()).toBe(200);
    await inspectGuide(page, post, canonical);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.images, async (img) => {
          img.loading = 'eager';
          await img.decode().catch(() => {
            throw new Error('Unable to decode ' + (img.currentSrc || img.src));
          });
          if (
            !img.hasAttribute('alt') ||
            (img.matches('.article-cover img, .guide-photo img') && !img.alt.trim())
          )
            throw new Error('Missing image alternative for ' + img.src);
        }),
      );
    });
    await capture(page, info, 'first');

    const menu = page.locator('.mobile-menu-button');
    if (page.viewportSize()!.width <= 980) {
      await menu.locator('summary').click();
      await expect(menu.locator('nav a[href="/blog"]')).toBeVisible();
      await capture(page, info, 'menu');
      await page.keyboard.press('Escape');
      await expect(menu.locator('nav')).toBeHidden();
    }
    const save = page.locator('main .save-action');
    await save.getByRole('button', { name: 'Save guide', exact: true }).click();
    await expect(save.getByRole('status')).toHaveText('Saved in this browser.');
    await expect(save.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVED_KEY);
    expect(saved).toMatchObject([{ id: post.id, slug: post.slug, title: post.title }]);
    await expandGuide(page, post);
    await page.locator('main a[href="#guide-planning-links"]').click();
    await expect(page.locator('#guide-planning-links a').first()).toBeInViewport();
    await checkMap(page, post);
    await checkShare(page, info, canonical);
    await capture(page, info, 'expanded');
    expect(errors).toEqual([]);
  });
}
