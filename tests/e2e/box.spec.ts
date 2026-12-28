import { pathToFileURL } from 'node:url';
import { expect, type Page, test } from '@playwright/test';

const viewport = (page: Page) => page.locator('.viewport');
const box = (page: Page) => page.locator('.box rect');
const text = `# 題名

本文

## 囲む

<!-- box -->
はじめの段落

囲まない段落

<!-- box -->
$$
\\frac{a}{b}
$$

- 一つ目
- 二つ目

## 次

終わり
`;

async function open(page: Page, source = text): Promise<void> {
  await page.goto('/');
  await page
    .locator('#file-input')
    .setInputFiles({ name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from(source) });
  await expect(viewport(page)).toBeVisible();
}

const press = async (page: Page, ...keys: string[]) => {
  for (const key of keys) await page.keyboard.press(key);
};

/** 動いている途中でも比べられるよう、囲みと中身の位置を同時に測る */
const surrounds = (page: Page, selector: string) =>
  page.evaluate((selector) => {
    const line = document.querySelector('.box rect')?.getBoundingClientRect();
    const target = document.querySelector(`.page[data-current] ${selector}`);
    if (!line || !target) return false;
    const range = document.createRange();
    range.selectNodeContents(target);
    const inner = range.getBoundingClientRect();
    return (
      line.left < inner.left &&
      line.top < inner.top &&
      line.right > inner.right &&
      line.bottom > inner.bottom &&
      // 段落の幅いっぱいではなく、中身に合わせる
      line.width < inner.width + 100
    );
  }, selector);

// @verifies SPEC-POINT-034 SPEC-POINT-035 SPEC-POINT-036
test('ST-BOX-01 → で印の付いた所を順に囲み、終わると次の場面へ移る。← で逆にたどる', async ({
  page,
}) => {
  await open(page);
  await press(page, 'ArrowRight');
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
  await expect(box(page)).toHaveCount(0);
  await press(page, 'ArrowRight');
  await expect(box(page)).toHaveCount(1);
  expect(await surrounds(page, '> p')).toBe(true);
  await press(page, 'ArrowRight');
  await expect(box(page)).toHaveCount(1);
  expect(await surrounds(page, 'mfrac')).toBe(true);
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
  await press(page, 'ArrowRight');
  await expect(viewport(page)).toHaveAttribute('data-stop', '2');
  await expect(box(page)).toHaveCount(0);

  await press(page, 'ArrowLeft');
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
  expect(await surrounds(page, 'mfrac')).toBe(true);
  await press(page, 'ArrowLeft');
  expect(await surrounds(page, '> p')).toBe(true);
  await press(page, 'ArrowLeft');
  await expect(box(page)).toHaveCount(0);
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
  await press(page, 'ArrowLeft');
  await expect(viewport(page)).toHaveAttribute('data-stop', '0');
});

// @verifies SPEC-POINT-036
test('ST-BOX-02 囲んでも文章の位置は変わらない。動きを減らす設定では、すぐに出す', async ({
  page,
}) => {
  const heights = () =>
    page
      .locator('.page')
      .evaluateAll((pages) => pages.map((el) => (el as HTMLElement).offsetHeight));
  await open(page, text.replaceAll('<!-- box -->\n', ''));
  const plain = await heights();
  await open(page);
  expect(await heights()).toEqual(plain);
  await press(page, 'ArrowRight', 'ArrowRight');
  expect(await heights()).toEqual(plain);
  await expect(box(page)).toHaveCSS('animation-name', 'draw-box');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(box(page)).toHaveCSS('animation-name', 'none');
});

// @verifies SPEC-POINT-037 SPEC-POINT-038
test('ST-BOX-03 強調の間は、いまの項目に印があるときだけ囲む。全体の表示と自由な移動では囲まない', async ({
  page,
}) => {
  await open(page);
  await press(page, 'ArrowRight', 'ArrowRight');
  for (const key of ['o', '+']) {
    await expect(box(page)).toHaveCount(1);
    await press(page, key);
    await expect(box(page)).toHaveCount(0);
    await press(page, key === 'o' ? 'o' : 'Escape');
  }
  await expect(box(page)).toHaveCount(1);
  // 段落・段落・数式・項目・項目の順に進む
  await press(page, 's');
  for (const count of [1, 0, 1, 0, 0]) {
    await expect(box(page)).toHaveCount(count);
    await expect(viewport(page)).toHaveAttribute('data-stop', '1');
    await press(page, 'ArrowRight');
  }
  await expect(viewport(page)).toHaveAttribute('data-stop', '2');
});

// @verifies SPEC-POINT-034 SPEC-POINT-035 SPEC-EXPORT-002
test('ST-BOX-04 画像・図・表・一覧も囲め、書き出した HTML でも使える', async ({
  page,
  context,
}, info) => {
  const blocks = [
    '![図](data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%22200%22%20height=%2260%22/%3E)',
    '| 甲 | 乙 |\n| --- | --- |\n| 1 | 2 |',
    '- 一\n- 二',
    '```mermaid\nflowchart LR\n  A --> B\n```',
  ];
  await open(
    page,
    `# A\n\n${blocks.map((block) => `<!-- box -->\n\n${block}`).join('\n\n---\n\n')}\n`,
  );
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('talk.html');
  await file.saveAs(path);
  const exported = await context.newPage();
  await exported.goto(pathToFileURL(path).href);
  await expect(viewport(exported)).toBeVisible();
  for (const [stop, selector] of ['img', 'table', 'ul', '.diagram svg .nodes'].entries()) {
    await expect(viewport(exported)).toHaveAttribute('data-stop', String(stop));
    await press(exported, 'ArrowRight');
    await expect(box(exported)).toHaveCount(1);
    const inside = await exported.evaluate((selector) => {
      const line = document.querySelector('.box rect')?.getBoundingClientRect();
      const inner = document
        .querySelector(`.page[data-current] ${selector}`)
        ?.getBoundingClientRect();
      if (!line || !inner) return false;
      return line.left < inner.left && line.top < inner.top && line.bottom > inner.bottom;
    }, selector);
    expect(inside, selector).toBe(true);
    await press(exported, 'ArrowRight');
  }
});
