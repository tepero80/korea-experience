import { expect, test, type Page, type TestInfo } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import jsQR from 'jsqr';
import sharp from 'sharp';

async function inspect(page: Page, info: TestInfo, state: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath(state + '.jpg'), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  const audit = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(audit.violations).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (route) => route.fulfill({ status: 401, json: {} }));
});

test('a trip style leads to a real destination, a concert route and a shareable return plan', async ({
  page,
}, info) => {
  await page.goto('/tools');
  await page.locator('main a[href="/tools/trip-finder"]').click();
  await expect(page.getByRole('button', { name: 'Find my day' })).toBeEnabled();
  await inspect(page, info, 'finder');
  await page.getByLabel('Waterfront walks').check();
  await page.getByLabel('Beyond the capital area').check();
  await page.getByLabel('A longer walk').check();
  await page.getByRole('button', { name: 'Find my day' }).click();
  await expect(page.getByRole('heading', { name: /Gangneung/ }).first()).toBeVisible();
  await expect(page.locator('a[href="/destinations/gangneung"]')).toBeVisible();
  await expect(
    page.locator('a[href="/blog/gangneung-gyeongpo-lake-and-beach-walk"]'),
  ).toBeVisible();
  await inspect(page, info, 'outing');
  await page.getByRole('button', { name: 'Change my answers' }).click();
  await expect(page.getByLabel('A longer walk')).toBeChecked();
  await page.getByLabel('K-pop concert').check();
  await page.getByLabel('KSPO Dome').check();
  await page.getByLabel('Public transport').check();
  await page.getByRole('button', { name: 'Plan my concert night' }).click();
  await expect(page.getByText(/Olympic Park Station, Exit 3/).first()).toBeVisible();
  await expect(page.getByText(/last transfer/).first()).toBeVisible();
  await inspect(page, info, 'concert');
  const url = new URL((await page.locator('.share-source-url').getAttribute('href'))!);
  expect(url.search).toBe('?v=1&interest=concert&venue=kspo&return=transit');
  await page.goto(url.pathname + url.search + '&email=PRIVATE#account-plan=PRIVATE');
  await expect(page.getByRole('heading', { name: /KSPO Dome/ }).first()).toBeVisible();
  await expect(page.locator('.share-source-url')).toHaveAttribute('href', url.href);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download card' }).click();
  const card = info.outputPath('concert-card.png');
  await (await download).saveAs(card);
  const image = await sharp(card).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const code = jsQR(new Uint8ClampedArray(image.data), image.info.width, image.info.height);
  expect(code?.data).toBe(url.href);
  await page.getByRole('link', { name: 'Map and save stops' }).click();
  await expect(page).toHaveURL(/kspo-dome-olympic-park-station-concert-route#places-and-map$/);
  await expect(page.getByRole('button', { name: 'Add to trip board: KSPO Dome' })).toBeVisible();
});

test('invalid finder choices leave the questions available without sharing an invented result', async ({
  page,
}) => {
  await page.goto('/tools/trip-finder?v=1&interest=concert&venue=missing&return=transit');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('shared choices');
  await expect(page.locator('.share-source-url')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Find my day' })).toBeEnabled();
});

test('Korean concert and market guides add the same stops to one local board', async ({ page }) => {
  const stops = [
    {
      query: 'interest=concert&venue=kspo&return=transit',
      slug: 'kspo-dome-olympic-park-station-concert-route',
      placeId: 'kspo-dome-olympic-park',
      sourceGuideId: 'transport-kspo-dome-olympic-park-station',
      name: 'KSPO Dome',
      nameKo: '올림픽체조경기장 (KSPO DOME)',
    },
    {
      query: 'interest=food&area=capital&pace=single',
      slug: 'gwangjang-market-complete-food-guide',
      placeId: 'gwangjang-market',
      sourceGuideId: 'food-market',
      name: 'Gwangjang Market',
      nameKo: '광장시장',
    },
  ];
  for (const stop of stops) {
    const path = '/ko/tools/trip-finder?v=1&' + stop.query;
    await page.goto(path);
    await expect(page.locator('#trip-title')).toBeVisible();
    if (process.env.KE_LOCALIZATION_PREVIEW === '1') {
      await expect(page.locator('.share-box')).toHaveCount(0);
    } else {
      await expect(page.locator('.share-source-url')).toHaveAttribute(
        'href',
        'https://koreaexperience.com' + path,
      );
    }
    await page.getByRole('link', { name: '지도에서 보고 장소 저장하기' }).click();
    await expect(page).toHaveURL('/ko/blog/' + stop.slug + '#places-and-map');
    const places = page.locator('#places-and-map');
    await expect(places.locator('#guide-place-' + stop.placeId)).toHaveText(stop.nameKo);
    const add = places.getByRole('button', { name: '일정표에 추가: ' + stop.nameKo, exact: true });
    await add.click();
    await expect(places.getByRole('status')).toContainText(stop.nameKo + ' 추가 완료');
    await add.click();
    await expect(places.getByRole('status')).toContainText('이미 일정표에 있는 장소');
    await places.getByRole('link', { name: '내 일정표 열기' }).click();
    await expect(page).toHaveURL('/ko/tools/itinerary');
    await expect(page.locator('.itinerary-list h4')).toContainText([stop.name]);
  }
  await page.reload();
  await expect(page.locator('.itinerary-list h4')).toHaveText(stops.map((stop) => stop.name));
  const savedStops = await page.evaluate(
    () => JSON.parse(localStorage.getItem('ke-itinerary-v2')!).plan.items,
  );
  expect(savedStops).toMatchObject(
    stops.map(({ placeId, sourceGuideId }) => ({ placeId, sourceGuideId })),
  );
});

test('budget sharing follows recalculation and the packing link can omit travel needs', async ({
  page,
}) => {
  await page.goto('/tools/trip-budget');
  await page.getByRole('button', { name: 'Build my budget' }).click();
  await page.getByRole('link', { name: 'Share this budget' }).click();
  await expect(page.locator('.share-source-url')).toHaveAttribute('href', /rooms=1&/);
  await page.getByLabel('Rooms each night').fill('2');
  await expect(page.locator('.share-source-url')).toHaveCount(0);
  await page.getByRole('button', { name: 'Build my budget' }).click();
  await expect(page.locator('.share-source-url')).toHaveAttribute('href', /rooms=2&/);
  await page.goto('/tools/packing-checklist');
  await page.getByLabel('Visit month').selectOption('7');
  await page.getByLabel('Dietary requirements').check();
  const item = page.getByLabel(/Check visa\/authorization/);
  await item.check();
  await page.getByRole('link', { name: 'Share a fresh checklist' }).click();
  await expect(page.locator('.share-source-url')).toHaveAttribute('href', /dietary=true/);
  await page.getByLabel(/Share only the month/).check();
  const link = new URL((await page.locator('.share-source-url').getAttribute('href'))!);
  expect(link.search).toBe('?v=1&month=7&children=false&dietary=false&accessibility=false');
  await expect(page.getByLabel('Dietary requirements')).toBeChecked();
  await expect(item).toBeChecked();
  await page.goto(link.pathname + link.search);
  await expect(page.getByLabel('Visit month')).toHaveValue('7');
  await expect(item).not.toBeChecked();
  await page.goto('/tools/packing-checklist');
  await expect(item).toBeChecked();
});

test('the itinerary shortcut opens a redacted preview without creating a public link', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/plans') && request.method() !== 'GET')
      writes.push(request.url());
  });
  await page.goto('/tools/itinerary');
  await page.getByLabel('Place', { exact: true }).fill('KSPO Dome');
  await page.getByLabel('Private reminder', { exact: true }).fill('Private seat number');
  await page.getByRole('button', { name: 'Add stop & save locally' }).click();
  await page.getByRole('button', { name: 'Preview before sharing' }).click();
  await expect(page.locator('.public-plan-preview')).toBeVisible();
  await expect(page.locator('.public-plan-preview')).toContainText('KSPO Dome');
  await expect(page.locator('.public-plan-preview')).not.toContainText('Private seat number');
  expect(writes).toEqual([]);
});
