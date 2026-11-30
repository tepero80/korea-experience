import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const path='/blog/finding-public-restrooms-in-korea-station-mall-and-accessible-facilities';
const oldAnchors=['subway-stations-and-public-transport-hubs','malls-department-stores-and-commercial-spaces','accessible-facilities-and-family-infrastructure','digital-tools-and-navigation-apps','sources'];
test('restroom guide offers a real map and avoids access guarantees',async({page,context},testInfo)=>{await context.grantPermissions(['clipboard-read','clipboard-write']);await page.route('**/api/**',route=>route.fulfill({status:401,json:{}}));await page.goto(path);
await expect(page.getByRole('heading',{name:'How to Find a Restroom in Korea: Signs, Stations and Access',level:1})).toBeVisible();await page.evaluate(()=>document.fonts.ready);await page.locator('main img').first().evaluate(async(img:HTMLImageElement)=>img.decode());await page.screenshot({path:testInfo.outputPath('restroom-top.png')});
for(const id of oldAnchors)await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);await expect(page.getByRole('link',{name:'Smart Seoul Map'}).first()).toHaveAttribute('href','https://map.seoul.go.kr/nsmgis/');await expect(page.getByText(/화장실 어디예요/)).toBeVisible();
  const photo = page.getByAltText(/Restroom entrance at Seoul Grand Park/i);
  await photo.scrollIntoViewIfNeeded();
  await photo.evaluate(async (image: HTMLImageElement) => image.decode());
  const photoCaption = page.locator('figure').filter({ has: photo }).locator('figcaption');
  await expect(
    photoCaption.getByText('Check the current opening hours, route and features of the specific facility you intend to use.'),
  ).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('restroom-photo.png') });
  await expect(
    page.locator('.article-body').getByRole('link', { name: 'accessible Seoul guide', exact: true }),
  ).toHaveAttribute('href', '/blog/accessible-seoul-best-routes-for-wheelchair-and-limited-mobility-2026');
await page.getByRole('button',{name:'Save guide'}).click();await expect(page.getByRole('button',{name:'Saved',exact:true})).toHaveAttribute('aria-pressed','true');await page.getByRole('button',{name:'Copy summary'}).click();expect(await page.evaluate(()=>navigator.clipboard.readText())).toContain('How to Find a Restroom in Korea');
expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();expect(scan.violations).toEqual([]);});
