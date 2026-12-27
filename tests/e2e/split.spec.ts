import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';

const LONG = 'tests/e2e/fixtures/long.md';
/** 1 画面に収まる高さ（player.ts の PAGE_HEIGHT） */
const FULL = 540;

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.locator('#file-input').setInputFiles(LONG);
  await expect(page.locator('.viewport')).toBeVisible();
});

/** 見出しがその題名の場面の、すべてのページ */
async function pagesOf(page: Page, title: string) {
  const first = page.locator('.page').filter({ has: page.locator('h2', { hasText: title }) });
  const scene = await first.getAttribute('data-scene');
  return page.locator(`.page[data-scene="${scene}"]`);
}

const heights = (pages: Awaited<ReturnType<typeof pagesOf>>) =>
  pages.evaluateAll((all) => all.map((each) => (each as HTMLElement).offsetHeight));

// @verifies SPEC-SCENE-011 SPEC-SCENE-012
test('ST-SPLIT-01 長い表を行の間で分け、見出しの行と列の幅をそろえる', async ({ page }) => {
  const pages = await pagesOf(page, 'Table');
  const all = await heights(pages);
  expect(all.length).toBeGreaterThan(2);
  expect(Math.max(...all)).toBeLessThanOrEqual(FULL);
  // 表の前後の文も、順番どおりに残る
  await expect(pages.first().locator('p')).toHaveText('Before the table.');
  await expect(pages.first().locator('tbody tr').first()).toBeVisible();
  await expect(pages.last().locator('p')).toHaveText('After the table.');
  const numbers = await pages.locator('tbody tr td:first-child').allTextContents();
  expect(numbers).toEqual(Array.from({ length: 30 }, (_, i) => String(i + 1)));
  const tables = await pages.locator('table').evaluateAll((found) =>
    found.map((table) => ({
      head: [...table.querySelectorAll('th')].map((th) => th.textContent),
      widths: [...table.querySelectorAll('th')].map((th) => (th as HTMLElement).offsetWidth),
    })),
  );
  expect(tables.length).toBeGreaterThan(2);
  for (const table of tables) expect(table).toEqual(tables[0]);
  expect(tables[0]?.head).toEqual(['No', 'Name', 'Note']);
});

// @verifies SPEC-SCENE-011 SPEC-SCENE-013
test('ST-SPLIT-02 長い一覧を項目の間で分け、番号を続ける', async ({ page }) => {
  const pages = await pagesOf(page, 'List');
  const all = await heights(pages);
  expect(all.length).toBeGreaterThan(1);
  expect(Math.max(...all)).toBeLessThanOrEqual(FULL);
  const items = await pages
    .locator('ol')
    .evaluateAll((lists) =>
      lists.flatMap((list) =>
        [...list.children].map((li, i) => [(list as HTMLOListElement).start + i, li.textContent]),
      ),
    );
  expect(items).toEqual(Array.from({ length: 30 }, (_, i) => [i + 3, `Step ${i + 3}`]));
});

// @verifies SPEC-SCENE-011 SPEC-SCENE-014
test('ST-SPLIT-03 長いコードを行の間で分け、色付けを保つ', async ({ page }) => {
  const pages = await pagesOf(page, 'Code');
  const all = await heights(pages);
  expect(all.length).toBeGreaterThan(1);
  expect(Math.max(...all)).toBeLessThanOrEqual(FULL);
  const parts = await pages.locator('pre > code').allTextContents();
  const [, source] = /```js\n([^`]*)```/.exec(await readFile(LONG, 'utf8')) ?? [];
  expect(parts.join('').trimEnd()).toBe(source?.trimEnd());
  // 行の途中では分けない。何行も続くコメントは、次のページでも同じ色にする
  for (const part of parts.slice(0, -1)) expect(part.endsWith('\n')).toBe(true);
  await expect(pages.nth(1).locator('.hljs-comment')).toContainText('line 20');
  await expect(pages.last().locator('.hljs-keyword')).toHaveText('const');
});

// @verifies SPEC-SCENE-011
test('ST-SPLIT-04 収まる表と一覧は分けず、分けた一覧も順に強調できる', async ({ page }) => {
  await expect(await pagesOf(page, 'Short')).toHaveCount(1);
  const viewport = page.locator('.viewport');
  await page.keyboard.press('s');
  const current = page.locator('[data-current] h2', { hasText: 'List' });
  for (let i = 0; i < 15 && !(await current.count()); i++) await page.keyboard.press('ArrowRight');
  await expect(current).toHaveCount(1);
  const stop = Number(await viewport.getAttribute('data-stop'));
  const count = await page.locator('[data-current] li').count();
  for (let i = 0; i < count; i++) await page.keyboard.press('ArrowRight');
  await expect(viewport).toHaveAttribute('data-stop', String(stop + 1));
  await expect(page.locator('[data-current] li:not([data-shade])')).toHaveText(`Step ${count + 3}`);
});
