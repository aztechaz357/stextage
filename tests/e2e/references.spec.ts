import { expect, type Page, test } from '@playwright/test';

const TEXT = `# 論文

本文[^1]と文献 [2]、[1-2]。

[^1]: 脚注の **中身** と $x^2$[^2]。
[^2]: 中の脚注。<img src="x" onerror="document.title = 'BAD'">

## 次の場面

文

## 参考文献

1. Alpha の本
2. Beta の本 <https://example.com/>
`;
const card = (page: Page) => page.locator('.reference-card');
const mark = (page: Page, name: string) =>
  page.locator('.page').getByRole('button', { name, exact: true });
const settled = (page: Page) =>
  expect(page.locator('.viewport')).not.toHaveAttribute('data-moving');

async function open(page: Page): Promise<void> {
  await page.goto('/');
  await page
    .locator('#file-input')
    .setInputFiles({ name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from(TEXT) });
  await expect(page.locator('.viewport')).toBeVisible();
  await settled(page);
}

// @verifies SPEC-CONTENT-010 SPEC-CONTENT-011 SPEC-CONTENT-012
test('ST-REF-01 番号をクリックすると、脚注と文献を場面を変えずに見せる', async ({ page }) => {
  await open(page);
  await expect(page.locator('.page').filter({ hasText: '脚注の' })).toHaveCount(0);
  await mark(page, '1').click();
  await expect(card(page)).toContainText('脚注の 中身');
  await expect(card(page).locator('math')).toBeVisible();
  await expect(card(page)).toBeInViewport({ ratio: 1 });
  // 脚注の中の番号は、中身を入れ替える
  await card(page).getByRole('button', { name: '2' }).click();
  await expect(card(page)).toContainText('中の脚注');
  await expect(page).not.toHaveTitle('BAD');

  await mark(page, '2').click();
  await expect(card(page)).toContainText('[2]Beta の本');
  await expect(card(page).locator('a')).toHaveAttribute('target', '_blank');
  await mark(page, '1-2').click();
  await expect(card(page).locator('b')).toHaveText(['[1]', '[2]']);
  await expect(page.locator('.viewport')).toHaveAttribute('data-stop', '0');
  await expect(page.locator('.viewport')).toHaveAttribute('data-mode', 'scene');
});

// @verifies SPEC-CONTENT-012
test('ST-REF-02 Esc・ほかの所のクリック・移動で閉じ、札の上では発表を動かさない', async ({
  page,
}) => {
  await open(page);
  const viewport = page.locator('.viewport');
  await mark(page, '2').click();
  await page.keyboard.press('Escape');
  await expect(card(page)).toBeHidden();
  await expect(viewport).toHaveAttribute('data-mode', 'scene');

  await mark(page, '2').click();
  await card(page).hover();
  await page.mouse.wheel(0, 200);
  await card(page).locator('b').click();
  await expect(card(page)).toBeVisible();
  await expect(viewport).not.toHaveAttribute('data-free');

  await page.locator('.page h1').click();
  await expect(card(page)).toBeHidden();
  await mark(page, '2').click();
  await expect(card(page)).toBeVisible();
  await mark(page, '2').click();
  await expect(card(page)).toBeHidden();

  // キーボードでも開け、→ で閉じて次へ進む
  await mark(page, '2').focus();
  await page.keyboard.press('Enter');
  await expect(card(page)).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(card(page)).toBeHidden();
  await expect(viewport).toHaveAttribute('data-stop', '1');
});

// @verifies SPEC-CONTENT-012 SPEC-MOVE-006
test('ST-REF-03 全体の表示では、番号の上のクリックでも、その場面へ移る', async ({ page }) => {
  await open(page);
  await page.keyboard.press('End');
  await page.keyboard.press('o');
  await settled(page);
  const at = await mark(page, '2').boundingBox();
  await page.mouse.click((at?.x ?? 0) + 1, (at?.y ?? 0) + 1);
  await expect(page.locator('.viewport')).toHaveAttribute('data-mode', 'scene');
  await expect(page.locator('.viewport')).toHaveAttribute('data-stop', '0');
  await expect(card(page)).toBeHidden();
});

// @verifies SPEC-CONTENT-012 SPEC-EXPORT-001
test('ST-REF-04 書き出した HTML でも、番号で中身を見られる', async ({ page }, info) => {
  await open(page);
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('talk.html');
  await file.saveAs(path);
  await page.goto(`file:///${path.replaceAll('\\', '/')}`);
  await mark(page, '1').click();
  await expect(card(page)).toContainText('脚注の 中身');
  await expect(card(page)).toHaveCSS('position', 'absolute');
});
