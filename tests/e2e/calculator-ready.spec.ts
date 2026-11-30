import { expect, test } from '@playwright/test';

const tools = [
  {
    slug: 'transit-pass',
    input: 'Travelers with the same fare and travel pattern',
    value: '3',
    action: 'Compare my costs',
    result: 'Whole party: 3 travelers',
  },
  {
    slug: 'trip-budget',
    input: 'Rooms each night',
    value: '2',
    action: 'Build my budget',
    result: '2 rooms',
  },
  {
    slug: 'airport-transfer',
    input: 'Ready to leave terminal (Korea time)',
    value: '23:30',
    action: 'Find what to check first',
    result: 'ready 23:30 Korea time',
  },
];

for (const tool of tools) {
  test(
    tool.slug + ' preserves the first interaction when scripts load late',
    async ({ page }, info) => {
      const path = '/tools/' + tool.slug;
      let allowScripts!: () => void;
      const scriptsReady = new Promise<void>((resolve) => {
        allowScripts = resolve;
      });
      await page.route('**/_next/static/**/*.js', async (route) => {
        await scriptsReady;
        await route.continue();
      });
      const input = page.getByLabel(tool.input, { exact: true });
      const submit = page.getByRole('button', { name: tool.action, exact: true });
      try {
        await page.goto(path, { waitUntil: 'commit' });
        await expect(submit).toBeVisible();
        await expect(submit).toBeDisabled({ timeout: 1500 });
        await expect(input).toBeDisabled();
        await expect(page.getByText('Loading calculator…', { exact: true })).toBeVisible();
        if (tool.slug === 'trip-budget') {
          await expect(
            page.getByRole('button', { name: 'Lean sample', exact: true }),
          ).toBeDisabled();
        }
        await submit.scrollIntoViewIfNeeded();
        await page.screenshot({ path: info.outputPath('waiting.jpg'), type: 'jpeg' });
      } finally {
        allowScripts();
      }
      await expect(submit).toBeEnabled();
      await expect(input).toBeEnabled();
      await expect(page.getByText('Loading calculator…', { exact: true })).toBeHidden();
      const privacyChoice = page.getByRole('button', { name: 'Essential only', exact: true });
      if (await privacyChoice.isVisible()) await privacyChoice.click();
      await input.fill(tool.value);
      await submit.click();
      const result = page.locator('.tool-result');
      await expect(result).toContainText(tool.result);
      await expect(input).toHaveValue(tool.value);
      expect(new URL(page.url()).pathname).toBe(path);
      expect(new URL(page.url()).search).toBe('');
      await result.scrollIntoViewIfNeeded();
      await page.screenshot({ path: info.outputPath('result.jpg'), type: 'jpeg' });
    },
  );
}
