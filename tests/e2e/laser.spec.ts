import { pathToFileURL } from 'node:url';
import { expect, type Page, test } from '@playwright/test';

const viewport = (page: Page) => page.locator('.viewport');

/** 光の点を描く面の、画面の上の (x, y) の色 */
const pixel = (page: Page, x: number, y: number) =>
  page.locator('canvas.laser').evaluate(
    (el, [px, py]) => {
      const canvas = el as HTMLCanvasElement;
      const scale = canvas.width / canvas.clientWidth;
      const context = canvas.getContext('2d') as CanvasRenderingContext2D;
      const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(px * scale, py * scale, 1, 1).data;
      return { r, g, b, a };
    },
    [x, y] as const,
  );
const alpha = async (page: Page, x: number, y: number) => (await pixel(page, x, y)).a;

async function open(page: Page) {
  await page.goto('/');
  await page.locator('#file-input').setInputFiles('tests/e2e/fixtures/demo.md');
  await expect(viewport(page)).toBeVisible();
}

// @verifies SPEC-POINT-001
test('ST-LASER-01 L で赤い点をマウスの位置に出し、もう一度押すと消す', async ({ page }) => {
  await open(page);
  await page.mouse.move(400, 300);
  await expect(viewport(page)).not.toHaveAttribute('data-laser');
  await page.keyboard.press('l');
  await expect(viewport(page)).toHaveAttribute('data-laser', 'red');
  await expect(viewport(page)).toHaveCSS('cursor', 'none');
  // 中心は白く光るので、少し外側の色を見る
  await expect.poll(() => alpha(page, 407, 300)).toBeGreaterThan(80);
  const { r, g, b } = await pixel(page, 407, 300);
  expect(r).toBeGreaterThan(g + 60);
  expect(r).toBeGreaterThan(b + 60);
  await page.keyboard.press('l');
  await expect(viewport(page)).not.toHaveAttribute('data-laser');
  await expect.poll(() => alpha(page, 400, 300)).toBe(0);
});

// @verifies SPEC-POINT-002
test('ST-LASER-02 動かすと軌跡が残り、少しすると点だけになる', async ({ page }) => {
  await open(page);
  await page.keyboard.press('l');
  await page.mouse.move(300, 300);
  await page.mouse.move(600, 300, { steps: 6 });
  await expect.poll(() => alpha(page, 560, 300), { intervals: [10] }).toBeGreaterThan(0);
  await expect.poll(() => alpha(page, 560, 300)).toBe(0);
  expect(await alpha(page, 600, 300)).toBeGreaterThan(80);
});

// @verifies SPEC-POINT-003
test('ST-LASER-03 C で色を変え、次に開いたときも覚えている', async ({ page }) => {
  await open(page);
  await page.keyboard.press('c');
  await page.keyboard.press('l');
  // 出していないときの C では変わらない
  await expect(viewport(page)).toHaveAttribute('data-laser', 'red');
  const seen = ['red'];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('c');
    seen.push((await viewport(page).getAttribute('data-laser')) ?? '');
  }
  expect(seen).toEqual(['red', 'green', 'blue', 'pink', 'red']);
  await page.keyboard.press('c');
  await open(page);
  await page.keyboard.press('l');
  await expect(viewport(page)).toHaveAttribute('data-laser', 'green');
  await page.mouse.move(400, 300);
  await expect.poll(() => alpha(page, 407, 300)).toBeGreaterThan(80);
  const { r, g } = await pixel(page, 407, 300);
  expect(g).toBeGreaterThan(r + 60);
});

// @verifies SPEC-POINT-004
test('ST-LASER-04 出したままでも、場面の移動・ドラッグ・全体の表示とクリックができる', async ({
  page,
}) => {
  await open(page);
  await page.keyboard.press('l');
  await page.keyboard.press('ArrowRight');
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
  await page.mouse.move(400, 300);
  await page.mouse.down();
  await page.mouse.move(500, 300, { steps: 4 });
  await page.mouse.up();
  await expect(viewport(page)).toHaveAttribute('data-free');
  await expect.poll(() => alpha(page, 507, 300)).toBeGreaterThan(80);
  await page.keyboard.press('o');
  await expect(viewport(page)).not.toHaveAttribute('data-moving');
  await page.getByRole('heading', { name: 'コードと表' }).click();
  await expect(page.locator('.page[data-current] h2')).toHaveText('コードと表');
  await expect(viewport(page)).toHaveAttribute('data-laser', 'red');
});

// @verifies SPEC-POINT-001 SPEC-POINT-004
test('ST-LASER-05 ボタンでも出せ、指している間は、上の端へ行くまで操作の欄を出さない', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('button', { name: 'レーザー' }).click();
  await expect(viewport(page)).toHaveAttribute('data-laser', 'red');
  await page.mouse.move(400, 400);
  await expect(page.locator('#toolbar')).toHaveCSS('opacity', '0');
  await page.mouse.move(500, 420);
  await expect(page.locator('#toolbar')).toHaveCSS('opacity', '0');
  await page.mouse.move(500, 20);
  await expect(page.locator('#toolbar')).toHaveCSS('opacity', '1');
});

// @verifies SPEC-EXPORT-002
test('ST-LASER-06 書き出した HTML でも使える', async ({ page, context }, info) => {
  await open(page);
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('talk.html');
  await file.saveAs(path);
  const exported = await context.newPage();
  await exported.goto(pathToFileURL(path).href);
  await expect(viewport(exported)).toBeVisible();
  await exported.mouse.move(400, 300);
  await exported.keyboard.press('l');
  await expect.poll(() => alpha(exported, 407, 300)).toBeGreaterThan(80);
});
