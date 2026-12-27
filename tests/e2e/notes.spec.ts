import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';

const source = `# 題名

<!-- note: あいさつをする
二行目 -->
<!-- TODO: 直す -->

はじめ

## 次の話

<!-- note: <b>例</b>を出す -->

本文

## 最後

終わり
`;
const viewport = (page: Page) => page.locator('.viewport');

async function openNotes(page: Page): Promise<Page> {
  const [notes] = await Promise.all([page.waitForEvent('popup'), page.keyboard.press('p')]);
  return notes;
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page
    .locator('#file-input')
    .setInputFiles({ name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from(source) });
  await expect(viewport(page)).toBeVisible();
});

// @verifies SPEC-POINT-010
test('ST-NOTE-01 P で別の窓に、いまのノートと次の場面を出し、発表に合わせて変える', async ({
  page,
}) => {
  const notes = await openNotes(page);
  await expect(notes).toHaveTitle('発表者ノート - Stextage');
  await expect(notes.locator('#note')).toHaveText('あいさつをする\n二行目');
  await expect(notes.locator('#now')).toHaveText('題名');
  await expect(notes.locator('#next-title')).toHaveText('次の話');
  await expect(notes.locator('#count')).toHaveText('1 / 3');
  await expect(notes.locator('#elapsed')).toHaveText('0:01');

  await page.keyboard.press('ArrowRight');
  // 書いた文字のまま出し、HTML としては扱わない
  await expect(notes.locator('#note')).toHaveText('<b>例</b>を出す');
  await page.keyboard.press('ArrowRight');
  await expect(notes.locator('#note')).toHaveText('この場面のノートはありません。');
  await expect(notes.locator('#next-title')).toHaveText('最後の場面です');
});

// @verifies SPEC-POINT-011
test('ST-NOTE-02 ノートの窓のキーとボタンでも、発表を進められる', async ({ page }) => {
  const notes = await openNotes(page);
  await notes.keyboard.press('ArrowRight');
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
  await notes.getByRole('button', { name: '次へ' }).click();
  await expect(viewport(page)).toHaveAttribute('data-stop', '2');
  await notes.getByRole('button', { name: '前へ' }).click();
  // ボタンを押した後のスペースも、1 つだけ進む
  await notes.keyboard.press(' ');
  await expect(viewport(page)).toHaveAttribute('data-stop', '2');
  await notes.keyboard.press('o');
  await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
});

// @verifies SPEC-POINT-009 SPEC-POINT-012
test('ST-NOTE-03 聞く人の画面と、書き出した HTML には、ノートを入れない', async ({ page }) => {
  expect(await page.content()).not.toMatch(/あいさつ|例|TODO/);
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const html = await readFile(await file.path(), 'utf8');
  expect(html).toContain('はじめ');
  expect(html).not.toMatch(/あいさつ|<b>例|TODO/);
});

// @verifies SPEC-POINT-010
test('ST-NOTE-04 発表を閉じるとノートの窓も閉じ、ボタンで開き直せる', async ({ page }) => {
  const first = await openNotes(page);
  await Promise.all([first.waitForEvent('close'), page.locator('#close').click()]);
  await page.getByRole('button', { name: '見本を見る' }).click();
  await expect(viewport(page)).toBeVisible();
  const [second] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByRole('button', { name: 'ノート' }).click(),
  ]);
  await expect(second.locator('#now')).toHaveText('Stextage');
  await expect(second.locator('#note')).not.toHaveText('この場面のノートはありません。');
});

// @verifies SPEC-POINT-013
test('ST-NOTE-05 ノートの文字の大きさを変え、次に開いたときも覚えている', async ({ page }) => {
  const size = (notes: Page) =>
    notes.locator('#note').evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
  const notes = await openNotes(page);
  const before = await size(notes);
  await notes.getByRole('button', { name: '文字を大きく' }).click();
  const after = await size(notes);
  expect(after).toBeGreaterThan(before);
  await Promise.all([notes.waitForEvent('close'), page.keyboard.press('p')]);
  expect(await size(await openNotes(page))).toBe(after);
});

// @verifies SPEC-OPEN-006
test('ST-NOTE-06 ノートの窓にも、ロゴを出す', async ({ page }) => {
  const notes = await openNotes(page);
  const width = await notes
    .locator('link[rel="icon"]')
    .evaluate(async ({ href }: HTMLLinkElement) => {
      const image = new Image();
      image.src = href;
      await image.decode();
      return image.naturalWidth;
    });
  expect(width).toBeGreaterThan(0);
});
