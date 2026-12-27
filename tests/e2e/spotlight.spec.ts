import { pathToFileURL } from 'node:url';
import { expect, type Page, test } from '@playwright/test';

const viewport = (page: Page) => page.locator('.viewport');
const text = `# 題名

一つだけの段落

## 項目

はじめの段落

- りんご
  - 赤い
- みかん

1. 手順

## 次

ここは次

---

二ページ目

終わり
`;

/** いまのページで、濃く見えているもの（見出しと、強調の単位）の文 */
const lit = (page: Page) =>
  page
    .locator('.page[data-current]')
    .locator('> h1, > h2, > p, > ul > li, > ol > li')
    .evaluateAll((els) =>
      els
        .filter((el) => !el.closest('[data-shade]'))
        .map((el) => el.textContent?.trim().split('\n')[0]),
    );

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page
    .locator('#file-input')
    .setInputFiles({ name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from(text) });
  await expect(viewport(page)).toBeVisible();
});

const everything = ['項目', 'はじめの段落', 'りんご', 'みかん', '手順'];

// @verifies SPEC-POINT-005
test('ST-SPOT-01 S を押すまでは、これまでどおり場面ごとに進む', async ({ page }) => {
  await page.keyboard.press('ArrowRight');
  expect(await lit(page)).toEqual(everything);
  await page.keyboard.press('ArrowRight');
  expect(await lit(page)).toEqual(['次', 'ここは次']);
});

// @verifies SPEC-POINT-006 SPEC-POINT-007
test('ST-SPOT-02 → で項目を順に強調し、終わると次の場面へ移る。← で逆にたどる', async ({
  page,
}) => {
  await page.keyboard.press('s');
  // 1 つしかなければ、薄くするものはない
  expect(await lit(page)).toEqual(['題名', '一つだけの段落']);
  const order = [
    ['項目', 'はじめの段落'],
    ['項目', 'りんご'],
    ['項目', 'みかん'],
    ['項目', '手順'],
    ['次', 'ここは次'],
    ['二ページ目'],
    ['終わり'],
  ];
  for (const expected of order) {
    await page.keyboard.press('ArrowRight');
    expect(await lit(page)).toEqual(expected);
  }
  // 最後の項目の次は、全体の表示。戻ると、最後の項目から
  await page.keyboard.press('ArrowRight');
  await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
  for (const expected of order.toReversed()) {
    await page.keyboard.press('ArrowLeft');
    expect(await lit(page)).toEqual(expected);
  }
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(viewport(page)).toHaveAttribute('data-stop', '0');
});

// @verifies SPEC-POINT-007
test('ST-SPOT-03 薄くした所は、実際に薄く見える', async ({ page }) => {
  await page.keyboard.press('s');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('li', { hasText: 'みかん' })).toHaveCSS('opacity', '0.2');
  await expect(page.locator('p', { hasText: 'はじめの段落' })).toHaveCSS('opacity', '1');
});

// @verifies SPEC-POINT-005 SPEC-POINT-008
test('ST-SPOT-04 もう一度 S を押す、全体を表示する、自由に動かす、のどれでも、すべて濃く戻る', async ({
  page,
}) => {
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('s');
  await page.keyboard.press('ArrowRight');
  expect(await lit(page)).toEqual(['項目', 'りんご']);
  await page.keyboard.press('o');
  await expect(page.locator('[data-shade]')).toHaveCount(0);
  await page.keyboard.press('o');
  expect(await lit(page)).toEqual(['項目', 'りんご']);
  await page.keyboard.press('+');
  await expect(page.locator('[data-shade]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  expect(await lit(page)).toEqual(['項目', 'りんご']);
  await page.keyboard.press('s');
  expect(await lit(page)).toEqual(everything);
});

// @verifies SPEC-POINT-005 SPEC-EXPORT-002 SPEC-EXPORT-003
test('ST-SPOT-05 ボタンでも切り替えられ、書き出した HTML でも最初から使える', async ({
  page,
  context,
}, info) => {
  await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: '強調', exact: true }).click();
  expect(await lit(page)).toEqual(['項目', 'はじめの段落']);
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('talk.html');
  await file.saveAs(path);
  const exported = await context.newPage();
  await exported.goto(pathToFileURL(path).href);
  await expect(viewport(exported)).toBeVisible();
  await exported.keyboard.press('ArrowRight');
  await exported.keyboard.press('ArrowRight');
  expect(await lit(exported)).toEqual(['項目', 'りんご']);
  await exported.keyboard.press('s');
  expect(await lit(exported)).toEqual(everything);
});
