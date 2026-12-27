import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';

const japanese = /[\u3040-\u30ff\u4e00-\u9fff]/;
const upload = (page: Page, text: string) =>
  page
    .locator('#file-input')
    .setInputFiles({ name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from(text) });

async function exported(page: Page): Promise<string> {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  return readFile(await file.path(), 'utf8');
}

for (const locale of ['en-US', 'fr-FR']) {
  test.describe(locale, () => {
    test.use({ locale });

    test('画面・見本・知らせを、すべて英語で出す', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(
        page.getByRole('region', { name: 'Your files never leave your device' }),
      ).toBeVisible();
      expect(await page.locator('body').innerText()).not.toMatch(japanese);

      await page.getByRole('button', { name: 'See a demo' }).click();
      await expect(page.locator('.viewport')).toBeVisible();
      expect(await page.locator('body').innerText()).not.toMatch(japanese);

      await page.getByRole('button', { name: 'Close' }).click();
      await upload(page, '# A\n\n![x](none.png)\n\n```mermaid\nflowchart LR\n A[[[\n```\n');
      await expect(page.locator('.notice')).toHaveText([
        'Image not found: none.png',
        /^Could not draw the Mermaid diagram: /,
      ]);
      await page.getByRole('button', { name: 'Close' }).click();
      await upload(page, '');
      await expect(page.getByRole('status')).toHaveText('This file has nothing to show.');
    });
  });
}

test('日本語のブラウザでは、画面も見本も日本語で出す', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await page.getByRole('button', { name: '見本を見る' }).click();
  await expect(page.locator('.page[data-current] p')).toContainText('広い 1 枚の面');
});

test('表示する文書と、書き出した HTML には、文書の言語を付ける', async ({ page }) => {
  await page.goto('/');
  await upload(page, '# こんにちは');
  await expect(page.locator('.viewport')).toHaveAttribute('lang', 'ja');
  expect(await exported(page)).toContain('<html lang="ja">');
  await page.locator('#close').click();
  await upload(page, '---\nlang: fr\n---\n# Bonjour');
  await expect(page.locator('.viewport')).toHaveAttribute('lang', 'fr');
  expect(await exported(page)).toContain('<html lang="fr">');
});
