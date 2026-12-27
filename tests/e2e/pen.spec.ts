import { pathToFileURL } from 'node:url';
import { expect, type Page, test } from '@playwright/test';

const viewport = (page: Page) => page.locator('.viewport');
const lines = (page: Page) => page.locator('.ink path');
const tool = (page: Page, name: string) =>
  page.locator('.pen-tools').getByRole('button', { name, exact: true });

async function open(page: Page) {
  await page.goto('/');
  await page.locator('#file-input').setInputFiles('tests/e2e/fixtures/demo.md');
  await expect(viewport(page)).toBeVisible();
}

async function drag(page: Page, from: [number, number], to: [number, number]) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 5 });
  await page.mouse.up();
}

const box = async (page: Page, index = 0) => {
  const found = await lines(page).nth(index).boundingBox();
  if (!found) throw new Error('線がない');
  return found;
};

// @verifies SPEC-POINT-022
test('ST-PEN-01 W で、ドラッグした所に線を引き、もう一度押すと移動に戻る', async ({ page }) => {
  await open(page);
  await page.keyboard.press('w');
  await drag(page, [300, 300], [500, 360]);
  await expect(lines(page)).toHaveCount(1);
  await expect(viewport(page)).not.toHaveAttribute('data-free');
  const { x, y, width, height } = await box(page);
  expect(Math.abs(x - 300)).toBeLessThan(8);
  expect(Math.abs(y - 300)).toBeLessThan(8);
  expect(Math.abs(x + width - 500)).toBeLessThan(8);
  expect(Math.abs(y + height - 360)).toBeLessThan(8);

  await page.keyboard.press('w');
  await drag(page, [300, 300], [400, 300]);
  await expect(viewport(page)).toHaveAttribute('data-free');
  await expect(lines(page)).toHaveCount(1);
});

// @verifies SPEC-POINT-022
test('ST-PEN-02 使っている間も → で場面を移れ、クリックでは移らず、Esc で終える', async ({
  page,
}) => {
  await open(page);
  await page.keyboard.press('w');
  await page.keyboard.press('ArrowRight');
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
  await page.keyboard.press('o');
  await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
  await expect(viewport(page)).not.toHaveAttribute('data-moving');
  await page.getByRole('heading', { name: 'コードと表' }).click();
  await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
  // クリックは、点になる
  await expect(lines(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(viewport(page)).not.toHaveAttribute('data-pen');
  await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
});

// @verifies SPEC-POINT-026
test('ST-PEN-03 場面を移ってもズームしても、書いた所に残る', async ({ page }) => {
  await open(page);
  await page.keyboard.press('ArrowRight');
  await expect(viewport(page)).not.toHaveAttribute('data-moving');
  await page.keyboard.press('w');
  await drag(page, [400, 300], [500, 300]);
  const heading = page.locator('.page[data-current] :is(h1, h2)');
  const gap = async () => {
    const [ink, text] = [await box(page), await heading.boundingBox()];
    if (!text) throw new Error('見出しがない');
    return { x: (ink.x - text.x) / text.width, w: ink.width / text.width };
  };
  const before = await gap();
  await page.mouse.move(400, 300);
  await page.mouse.wheel(0, -300);
  await expect(viewport(page)).toHaveAttribute('data-free');
  await expect(viewport(page)).not.toHaveAttribute('data-moving');
  const zoomed = await gap();
  expect(zoomed.x).toBeCloseTo(before.x, 2);
  expect(zoomed.w).toBeCloseTo(before.w, 2);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
  await expect(viewport(page)).not.toHaveAttribute('data-moving');
  expect((await gap()).x).toBeCloseTo(before.x, 2);
});

// @verifies SPEC-POINT-023
test('ST-PEN-04 ペンタブレットでは、筆圧で太さが変わる', async ({ page, context }) => {
  await open(page);
  await page.keyboard.press('w');
  const cdp = await context.newCDPSession(page);
  for (const [y, force] of [
    [250, 0.1],
    [350, 1],
  ] as const) {
    const send = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', x: number) =>
      cdp.send('Input.dispatchMouseEvent', {
        type,
        x,
        y,
        force,
        button: 'left',
        buttons: 1,
        pointerType: 'pen',
      });
    await send('mousePressed', 300);
    for (const x of [340, 380, 420]) await send('mouseMoved', x);
    await send('mouseReleased', 420);
  }
  await expect(lines(page)).toHaveCount(2);
  expect((await box(page, 1)).height).toBeGreaterThan((await box(page, 0)).height * 2);
});

// @verifies SPEC-POINT-024
test('ST-PEN-05 色と太さを変えられ、次に開いたときも覚えている', async ({ page }) => {
  await open(page);
  await page.keyboard.press('w');
  await expect(viewport(page)).toHaveAttribute('data-pen', 'red');
  await drag(page, [300, 200], [400, 200]);
  await page.keyboard.press('c');
  await expect(viewport(page)).toHaveAttribute('data-pen', 'blue');
  await tool(page, '緑').click();
  await tool(page, '太い').click();
  await expect(tool(page, '緑')).toHaveAttribute('aria-pressed', 'true');
  await expect(tool(page, '赤')).toHaveAttribute('aria-pressed', 'false');
  await drag(page, [300, 300], [400, 300]);
  await expect(lines(page)).toHaveCount(2);
  const fill = (i: number) =>
    lines(page)
      .nth(i)
      .evaluate((el) => getComputedStyle(el).fill);
  expect(await fill(0)).not.toBe(await fill(1));
  expect((await box(page, 1)).height).toBeGreaterThan((await box(page, 0)).height * 1.5);

  await open(page);
  await page.keyboard.press('w');
  await expect(viewport(page)).toHaveAttribute('data-pen', 'green');
  await expect(tool(page, '太い')).toHaveAttribute('aria-pressed', 'true');
  await expect(lines(page)).toHaveCount(0);
});

// @verifies SPEC-POINT-025
test('ST-PEN-06 消しゴムで触れた線を消し、消したことも元に戻せる', async ({ page }) => {
  await open(page);
  await page.keyboard.press('w');
  await drag(page, [300, 200], [500, 200]);
  await drag(page, [300, 300], [500, 300]);
  await page.keyboard.press('x');
  await expect(viewport(page)).toHaveAttribute('data-pen', 'eraser');
  await drag(page, [400, 260], [400, 340]);
  await expect(lines(page)).toHaveCount(1);
  expect((await box(page)).y).toBeLessThan(220);
  await page.keyboard.press('z');
  await expect(lines(page)).toHaveCount(2);
  await tool(page, '全部消す').click();
  await expect(lines(page)).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(lines(page)).toHaveCount(2);
  await tool(page, '元に戻す').click();
  await expect(lines(page)).toHaveCount(1);
  // 消しゴムをやめると、また書ける
  await page.keyboard.press('x');
  await drag(page, [300, 400], [500, 400]);
  await expect(lines(page)).toHaveCount(2);
});

// @verifies SPEC-POINT-022
test('ST-PEN-07 ボタンでも使え、レーザーとは同時に使わない', async ({ page }) => {
  await open(page);
  await page.keyboard.press('l');
  await page.mouse.move(500, 20);
  await page.locator('#pen').click();
  await expect(page.locator('#pen')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#laser')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.pen-tools')).toBeVisible();
  await page.mouse.move(400, 400);
  await expect(page.locator('#toolbar')).toHaveCSS('opacity', '0');
  await page.keyboard.press('l');
  await expect(page.locator('#pen')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.pen-tools')).toBeHidden();
});

// @verifies SPEC-POINT-027
test('ST-PEN-08 書き出した HTML でも書けるが、発表で書いたものは入れない', async ({
  page,
  context,
}, info) => {
  await open(page);
  await page.keyboard.press('w');
  await drag(page, [300, 300], [500, 300]);
  await expect(lines(page)).toHaveCount(1);
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('talk.html');
  await file.saveAs(path);
  const exported = await context.newPage();
  await exported.goto(pathToFileURL(path).href);
  await expect(viewport(exported)).toBeVisible();
  await expect(lines(exported)).toHaveCount(0);
  await exported.keyboard.press('w');
  await drag(exported, [300, 300], [500, 300]);
  await expect(lines(exported)).toHaveCount(1);
});
