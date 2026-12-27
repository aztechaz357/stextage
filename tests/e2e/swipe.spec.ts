import { expect, type Page, test } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

const viewport = (page: Page) => page.locator('.viewport');
const settled = (page: Page) => expect(viewport(page)).not.toHaveAttribute('data-moving');
const transform = (page: Page) =>
  page.locator('.world').evaluate((el) => getComputedStyle(el).transform);

async function open(page: Page) {
  await page.goto('/');
  await page.locator('#file-input').setInputFiles({
    name: 'a.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from('# 題名\n\n## 二番目\n\n本文\n\n## 三番目\n\n終わり\n'),
  });
  await expect(viewport(page)).toBeVisible();
  await settled(page);
}

/** 指で (200, 400) から動かす。かかる時間は、パソコンの混み具合に左右されないよう時刻で渡す */
async function move(page: Page, dx: number, dy: number, ms: number) {
  const client = await page.context().newCDPSession(page);
  const start = (Date.now() - ms) / 1000;
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', t: number) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: 200 + dx * t, y: 400 + dy * t }],
      timestamp: start + (ms * t) / 1000,
    });
  await send('touchStart', 0);
  for (const t of [0.25, 0.5, 0.75, 1]) await send('touchMove', t);
  await send('touchEnd', 1);
  await client.detach();
}

async function swipeThrough(page: Page) {
  const stop = (n: number) => expect(viewport(page)).toHaveAttribute('data-stop', String(n));
  await move(page, -120, 10, 100);
  await stop(1);
  await move(page, 120, 10, 100);
  await stop(0);
  for (const n of [1, 2]) {
    await move(page, -120, 0, 100);
    await stop(n);
  }
  await expect(viewport(page)).toHaveAttribute('data-mode', 'scene');
  await move(page, -120, 0, 100);
  await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
  await settled(page);
  // 払った直後でも、タップが効く
  await page.getByRole('heading', { name: '二番目' }).tap();
  await expect(viewport(page)).toHaveAttribute('data-mode', 'scene');
  await stop(1);
}

// @verifies SPEC-MOVE-015
test('ST-SWIPE-01 左へ払うと次、右へ払うと前の場面へ移り、最後の次の全体の表示では、タップした場面へ移る', async ({
  page,
}) => {
  await open(page);
  await swipeThrough(page);
});

// @verifies SPEC-MOVE-015
test('ST-SWIPE-02 書き出した HTML でも、払って進める', async ({ page }, info) => {
  await open(page);
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'HTML に書き出す' }).click(),
  ]);
  const path = info.outputPath('a.html');
  await file.saveAs(path);
  await page.goto(`file:///${path.replaceAll('\\', '/')}`);
  await expect(viewport(page)).toBeVisible();
  await move(page, -120, 0, 100);
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
});

// @verifies SPEC-MOVE-007 SPEC-MOVE-015
test('ST-SWIPE-03 ゆっくり動かしたときと、縦や短い動きでは、場面を変えずに動かした所に止まる', async ({
  page,
}) => {
  await open(page);
  for (const [dx, dy, ms] of [
    [-120, 0, 600],
    [-60, -120, 100],
    [-30, 0, 100],
  ] as const) {
    const before = await transform(page);
    await move(page, dx, dy, ms);
    await expect(viewport(page)).toHaveAttribute('data-free');
    await expect(viewport(page)).toHaveAttribute('data-stop', '0');
    expect(await transform(page)).not.toBe(before);
  }
});

// @verifies SPEC-MOVE-015
test('ST-SWIPE-04 2 本の指で拡大でき、拡大している間は、払っても場面を変えない', async ({
  page,
}) => {
  await open(page);
  const scale = () => page.evaluate(() => visualViewport?.scale ?? 1);
  const client = await page.context().newCDPSession(page);
  const pinch = (type: 'touchStart' | 'touchMove' | 'touchEnd', gap: number) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        type === 'touchEnd'
          ? []
          : [
              { x: 200 - gap, y: 400, id: 0 },
              { x: 200 + gap, y: 400, id: 1 },
            ],
    });
  await pinch('touchStart', 40);
  for (const gap of [60, 80, 100, 120, 140]) await pinch('touchMove', gap);
  await pinch('touchEnd', 0);
  await expect.poll(scale).toBeGreaterThan(1.5);
  await move(page, -120, 0, 100);
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 100))),
  );
  await expect(viewport(page)).toHaveAttribute('data-stop', '0');
});

// @verifies SPEC-MOVE-015 SPEC-POINT-022
test('ST-SWIPE-05 ペンを使っている間は、払っても線を引くだけで、場面を変えない', async ({
  page,
}) => {
  await open(page);
  await page.keyboard.press('w');
  const before = await transform(page);
  await move(page, -120, 0, 100);
  await expect(page.locator('.ink path')).toHaveCount(1);
  await expect(viewport(page)).toHaveAttribute('data-stop', '0');
  expect(await transform(page)).toBe(before);
  await page.keyboard.press('w');
  await move(page, -120, 0, 100);
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
});
