import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, id: string) => page.locator(`#${id}`);

async function open(page: Page) {
  await page.locator('#file-input').setInputFiles('tests/e2e/fixtures/demo.md');
  await expect(page.locator('.viewport')).toBeVisible();
}

// @verifies SPEC-MOVE-014
test('ST-MOVE-09 使っている機能のボタンだけを塗りつぶし、キーで切り替えても、開き直しても合わせる', async ({
  page,
}) => {
  await page.goto('/');
  await open(page);
  const pressed = page.locator('#toolbar [aria-pressed="true"]');
  await expect(pressed).toHaveCount(0);

  for (const [id, key] of [
    ['overview', 'o'],
    ['spotlight', 's'],
    ['diagram-spotlight', 'd'],
    ['laser', 'l'],
    ['pen', 'w'],
    ['notes', 'p'],
    ['fullscreen', 'f'],
  ] as const) {
    await page.keyboard.press(key);
    await expect(pressed).toHaveCount(1);
    await expect(button(page, id)).toHaveAttribute('aria-pressed', 'true');
    await expect(button(page, id)).toHaveCSS('background-color', 'rgb(18, 69, 74)');
    // ノートの窓を開くと、前に出るのはそちらになる
    await page.bringToFront();
    await button(page, id).click();
    await expect(pressed).toHaveCount(0);
  }

  // 全体の表示は、場面へ移っても終わる
  await button(page, 'overview').click();
  await expect(button(page, 'overview')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(pressed).toHaveCount(0);

  await button(page, 'laser').click();
  await button(page, 'spotlight').click();
  await expect(pressed).toHaveCount(2);
  await button(page, 'close').click();
  await open(page);
  await expect(pressed).toHaveCount(0);
});
