import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { expect, type Page, test } from '@playwright/test';

const DEMO = 'tests/e2e/fixtures/demo.md';
const viewport = (page: Page) => page.locator('.viewport');
const lines = (page: Page) => page.locator('.ink path');
const memos = (page: Page) => page.locator('.memo');
const tool = (page: Page, name: string) =>
  page.locator('.pen-tools').getByRole('button', { name, exact: true });

async function open(page: Page, files: string[]) {
  await page.goto('/');
  await page.locator('#file-input').setInputFiles(files);
  await expect(viewport(page)).toBeVisible();
}

/** 2 番目の場面に、線を 1 本と文字を 1 つ書く */
async function write(page: Page) {
  await page.keyboard.press('ArrowRight');
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
  await expect(viewport(page)).not.toHaveAttribute('data-moving');
  await page.keyboard.press('w');
  await page.mouse.move(300, 300);
  await page.mouse.down();
  await page.mouse.move(500, 320, { steps: 5 });
  await page.mouse.up();
  await expect(lines(page)).toHaveCount(1);
  await page.keyboard.press('t');
  await page.mouse.click(400, 420);
  await page.keyboard.type('keepme');
}

async function download(page: Page, click: () => Promise<void>, path: string) {
  const [file] = await Promise.all([page.waitForEvent('download'), click()]);
  await file.saveAs(path);
  return file.suggestedFilename();
}

// @verifies SPEC-POINT-030 SPEC-POINT-031
test('ST-SAVE-01 線と文字を保存し、文書と一緒に開くと同じ場面に戻る', async ({ page }, info) => {
  await open(page, [DEMO]);
  await page.keyboard.press('w');
  await expect(tool(page, '保存')).toBeDisabled();
  // 最初の文字を打っている間も、保存できる
  await page.keyboard.press('t');
  await page.mouse.click(400, 300);
  await expect(tool(page, '保存')).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(tool(page, '保存')).toBeDisabled();
  await page.keyboard.press('w');
  await write(page);
  // 打っている途中の文字も残す
  const path = info.outputPath('demo.ink.json');
  expect(await download(page, () => tool(page, '保存').click(), path)).toBe('demo.ink.json');
  await expect(tool(page, '保存しました')).toBeDisabled();
  const line = await lines(page).boundingBox();
  const memo = await memos(page).boundingBox();
  // 続けて書くと、また保存できる
  await tool(page, '全部消す').click();
  await expect(tool(page, '保存')).toBeEnabled();

  await open(page, [DEMO, path]);
  await expect(lines(page)).toHaveCount(1);
  await expect(memos(page)).toHaveText('keepme');
  await page.keyboard.press('ArrowRight');
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
  await expect(viewport(page)).not.toHaveAttribute('data-moving');
  const near = async (target: ReturnType<typeof lines>, before: typeof line) => {
    const after = await target.boundingBox();
    expect(Math.abs((after?.x ?? 0) - (before?.x ?? 0))).toBeLessThan(2);
    expect(Math.abs((after?.y ?? 0) - (before?.y ?? 0))).toBeLessThan(2);
  };
  await near(lines(page), line);
  await near(memos(page), memo);
  await page.keyboard.press('w');
  await expect(tool(page, '保存しました')).toBeDisabled();
});

// @verifies SPEC-POINT-031
test('ST-SAVE-02 読めないファイルのときは知らせて、書いたものなしで開く', async ({
  page,
}, info) => {
  const path = info.outputPath('demo.ink.json');
  await writeFile(path, '{"version":1,"marks":[{"text":1}]}');
  const said: string[] = [];
  page.on('dialog', (dialog) => {
    said.push(dialog.message());
    void dialog.accept();
  });
  await open(page, [DEMO, path]);
  await expect(memos(page)).toHaveCount(0);
  expect(said).toEqual([expect.stringContaining('demo.ink.json')]);
});

// @verifies SPEC-POINT-030 SPEC-POINT-033
test('ST-SAVE-03 書いたものがあるときだけ、書き出す HTML に含めるかを選べる', async ({
  page,
  context,
}, info) => {
  await open(page, [DEMO]);
  await write(page);
  const dialog = page.getByRole('dialog');
  const button = (name: string) => dialog.getByRole('button', { name, exact: true });
  const exportTo = async (name: string, choice: string) => {
    await page.mouse.move(400, 10);
    await page.locator('#export').click();
    await download(page, () => button(choice).click(), info.outputPath(name));
    const exported = await context.newPage();
    await exported.goto(pathToFileURL(info.outputPath(name)).href);
    await expect(viewport(exported)).toBeVisible();
    return exported;
  };
  const without = await exportTo('without.html', '含めない');
  await expect(lines(without)).toHaveCount(0);
  await expect(memos(without)).toHaveCount(0);
  expect(await readFile(info.outputPath('without.html'), 'utf8')).not.toContain('keepme');

  const included = await exportTo('with.html', '含める');
  await expect(lines(included)).toHaveCount(1);
  await expect(memos(included)).toHaveText('keepme');
  await included.keyboard.press('w');
  await expect(tool(included, 'Clear all').or(tool(included, '全部消す'))).toBeVisible();
  await expect(included.getByRole('button', { name: /保存|Save/ })).toHaveCount(0);

  // やめると、書き出さない。選んでいる間のキーでは、発表を動かさない
  await page.locator('#export').click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(viewport(page)).toHaveAttribute('data-stop', '1');
  await expect(viewport(page)).toHaveAttribute('data-pen', 'text');

  // 書いたものがなければ、聞かない
  await tool(page, '全部消す').click();
  await download(page, () => page.locator('#export').click(), info.outputPath('none.html'));
});
