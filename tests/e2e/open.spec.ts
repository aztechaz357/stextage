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
    ['ja', '遊ぶ 行列を消せ！', '行列を消せ！', '列が短くならない！'],
    ['en', 'Play Beat the queue!', 'Beat the queue!', 'The queue is just as long!'],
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

/** 一覧にある見本と、開いたときの題名 */
const samples = [
  { kind: 'game', ja: '行列を消せ！', en: 'Beat the queue!' },
  { kind: 'next', ja: '行列', en: 'The queue' },
  { kind: 'game-state', ja: 'サンドイッチ店', en: 'Sandwich shop' },
  { kind: 'five-questions', ja: '練習', en: 'Practice' },
] as const;

// @verifies SPEC-OPEN-008
test('ST-OPEN-05 見本を一覧から選んで遊び、閉じて戻り、元の Markdown へ進める', async ({
  page,
}) => {
  for (const lang of ['ja', 'en'] as const) {
    await page.goto(`/?lang=${lang}`);
    const cards = page.locator('#samples li');
    await expect(cards).toHaveCount(samples.length);
    for (const [i, sample] of samples.entries()) {
      const card = cards.nth(i);
      const href = await card.getByRole('link').getAttribute('href');
      const file = `${sample.kind}${lang === 'ja' ? '.ja' : ''}.md`;
      expect(href).toBe(
        `https://github.com/aztechaz357/stextage/blob/main/examples/${file}?plain=1`,
      );
      // リンク先のファイルが、いま遊ぶ見本と同じものか
      expect(await readFile(`examples/${file}`, 'utf8')).toContain(`# ${sample[lang]}`);
      await card.getByRole('button').click();
      await expect(page.locator('.page[data-current] h1')).toHaveText(sample[lang]);
      await expect(page.locator('.presentation-mode')).toBeVisible();
      await page.locator('#close').click();
      await expect(card).toBeVisible();
    }
  }
});

// @verifies SPEC-OPEN-009
test('ST-OPEN-06 見本ごとの URL ですぐに開き、ない名前なら最初の画面を出す', async ({ page }) => {
  for (const lang of ['ja', 'en'] as const)
    for (const sample of samples) {
      await page.goto(`/?lang=${lang}&demo=${sample.kind}`);
      await expect(page.locator('.page[data-current] h1')).toHaveText(sample[lang]);
    }
  for (const name of ['unknown', 'toString']) {
    await page.goto(`/?lang=ja&demo=${name}`);
    await expect(page.locator('#samples')).toBeVisible();
    await expect(viewport(page)).toHaveCount(0);
  }
});

// @verifies SPEC-OPEN-008
test('ST-OPEN-07 見本の一覧を、キーボードでも、スマートフォンの幅でも使える', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const lang of ['ja', 'en'] as const) {
    await page.goto(`/?lang=${lang}`);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    // 「見本を見る」の次は、一覧の遊ぶボタンと原稿へのリンクに順に移る
    await page.locator('#open-demo').focus();
    for (const { kind } of samples.slice(0, 2)) {
      await page.keyboard.press('Tab');
      await expect(page.locator(`[data-play="${kind}"]`)).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator(`[data-source="${kind}"]`)).toBeFocused();
    }
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Enter');
    await expect(page.locator('.page[data-current] h1')).toHaveText(samples[1][lang]);
  }
});
