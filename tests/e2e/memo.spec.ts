import { expect, type Page, test } from '@playwright/test';

const viewport = (page: Page) => page.locator('.viewport');
const memos = (page: Page) => page.locator('.memo');
const input = (page: Page) => page.locator('.memo textarea');
const tool = (page: Page, name: string) =>
  page.locator('.pen-tools').getByRole('button', { name, exact: true });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.locator('#file-input').setInputFiles('tests/e2e/fixtures/demo.md');
  await expect(viewport(page)).toBeVisible();
});

async function write(page: Page, x: number, y: number, text: string) {
  await page.mouse.click(x, y);
  await expect(input(page)).toBeFocused();
  await page.keyboard.type(text);
  await page.keyboard.press('Escape');
  await expect(input(page)).toHaveCount(0);
}

// @verifies SPEC-POINT-028
test('ST-MEMO-01 T を押してクリックした所に文字を書き、打っている間はキーで発表を動かさない', async ({
  page,
}) => {
  await page.keyboard.press('t');
  await expect(viewport(page)).toHaveAttribute('data-pen', 'text');
  await page.mouse.click(400, 300);
  await expect(input(page)).toBeFocused();
  // o・s・w・スペース・矢印は、どれも発表のキーでもある
  await page.keyboard.type('sow l');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await page.keyboard.type('p');
  await expect(viewport(page)).toHaveAttribute('data-stop', '0');
  await expect(viewport(page)).toHaveAttribute('data-mode', 'scene');
  await expect(viewport(page)).toHaveAttribute('data-spotlight', '');

  // Esc は文字を終えるだけで、道具はそのまま
  await page.keyboard.press('Escape');
  await expect(input(page)).toHaveCount(0);
  await expect(memos(page)).toHaveText('sow \npl', { useInnerText: true });
  await expect(viewport(page)).toHaveAttribute('data-pen', 'text');
  const box = await memos(page).boundingBox();
  expect(Math.abs((box?.x ?? 0) - 400)).toBeLessThan(20);
  expect(Math.abs((box?.y ?? 0) - 300)).toBeLessThan(40);

  // 終えた後は、キーで発表を動かせる
  await page.keyboard.press('ArrowRight');
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
  await page.keyboard.press('Escape');
  await expect(viewport(page)).not.toHaveAttribute('data-pen');
});

// @verifies SPEC-POINT-028
test('ST-MEMO-02 書いた文字をクリックして直し、空にすると消え、どちらも元に戻せる', async ({
  page,
}) => {
  await page.keyboard.press('t');
  await write(page, 400, 300, 'first');
  await memos(page).click();
  await expect(input(page)).toHaveValue('first');
  await page.keyboard.press('End');
  await page.keyboard.type('!');
  // ほかの所をクリックしても終わり、そこに新しい文字は作らない
  await page.mouse.click(800, 500);
  await expect(input(page)).toHaveCount(0);
  await expect(memos(page)).toHaveText('first!');

  await memos(page).click();
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Delete');
  await page.keyboard.press('Escape');
  await expect(memos(page)).toHaveCount(0);
  await page.keyboard.press('z');
  await expect(memos(page)).toHaveText('first!');
  await page.keyboard.press('z');
  await expect(memos(page)).toHaveText('first');
  await page.keyboard.press('z');
  await expect(memos(page)).toHaveCount(0);

  // 何も打たなければ、何も残らない
  await page.mouse.click(400, 300);
  await expect(input(page)).toBeFocused();
  await page.mouse.click(800, 500);
  await expect(memos(page)).toHaveCount(0);
  await expect(tool(page, '元に戻す')).toBeDisabled();
});

// @verifies SPEC-POINT-029
test('ST-MEMO-03 色と大きさを選べ、打っている途中でも変えられる', async ({ page }) => {
  await page.keyboard.press('t');
  await write(page, 300, 200, 'A');
  await page.mouse.click(300, 350);
  await page.keyboard.type('A');
  await tool(page, '青').click();
  await tool(page, '大きい').click();
  // 欄を使っても、続けて打てる
  await page.keyboard.type('B');
  await page.keyboard.press('Escape');
  await expect(memos(page)).toHaveText(['A', 'AB']);
  const style = (i: number) =>
    memos(page)
      .nth(i)
      .evaluate((el) => {
        const { backgroundColor, fontSize } = getComputedStyle(el);
        return { backgroundColor, size: Number.parseFloat(fontSize) };
      });
  const [first, second] = [await style(0), await style(1)];
  expect(first.backgroundColor).toBe('rgb(229, 52, 43)');
  expect(second.backgroundColor).toBe('rgb(30, 111, 224)');
  expect(second.size).toBeGreaterThan(first.size * 1.3);
});

// @verifies SPEC-POINT-029
test('ST-MEMO-04 消しゴムと全部消すが文字にも効き、ズームしても書いた所に残る', async ({
  page,
}) => {
  await page.keyboard.press('t');
  await write(page, 400, 300, 'keep');
  await write(page, 700, 300, 'erase');
  const heading = page.locator('.page[data-current] h1');
  const gap = async () => {
    const [memo, text] = [await memos(page).first().boundingBox(), await heading.boundingBox()];
    if (!memo || !text) throw new Error('文字か見出しがない');
    return (memo.x - text.x) / text.width;
  };
  const before = await gap();
  await page.mouse.wheel(0, -200);
  await expect(viewport(page)).toHaveAttribute('data-free');
  await expect(viewport(page)).not.toHaveAttribute('data-moving');
  expect(await gap()).toBeCloseTo(before, 2);
  await page.keyboard.press('0');
  await expect(viewport(page)).not.toHaveAttribute('data-moving');

  await page.keyboard.press('x');
  await expect(viewport(page)).toHaveAttribute('data-pen', 'eraser');
  const box = await memos(page).last().boundingBox();
  if (!box) throw new Error('文字がない');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(memos(page)).toHaveText(['keep']);
  await tool(page, '全部消す').click();
  await expect(memos(page)).toHaveCount(0);
  await page.keyboard.press('z');
  await expect(memos(page)).toHaveCount(1);
});
