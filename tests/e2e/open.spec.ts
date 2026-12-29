import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, type Page, test } from '@playwright/test';

const viewport = (page: Page) => page.locator('.viewport');
const upload = (page: Page, text: string) =>
  page
    .locator('#file-input')
    .setInputFiles({ name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from(text) });

/** パソコンのファイルやフォルダを、本物のドロップと同じ形で画面に落とす */
async function drop(page: Page, path: string): Promise<void> {
  const client = await page.context().newCDPSession(page);
  const data = { items: [], files: [resolve(path)], dragOperationsMask: 1 };
  for (const type of ['dragEnter', 'dragOver', 'drop'] as const)
    await client.send('Input.dispatchDragEvent', { type, x: 300, y: 300, data });
}

// @verifies SPEC-OPEN-002
test('ST-OPEN-02 ファイルやフォルダをドロップすると開く', async ({ page }) => {
  await page.goto('/');
  await drop(page, 'tests/e2e/fixtures/demo.md');
  await expect(page.locator('.page[data-current] h1')).toHaveText('Stextage');
  await drop(page, 'tests/e2e/fixtures/with-image');
  await expect(page.locator('.page img')).toHaveJSProperty('naturalWidth', 320);
});

// @verifies SPEC-CONTENT-003 SPEC-CONTENT-004
test('ST-CONTENT-04 コードに色を付け、リンクは新しいタブで開く', async ({ page }) => {
  await page.goto('/');
  await upload(page, '# A\n\n```ts\nconst a = 1;\n```\n\n[x](https://example.com/)\n');
  await expect(page.locator('.hljs-keyword')).toHaveText('const');
  await expect(page.locator('.page a')).toHaveAttribute('target', '_blank');
});

// @verifies SPEC-MOVE-005
test('ST-MOVE-06 動きを減らす設定では、すぐに切り替える', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await upload(page, '# A\n\n## B\n');
  await expect(viewport(page)).toBeVisible();
  const [before, after, moving] = await page.evaluate(() => {
    const world = document.querySelector<HTMLElement>('.world');
    const first = world?.style.transform;
    dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    const isMoving = document.querySelector('.viewport')?.hasAttribute('data-moving');
    return [first, world?.style.transform, isMoving];
  });
  expect(after).not.toBe(before);
  expect(moving).toBe(false);
});

// @verifies SPEC-MOVE-012
test('ST-MOVE-07 F で全画面にし、もう一度押すと戻す', async ({ page }) => {
  await page.goto('/');
  await upload(page, '# A\n');
  await expect(viewport(page)).toBeVisible();
  const full = () => page.evaluate(() => document.fullscreenElement !== null);
  await page.keyboard.press('f');
  await expect.poll(full).toBe(true);
  await page.keyboard.press('f');
  await expect.poll(full).toBe(false);
});

// @verifies SPEC-MOVE-013
test('ST-MOVE-08 マウスが止まるとボタンを隠し、動かすとまた出す', async ({ page }) => {
  await page.goto('/');
  await upload(page, '# A\n');
  const toolbar = page.locator('#toolbar');
  await page.mouse.move(200, 200);
  await expect(toolbar).toHaveCSS('opacity', '1');
  await expect(toolbar).toHaveCSS('opacity', '0');
  await page.mouse.move(220, 200);
  await expect(toolbar).toHaveCSS('opacity', '1');
});

// @verifies SPEC-LANG-004 SPEC-ARCH-006
test('ST-DOCS-01 最初の画面から、同じ言語の文書へ進める', async ({ page }) => {
  await page.goto('/?lang=ja');
  await expect(page.getByRole('link', { name: '文書' })).toHaveAttribute(
    'href',
    'docs/ja/index.html',
  );
  await page.goto('/?lang=en');
  await expect(page.getByRole('link', { name: 'Documents' })).toHaveAttribute(
    'href',
    'docs/index.html',
  );
});

// @verifies SPEC-OPEN-006
test('ST-OPEN-03 タブと最初の画面にロゴを出し、書き出した HTML にも入れる', async ({ page }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="icon"]').evaluate((el: HTMLLinkElement) => el.href);
  expect((await page.request.get(href)).headers()['content-type']).toContain('image/svg+xml');
  const logo = page.locator('#logo');
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await upload(page, '# A\n');
  await expect(viewport(page)).toBeVisible();
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  expect(await readFile(await file.path(), 'utf8')).toMatch(
    /<link rel="icon" href="data:image\/svg\+xml[^"]{100,}"/,
  );
});

// @verifies SPEC-OPEN-007
test('ST-OPEN-04 応用の見本を、ボタンと URL で開いて遊べる', async ({ page }) => {
  const heading = page.locator('.page[data-current] :is(h1, h2)');
  for (const [lang, name, title, wrong] of [
    ['ja', '応用の見本: 選んで進む', '行列を消せ！', '列が短くならない！'],
    ['en', 'Advanced demo: play by choosing', 'Beat the queue!', 'The queue is just as long!'],
  ] as const) {
    await page.goto(`/?lang=${lang}`);
    await page.getByRole('button', { name }).click();
    await expect(heading).toHaveText(title);
    await page.goto(`/?lang=${lang}&demo=game`);
    await expect(heading).toHaveText(title);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('1');
    await expect(heading).toHaveText(wrong);
    await expect(viewport(page)).toHaveAttribute('data-kind', 'alert');
    const extraPages = page.locator('.page:not([data-page="0"])');
    await expect(extraPages).toHaveCount(0);
    await page.locator('.presentation-mode').click();
    await expect(heading).toHaveText(title);
    await expect(extraPages).toHaveCount(0);
  }
});
