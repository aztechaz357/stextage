import { expect, type Page, test } from '@playwright/test';

const viewport = (page: Page) => page.locator('.viewport');
const settled = (page: Page) => expect(viewport(page)).not.toHaveAttribute('data-moving');
const camera = (page: Page) =>
  page.locator('.world').evaluate((el) => {
    const { a, e, f } = new DOMMatrix(getComputedStyle(el).transform);
    return { k: a, x: e, y: f };
  });

const text =
  '# 題名\n\n## 二番目\n\n長めの本文を書いておきます。\n\n[リンク](https://example.com/)\n\n## 三番目\n\n終わり\n';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page
    .locator('#file-input')
    .setInputFiles({ name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from(text) });
  await expect(viewport(page)).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await settled(page);
});

async function drag(page: Page, from: [number, number], to: [number, number]) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 5 });
  await page.mouse.up();
}

// @verifies SPEC-MOVE-007 SPEC-MOVE-009
test('ST-FREE-01 ドラッグした分だけ動き、→ で次の場面へ、← で元の大きさの場面へ戻る', async ({
  page,
}) => {
  const before = await camera(page);
  await drag(page, [600, 300], [700, 250]);
  await settled(page);
  const after = await camera(page);
  expect(after.x - before.x).toBeCloseTo(100, 0);
  expect(after.y - before.y).toBeCloseTo(-50, 0);
  expect(after.k).toBeCloseTo(before.k);

  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.page[data-current] h2')).toHaveText('三番目');
  await page.keyboard.press('ArrowLeft');
  await settled(page);
  expect(await camera(page)).toEqual(before);
});

// @verifies SPEC-MOVE-008
test('ST-FREE-02 ホイールで、マウスの位置を中心にズームする', async ({ page }) => {
  const before = await camera(page);
  await page.mouse.move(300, 200);
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -100);
  await expect.poll(async () => (await camera(page)).k).toBeGreaterThan(before.k * 1.5);
  await settled(page);
  const after = await camera(page);
  expect((300 - after.x) / after.k).toBeCloseTo((300 - before.x) / before.k, 0);
  expect((200 - after.y) / after.k).toBeCloseTo((200 - before.y) / before.k, 0);
  await page.mouse.wheel(0, 1000);
  await expect.poll(async () => (await camera(page)).k).toBeLessThan(after.k);
});

for (const back of ['Escape', '0']) {
  // @verifies SPEC-MOVE-008 SPEC-MOVE-009
  test(`ST-FREE-03 + と - でズームし、${back} でいまの場面に戻る`, async ({ page }) => {
    const before = await camera(page);
    await page.keyboard.press('+');
    await settled(page);
    expect((await camera(page)).k).toBeGreaterThan(before.k);
    await page.keyboard.press('-');
    await page.keyboard.press('-');
    await settled(page);
    expect((await camera(page)).k).toBeLessThan(before.k);
    await page.keyboard.press(back);
    await settled(page);
    expect(await camera(page)).toEqual(before);
    await expect(viewport(page)).toHaveAttribute('data-mode', 'scene');
  });
}

// @verifies SPEC-MOVE-009
test('ST-FREE-04 最初の場面で動かした後は ← で、最後の全体の表示で動かした後は → で、元の位置に戻る', async ({
  page,
}) => {
  for (const [edge, key] of [
    ['Home', 'ArrowLeft'],
    ['End', 'ArrowRight'],
  ] as const) {
    await page.keyboard.press(edge);
    if (edge === 'End') await page.keyboard.press(key);
    await settled(page);
    const before = await camera(page);
    await drag(page, [600, 300], [400, 300]);
    expect(await camera(page)).not.toEqual(before);
    await page.keyboard.press(key);
    await settled(page);
    expect(await camera(page)).toEqual(before);
  }
});

// @verifies SPEC-MOVE-007
test('ST-FREE-05 リンクはクリックで開き、リンクの上からドラッグしても開かない', async ({
  page,
  context,
}) => {
  await context.route('https://example.com/', (route) => route.fulfill({ body: 'ok' }));
  const box = await page.getByRole('link', { name: 'リンク' }).boundingBox();
  if (!box) throw new Error('リンクがない');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const before = await camera(page);
  await drag(page, [x, y], [x + 80, y]);
  expect((await camera(page)).x - before.x).toBeCloseTo(80, 0);
  expect(context.pages()).toHaveLength(1);
  const [opened] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('link', { name: 'リンク' }).click(),
  ]);
  expect(opened.url()).toBe('https://example.com/');

  await drag(page, [x, y], [x + 80, y]);
  await page.getByRole('link', { name: 'リンク' }).focus();
  await Promise.all([context.waitForEvent('page'), page.keyboard.press('Enter')]);
});

// @verifies SPEC-MOVE-011
test('ST-FREE-06 文字は、Shift を押しながらのドラッグで選べる', async ({ page }) => {
  const box = await page.getByText('長めの本文').boundingBox();
  if (!box) throw new Error('本文がない');
  const before = await camera(page);
  const y = box.y + box.height / 2;
  await drag(page, [box.x + 2, y], [box.x + 200, y]);
  expect(await page.evaluate(() => String(getSelection()))).toBe('');
  await page.keyboard.press('0');
  await settled(page);
  await page.keyboard.down('Shift');
  await drag(page, [box.x + 2, y], [box.x + 200, y]);
  await page.keyboard.up('Shift');
  expect(await page.evaluate(() => String(getSelection()))).toContain('長めの');
  expect(await camera(page)).toEqual(before);
});

// @verifies SPEC-MOVE-006 SPEC-MOVE-007 SPEC-MOVE-008
test('ST-FREE-07 全体の表示でもドラッグとズームができ、その後のクリックで場面へ移る', async ({
  page,
}) => {
  await page.keyboard.press('o');
  await settled(page);
  const box = await page.getByRole('heading', { name: '三番目' }).boundingBox();
  if (!box) throw new Error('見出しがない');
  await drag(page, [box.x + 5, box.y + 5], [box.x + 45, box.y + 35]);
  await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
  await page.getByRole('heading', { name: '三番目' }).click();
  await expect(viewport(page)).toHaveAttribute('data-mode', 'scene');
  await expect(page.locator('.page[data-current] h2')).toHaveText('三番目');
});
