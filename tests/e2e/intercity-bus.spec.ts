import { expect, test } from '@playwright/test';

const busGuide = '/blog/intercity-bus-travel-booking-apps-and-routes';
const railGuide = '/blog/ktx-vs-srt-high-speed-train-comparison-and-booking';

test('a traveler can find official bus booking sources and compare rail', async ({ page }) => {
  await page.route('**/api/**', (route) => route.fulfill({ status: 401, json: {} }));
  await page.goto(busGuide);
  await expect(
    page.getByRole('heading', {
      name: 'How to Book Intercity and Express Buses in Korea',
      level: 1,
    }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'TxBus', exact: true })).toHaveAttribute(
    'href',
    'https://intercitybuse.tmoney.co.kr/main.do',
  );
  for (const [terminal, query] of [
    ['Seoul Express Bus Terminal', '서울고속버스터미널'],
    ['Central City Terminal', '센트럴시티터미널'],
    ['Seoul Nambu Terminal', '서울남부터미널'],
    ['Dong Seoul Terminal', '동서울종합터미널'],
  ]) {
    await expect(
      page.getByRole('link', { name: `Naver Map for ${terminal}`, exact: true }),
    ).toHaveAttribute('href', `https://map.naver.com/p/search/${encodeURIComponent(query)}`);
  }
  await expect(page.getByText('동서울종합터미널')).toBeVisible();
  await expect(page.getByText('서울고속버스터미널', { exact: false })).toBeVisible();
  await expect(
    page.getByText('The pictured vehicle is not verified as a scheduled intercity service.'),
  ).toBeVisible();
  const compareRail = page.getByRole('link', { name: 'KTX and SRT booking guide', exact: true });
  await expect(compareRail).toHaveAttribute('href', railGuide);
  await compareRail.click();
  await expect(page).toHaveURL(new URL(railGuide, page.url()).href);
  const compareBus = page
    .locator('.article-body')
    .getByRole('link', { name: 'compare intercity and express bus options', exact: true });
  await expect(compareBus).toBeVisible();
  await expect(compareBus).toHaveAttribute('href', busGuide);
  await compareBus.click();
  await expect(page).toHaveURL(new URL(busGuide, page.url()).href);
});
