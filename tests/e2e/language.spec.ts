import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';

const japanese = /[\u3040-\u30ff\u4e00-\u9fff]/;
/** 切り替えのリンクを除いた、画面の文 */
const visibleText = async (page: Page) =>
  (await page.locator('body').innerText()).replace(/English\s+日本語/, '');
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

    // @verifies SPEC-LANG-001 SPEC-LANG-003 SPEC-OPEN-004
    test('ST-LANG-01 画面・見本・知らせを、すべて英語で出す', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(
        page.getByRole('region', { name: 'Your files never leave your device' }),
      ).toBeVisible();
      expect(await visibleText(page)).not.toMatch(japanese);

      await page.getByRole('button', { name: 'See a demo' }).click();
      await expect(page.locator('.viewport')).toBeVisible();
      expect(await visibleText(page)).not.toMatch(japanese);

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

// @verifies SPEC-LANG-001 SPEC-LANG-003 SPEC-OPEN-005
test('ST-LANG-02 日本語のブラウザでは、画面も見本も日本語で出す', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await page.getByRole('button', { name: '見本を見る' }).click();
  await expect(page.locator('.page[data-current] p')).toContainText('広い 1 枚の面');
});

// @verifies SPEC-LANG-006
test('ST-LANG-03 表示する文書と、書き出した HTML には、文書の言語を付ける', async ({ page }) => {
  await page.goto('/');
  await upload(page, '# こんにちは');
  await expect(page.locator('.viewport')).toHaveAttribute('lang', 'ja');
  expect(await exported(page)).toContain('<html lang="ja">');
  await page.locator('#close').click();
  await upload(page, '---\nlang: fr\n---\n# Bonjour');
  await expect(page.locator('.viewport')).toHaveAttribute('lang', 'fr');
  expect(await exported(page)).toContain('<html lang="fr">');
});

// @verifies SPEC-LANG-002
test('ST-LANG-04 右上のリンクで言語を切り替え、次に開いたときも覚えている', async ({ page }) => {
  await page.goto('/');
  const nav = page.locator('#language');
  await expect(nav.getByRole('link', { name: '日本語' })).toHaveAttribute('aria-current', 'true');
  await nav.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL('/?lang=en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(nav.getByRole('link', { name: 'English' })).toHaveAttribute('aria-current', 'true');
  await expect(nav.getByRole('link', { name: '日本語' })).not.toHaveAttribute('aria-current');
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'See a demo' })).toBeVisible();
  await nav.getByRole('link', { name: '日本語' }).click();
  await expect(page.getByRole('button', { name: '見本を見る' })).toBeVisible();
});

// @verifies SPEC-LANG-001 SPEC-LANG-002
test('ST-LANG-05 URL で指定した言語で開き、その指定は次には残さない', async ({ page }) => {
  await page.goto('/?lang=en');
  await expect(page.getByRole('button', { name: 'See a demo' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('button', { name: '見本を見る' })).toBeVisible();
});

// @verifies SPEC-LANG-002
test('ST-LANG-06 発表中は、言語の切り替えを出さない', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#language')).toBeVisible();
  await page.getByRole('button', { name: '見本を見る' }).click();
  await expect(page.locator('.viewport')).toBeVisible();
  await expect(page.locator('#language')).toBeHidden();
});

// @verifies SPEC-LANG-002
test('ST-LANG-07 狭い画面でも、切り替えが題名に重ならない', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto('/');
  const nav = await page.locator('#language').boundingBox();
  const title = await page.getByRole('heading', { name: 'Stextage' }).boundingBox();
  if (!nav || !title) throw new Error('見つからない');
  expect(nav.y + nav.height).toBeLessThanOrEqual(title.y);
});
