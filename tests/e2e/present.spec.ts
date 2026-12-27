import { expect, type Page, test } from '@playwright/test';

const fixtures = 'tests/e2e/fixtures';
const viewport = (page: Page) => page.locator('.viewport');
const currentHeading = (page: Page) => page.locator('.page[data-current] :is(h1,h2,h3)');
const settled = (page: Page) => expect(viewport(page)).not.toHaveAttribute('data-moving');
const zoom = (page: Page) =>
  page.locator('.world').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);

async function openDemo(page: Page) {
  await page.goto('/');
  await page.locator('#file-input').setInputFiles(`${fixtures}/demo.md`);
  await expect(viewport(page)).toBeVisible();
}

test('矢印キーで場面を順にたどり、いまの場面が画面に収まる', async ({ page }) => {
  await openDemo(page);
  await expect(currentHeading(page)).toHaveText('zoomd');
  for (const title of ['見出しが場面になる', '近づくと読める', '書いた順に進む', 'コードと表']) {
    await page.keyboard.press('ArrowRight');
    await expect(currentHeading(page)).toHaveText(title);
    await settled(page);
    await expect(page.locator('.page[data-current]')).toBeInViewport({ ratio: 0.99 });
  }
  await page.keyboard.press('ArrowLeft');
  await expect(currentHeading(page)).toHaveText('書いた順に進む');
});

test('場面の間を、途中の位置を通って滑らかに移る', async ({ page }) => {
  await openDemo(page);
  const transforms = await page.evaluate(async () => {
    const world = document.querySelector<HTMLElement>('.world');
    const seen = new Set<string>();
    dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    const view = document.querySelector<HTMLElement>('.viewport');
    while (view?.dataset.moving !== undefined) {
      seen.add(world?.style.transform ?? '');
      await new Promise(requestAnimationFrame);
    }
    return seen.size;
  });
  // コマ数はパソコンの混み具合で変わるので、途中の位置を通ったことだけを確かめる
  expect(transforms).toBeGreaterThanOrEqual(4);
});

test('同じ場面のほかのページは薄くし、全体の表示では元に戻す', async ({ page }) => {
  await openDemo(page);
  await page.keyboard.press('End');
  await expect(page.locator('.page[data-current]')).toContainText('書かなくても');
  await expect(page.locator('.page[data-dim]')).toContainText('長い内容');
  await page.keyboard.press('Escape');
  await expect(page.locator('.page[data-dim]')).toHaveCount(0);
});

test('最初と最後の場面では、それ以上動かない', async ({ page }) => {
  await openDemo(page);
  await page.keyboard.press('ArrowLeft');
  await expect(viewport(page)).toHaveAttribute('data-stop', '0');
  await page.keyboard.press('End');
  const last = (await viewport(page).getAttribute('data-stop')) ?? '';
  expect(Number(last)).toBeGreaterThan(5);
  await page.keyboard.press('ArrowRight');
  await expect(viewport(page)).toHaveAttribute('data-stop', last);
});

test('全体を表示し、場面をクリックするとそこへ移る', async ({ page }) => {
  await openDemo(page);
  await page.keyboard.press('ArrowRight');
  await settled(page);
  const near = await zoom(page);
  await page.keyboard.press('o');
  await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
  await settled(page);
  expect(await zoom(page)).toBeLessThan(near);
  for (const frame of await page.locator('.frame').all())
    await expect(frame).toBeInViewport({ ratio: 0.99 });
  await page.getByRole('heading', { name: 'Mermaid の図' }).click();
  await expect(viewport(page)).toHaveAttribute('data-mode', 'scene');
  await expect(currentHeading(page)).toHaveText('Mermaid の図');
});

test('Mermaid の図を描き、描けない図は理由とコードを見せる', async ({ page }) => {
  await page.goto('/');
  const text =
    '# 図\n\n```mermaid\nflowchart LR\n A[始め] --> B\n```\n\n```mermaid\nflowchart LR\n A[[[\n```\n';
  await page
    .locator('#file-input')
    .setInputFiles({ name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from(text) });
  await expect(page.locator('.diagram svg')).toHaveCount(1);
  await expect(page.locator('.diagram svg')).toContainText('始め');
  await expect(page.locator('.notice')).toContainText('Mermaid の図を描けません');
  await expect(page.locator('pre')).toContainText('A[[[');
});

test('フォルダを開くと、手元の画像を表示し、ない画像は知らせる', async ({ page }) => {
  await page.goto('/');
  await page.locator('#folder-input').setInputFiles(`${fixtures}/with-image`);
  const img = page.locator('.page img');
  await expect(img).toHaveCount(1);
  expect(await img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(320);
  await expect(page.locator('.notice')).toHaveText('画像が見つかりません: img/none.png');
});

test('書き出した HTML だけで、図も画像もそのまま発表できる', async ({ page, context }, info) => {
  const errors: string[] = [];
  await page.goto('/');
  const text =
    '# A </script>\n\n![図](img/図.png)\n\n## B\n\n```mermaid\nflowchart LR\n X --> Y\n```\n';
  const image = `${fixtures}/with-image/img/図.png`;
  await page.locator('#folder-input').evaluate((el) => el.removeAttribute('webkitdirectory'));
  await page.locator('#folder-input').evaluate((el) => el.setAttribute('multiple', ''));
  const { readFile } = await import('node:fs/promises');
  await page.locator('#folder-input').setInputFiles([
    { name: 'talk.md', mimeType: 'text/markdown', buffer: Buffer.from(text.replace('img/', '')) },
    { name: '図.png', mimeType: 'image/png', buffer: await readFile(image) },
  ]);
  await expect(viewport(page)).toBeVisible();
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'HTML に書き出す' }).click(),
  ]);
  expect(file.suggestedFilename()).toBe('talk.html');
  const path = info.outputPath('talk.html');
  await file.saveAs(path);

  const exported = await context.newPage();
  exported.on('pageerror', (error) => errors.push(error.message));
  await context.setOffline(true);
  await exported.goto(`file:///${path.replaceAll('\\', '/')}`);
  await expect(viewport(exported)).toBeVisible();
  await expect(exported.locator('.page img')).toHaveJSProperty('naturalWidth', 320);
  await expect(exported.locator('.diagram svg')).toContainText('X');
  await exported.keyboard.press('ArrowRight');
  await expect(currentHeading(exported)).toHaveText('B');
  expect(errors).toEqual([]);
});

test('Markdown の中のスクリプトは動かさない', async ({ page }) => {
  await page.goto('/');
  const text =
    '# A\n\n<img src="x:" onerror="window.hacked=1"><script>window.hacked=1</script>\n\n[x](javascript:alert(1))\n';
  await page
    .locator('#file-input')
    .setInputFiles({ name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from(text) });
  await expect(viewport(page)).toBeVisible();
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
  await expect(page.locator('.page a[href^="javascript"]')).toHaveCount(0);
});

test('複数の Markdown があれば選べ、なければ知らせる', async ({ page }) => {
  await page.goto('/');
  await page.locator('#folder-input').setInputFiles(fixtures);
  await page.getByRole('button', { name: /demo\.md$/ }).click();
  await expect(currentHeading(page)).toHaveText('zoomd');
  await page.getByRole('button', { name: '閉じる' }).click();
  await page.locator('#folder-input').setInputFiles(`${fixtures}/with-image/img`);
  await expect(page.getByRole('status')).toContainText('見つかりません');
});

test('最初の画面に、ファイルを外へ送らないことを示す', async ({ page }) => {
  await page.goto('/');
  const privacy = page.getByRole('region', { name: 'ファイルは、外へ送りません' });
  await expect(privacy).toBeVisible();
  await expect(privacy).toContainText('このブラウザの中だけ');
  await expect(privacy).toContainText('Web 上の画像');
});

test('文書を開いて書き出しても、外と通信せず、通信しようとしても止める', async ({
  page,
  baseURL,
}) => {
  const outside: string[] = [];
  const sent: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (/^https?:/.test(url) && !url.startsWith(`${baseURL}/`)) outside.push(url);
    if (request.method() !== 'GET') sent.push(url);
  });
  await openDemo(page);
  await expect(page.locator('.diagram svg')).toHaveCount(1);
  await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'HTML に書き出す' }).click(),
  ]);
  expect(outside).toEqual([]);
  expect(sent).toEqual([]);

  const blocked = await page.evaluate(() =>
    fetch('https://example.com/', { method: 'POST', body: 'x', mode: 'no-cors' }).then(
      () => false,
      () => true,
    ),
  );
  expect(blocked).toBe(true);
  expect(outside).toEqual([]);
});
