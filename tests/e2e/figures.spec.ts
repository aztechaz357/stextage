import { expect, type Page, test } from '@playwright/test';

const SVG = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="150"><rect width="300" height="150" fill="teal"/></svg>',
)}`;
const TEXT = `# 図表

![図](${SVG})

| 値 | 意味 |
| --- | --- |
| 1 | [リンク](https://example.com/) |

## 流れ

\`\`\`mermaid
flowchart TD
  A[始め] --> B[途中] --> C[終わり]
\`\`\`
`;
const viewport = (page: Page) => page.locator('.viewport');
const zoomed = (page: Page) => page.locator('[data-zoomed]');
const settled = (page: Page) => expect(viewport(page)).not.toHaveAttribute('data-moving');
const transform = (page: Page) =>
  page.locator('.world').evaluate((el) => (el as HTMLElement).style.transform);
const image = (page: Page) => page.locator('.page img');
const table = (page: Page) => page.locator('.page table');
const diagram = (page: Page) => page.locator('.page .diagram');

async function open(page: Page): Promise<void> {
  await page.goto('/');
  await page
    .locator('#file-input')
    .setInputFiles({ name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from(TEXT) });
  await expect(viewport(page)).toBeVisible();
  await settled(page);
}

// @verifies SPEC-CONTENT-014
test('ST-FIGURE-01 画像と表をクリックすると寄り、もう一度で元の場面に戻る', async ({ page }) => {
  await open(page);
  const before = await transform(page);
  for (const figure of [image(page), table(page)]) {
    const small = (await figure.boundingBox())?.width ?? 0;
    await figure.click({ position: { x: 5, y: 5 } });
    await expect(zoomed(page)).toHaveCount(1);
    await settled(page);
    expect((await figure.boundingBox())?.width).toBeGreaterThan(small * 1.5);
    await expect(figure).toBeInViewport({ ratio: 0.99 });
    await figure.click({ position: { x: 5, y: 5 } });
    await expect(zoomed(page)).toHaveCount(0);
    await settled(page);
    expect(await transform(page)).toBe(before);
    await expect(viewport(page)).toHaveAttribute('data-stop', '0');
  }
});

// @verifies SPEC-CONTENT-014
test('ST-FIGURE-02 寄っている間も、ドラッグ・画面の大きさの変更・Esc・矢印キーが効く', async ({
  page,
}) => {
  await open(page);
  const before = await transform(page);
  await image(page).click();
  await settled(page);
  await page.setViewportSize({ width: 600, height: 700 });
  await expect(image(page)).toBeInViewport({ ratio: 0.99 });
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(image(page)).toBeInViewport({ ratio: 0.99 });

  // ドラッグの終わりのクリックでは戻らず、クリックで戻る
  await page.mouse.move(640, 360);
  await page.mouse.down();
  await page.mouse.move(700, 380, { steps: 4 });
  await page.mouse.up();
  await expect(zoomed(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(zoomed(page)).toHaveCount(0);
  await settled(page);
  expect(await transform(page)).toBe(before);

  await image(page).click();
  await page.keyboard.press('ArrowRight');
  await expect(zoomed(page)).toHaveCount(0);
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
});

// @verifies SPEC-CONTENT-014 SPEC-CONTENT-015
test('ST-FIGURE-03 図に寄る。図の強調・ペン・リンクのクリックでは寄らない', async ({
  page,
  context,
}) => {
  await context.route('https://example.com/', (route) => route.fulfill({ body: '' }));
  await open(page);
  await table(page).getByRole('link').click();
  await expect(zoomed(page)).toHaveCount(0);
  await page.bringToFront();
  await page.keyboard.press('w');
  await image(page).click();
  await expect(zoomed(page)).toHaveCount(0);
  await page.keyboard.press('w');

  await page.keyboard.press('ArrowRight');
  await settled(page);
  const height = (await diagram(page).locator('svg').boundingBox())?.height ?? 0;
  await diagram(page).click();
  await expect(zoomed(page)).toHaveCount(1);
  await settled(page);
  expect((await diagram(page).locator('svg').boundingBox())?.height).toBeGreaterThan(height * 1.1);
  await diagram(page).click();
  await expect(zoomed(page)).toHaveCount(0);
  await settled(page);

  await page.keyboard.press('d');
  await diagram(page).locator('.node').nth(1).click();
  await expect(zoomed(page)).toHaveCount(0);
  await expect(diagram(page).locator('.node').nth(0)).toHaveAttribute('data-shade');
});

// @verifies SPEC-CONTENT-014
test('ST-FIGURE-04 書き出した HTML でも、図表に寄れる', async ({ page }, info) => {
  await open(page);
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('talk.html');
  await file.saveAs(path);
  await page.goto(`file:///${path.replaceAll('\\', '/')}`);
  await image(page).click();
  await expect(zoomed(page)).toHaveCount(1);
  await settled(page);
  await image(page).click();
  await expect(zoomed(page)).toHaveCount(0);
});
