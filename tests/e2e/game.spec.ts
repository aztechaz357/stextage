import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { expect, type Page, test } from '@playwright/test';

const viewport = (page: Page) => page.locator('.viewport');
const at = (page: Page, stop: number) =>
  expect(viewport(page)).toHaveAttribute('data-stop', String(stop));
const press = async (page: Page, ...keys: string[]) => {
  for (const key of keys) await page.keyboard.press(key);
};
const text = `# 題名

## 問い

- [左](#落ちた)
- [右](#着いた)

  近道

<!-- scene: alert -->
## 落ちた！

<!-- scene: clear -->
## 着いた！

## まとめ
`;

async function open(page: Page, source = text, lang?: 'ja' | 'en'): Promise<void> {
  await page.goto(lang ? `/?lang=${lang}` : '/');
  await page
    .locator('#file-input')
    .setInputFiles({ name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from(source) });
  await expect(viewport(page)).toBeVisible();
}

// @verifies SPEC-GAME-001 SPEC-GAME-002 SPEC-GAME-003 SPEC-GAME-004
test('ST-GAME-01 → と Enter で選び、失敗したら問いに戻って、選び直せる', async ({ page }) => {
  await open(page);
  await press(page, 'ArrowRight');
  await at(page, 1);
  await press(page, 'ArrowRight');
  await expect(page.locator('[data-picked]')).toContainText('左');
  await at(page, 1);
  await press(page, 'Enter');
  await at(page, 2);
  await press(page, 'ArrowRight');
  await at(page, 1);
  await press(page, 'ArrowRight', 'ArrowRight');
  await expect(page.locator('[data-picked]')).toContainText('右');
  await press(page, 'Space');
  await at(page, 3);
  await press(page, 'ArrowRight');
  await at(page, 4);
  await press(page, 'ArrowRight');
  await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
  // 書いた順の前ではなく、見ていた順に戻る
  await press(page, 'ArrowLeft', 'ArrowLeft');
  await at(page, 3);
  await press(page, 'ArrowLeft');
  await at(page, 1);
  await press(page, 'ArrowLeft');
  await at(page, 2);
});

// @verifies SPEC-GAME-002 SPEC-GAME-003 SPEC-GAME-005
test('ST-GAME-02 クリックと番号のキーでも選べ、着くと見た目が変わる', async ({ page }) => {
  await open(page);
  await press(page, 'ArrowRight');
  await expect(viewport(page)).not.toHaveAttribute('data-moving');
  await page.getByRole('button', { name: '左' }).click();
  await at(page, 2);
  await expect(viewport(page)).toHaveAttribute('data-kind', 'alert');
  await page.getByRole('button', { name: '選び直す' }).click();
  await at(page, 1);
  await expect(viewport(page)).not.toHaveAttribute('data-kind');
  await press(page, '2');
  await at(page, 3);
  await expect(viewport(page)).toHaveAttribute('data-kind', 'clear');
  await expect(page.locator('.confetti')).toHaveCount(1);
});

// @verifies SPEC-GAME-005
test('ST-GAME-03 動きを減らす設定では、紙吹雪を出さない', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await press(page, 'ArrowRight', '2');
  await expect(viewport(page)).toHaveAttribute('data-kind', 'clear');
  await expect(page.locator('.confetti')).toHaveCount(0);
});

// @verifies SPEC-GAME-006 SPEC-GAME-007
test('ST-GAME-04 地図に通った道が残り、書き出した HTML でも選んで進める', async ({
  page,
  context,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await expect(page.locator('.route-label')).toHaveText(['左', '右']);
  await press(page, 'ArrowRight', '1');
  await expect(page.locator('.route-label[data-taken]')).toHaveText(['左']);
  await expect(page.locator('.page[data-seen]')).toHaveCount(3);
  await press(page, 'o');
  await page.locator('.page', { hasText: 'まとめ' }).click();
  await at(page, 4);

  await page.mouse.move(600, 5);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('game.html');
  await download.saveAs(path);
  const exported = await context.newPage();
  await exported.goto(pathToFileURL(path).href);
  await expect(viewport(exported)).toBeVisible();
  await press(exported, 'ArrowRight', '2');
  await at(exported, 3);
  await expect(viewport(exported)).toHaveAttribute('data-kind', 'clear');
});

// @verifies SPEC-GAME-001
test('ST-GAME-05 印のない文書の目次は、ふつうのリンクのまま', async ({ page }) => {
  await open(page, text.replace(/<!-- scene.*-->\n/g, ''));
  await expect(viewport(page)).not.toHaveAttribute('data-game');
  await expect(page.locator('.presentation-mode')).toHaveCount(0);
  await expect(page.locator('.page li a')).toHaveCount(2);
  await press(page, 'ArrowRight', 'ArrowRight');
  await at(page, 2);
});

// @verifies SPEC-GAME-003 SPEC-GAME-005
test('ST-GAME-06 代償の場面からは、進むことも、選び直すこともできる', async ({ page }) => {
  await open(page, text.replace('scene: alert', 'scene: warn'));
  await press(page, 'ArrowRight', '1');
  await expect(viewport(page)).toHaveAttribute('data-kind', 'warn');
  await page.getByRole('button', { name: '選び直す' }).click();
  await at(page, 1);
  await press(page, '1');
  await expect(viewport(page)).toHaveAttribute('data-kind', 'warn');
  await page.getByRole('button', { name: 'このまま進む' }).click();
  await at(page, 4);
  await press(page, 'ArrowLeft');
  await at(page, 2);
  await press(page, 'ArrowRight');
  await at(page, 4);
});

// @verifies SPEC-GAME-008
test('ST-GAME-07 ない種類を書くと、使える種類と一緒にその場面で知らせる', async ({ page }) => {
  await open(page, text.replace('scene: alert', 'scene: wran'));
  await press(page, 'ArrowRight', '1');
  await expect(page.locator('.notice')).toHaveCount(1);
  await expect(page.locator('.page[data-current] .notice')).toHaveText(
    '場面の種類「wran」はありません。使える種類: alert, warn, clear, event, ending',
  );
});

// @verifies SPEC-GAME-007 SPEC-GAME-009
test('ST-GAME-08 結末で話が終わり、別の道を試せる。見ていない結末は隠す', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // 左は代償の場面を通って結末へ、右は結末へ直接進む
  await open(
    page,
    text
      .replace('scene: alert', 'scene: warn')
      .replace('<!-- scene: clear', '<!-- scene: ending -->\n## 左の結末\n\n<!-- scene: clear')
      .replace('scene: clear', 'scene: ending'),
  );
  await press(page, 'ArrowRight', '1', 'ArrowRight');
  await at(page, 3);
  await expect(viewport(page)).toHaveAttribute('data-kind', 'ending');
  await expect(page.getByRole('heading', { name: '左の結末' })).toBeVisible();
  await press(page, 'ArrowRight');
  await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
  await expect(page.getByRole('heading', { name: '左の結末' })).toBeVisible();
  await expect(page.locator('h2', { hasText: '着いた！' })).toBeHidden();
  await press(page, 'ArrowLeft');
  await at(page, 3);
  await page.getByRole('button', { name: '別の道を試す' }).click();
  await at(page, 1);
  await press(page, '2');
  await at(page, 4);
  await expect(page.getByRole('heading', { name: '着いた！' })).toBeVisible();
  await page.getByRole('button', { name: '別の道を試す' }).last().click();
  await at(page, 1);
  await press(page, 'o');
  await expect(page.locator('h2', { hasText: '着いた！' })).toBeVisible();
});

// @verifies SPEC-GAME-010
test('ST-GAME-09 選択肢の行き先がなければ、一覧の上で知らせる', async ({ page }) => {
  await open(
    page,
    text.replace('[左](#落ちた)', '[左 "<" & --> 上](#落ちた！)').replace('(#着いた)', '(#無い)'),
  );
  await press(page, 'ArrowRight');
  await at(page, 1);
  const notice = page.locator('.page[data-current] .notice');
  await expect(notice).toHaveText(
    'リンク先の見出しがないので、選択肢になりません: 「左 "<" & --> 上」（#落ちた！ → #落ちた）、「右」（#無い）',
  );
  await expect(page.locator('.notice + ul > li')).toHaveCount(2);
  await expect(page.locator('.notice')).toHaveCount(1);
});

// @verifies SPEC-GAME-011
test('ST-GAME-10 結果が変わらない問いと、理由のない失敗を、その場面で知らせる', async ({
  page,
}) => {
  await open(page, text.replace('(#着いた)', '(#落ちた)'));
  const notice = page.locator('.page[data-current] .notice');
  await press(page, 'ArrowRight');
  await at(page, 1);
  await expect(notice).toHaveText(
    'どれを選んでも、同じ場面へ進みます。選んだ結果の違いを書いてください。わざとなら、一覧の前に <!-- same --> と書くと、この知らせは消えます',
  );
  await press(page, '2');
  await at(page, 2);
  await expect(notice).toHaveText(
    '失敗の理由がありません。なぜうまくいかないのかを、見出しの下に書いてください',
  );
  await open(
    page,
    text
      .replace('(#着いた)', '(#落ちた)')
      .replace('- [左]', '<!-- same -->\n- [左]')
      .replace('## 落ちた！', '## 落ちた！\n\n足場がなかった。'),
  );
  await expect(page.locator('[data-choice]')).toHaveCount(2);
  await expect(page.locator('.notice')).toHaveCount(0);
});

// @verifies SPEC-GAME-012
test('ST-GAME-11 通常モードで全場面を順に見せ、ゲームに戻すと先頭から選び直せる', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await press(page, 'ArrowRight', '2');
  await at(page, 3);
  await page.getByRole('button', { name: '通常モードに切り替える' }).click();
  await at(page, 0);
  await expect(page.locator('.route-label, .moves, [data-choice], .notice')).toHaveCount(0);
  await expect(page.locator('.page li')).toHaveText(['左', /右.*近道/s]);
  for (const stop of [1, 2, 3, 4]) {
    await press(page, 'ArrowRight');
    await at(page, stop);
  }
  await page.getByRole('button', { name: 'ゲームモードに切り替える' }).click();
  await at(page, 0);
  await expect(page.locator('[data-taken]')).toHaveCount(0);
  await press(page, 'ArrowRight', '1');
  await at(page, 2);
  await expect(viewport(page)).toHaveAttribute('data-kind', 'alert');
});

// @verifies SPEC-GAME-013
test('ST-GAME-12 書き出したときのモードで開き、HTML でも切り替えられる', async ({
  page,
  context,
}, info) => {
  await open(page);
  await page.locator('.presentation-mode').click();
  await expect(viewport(page)).not.toHaveAttribute('data-game');
  await page.mouse.move(600, 5);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('normal.html');
  await download.saveAs(path);
  const exported = await context.newPage();
  await exported.goto(pathToFileURL(path).href);
  await expect(viewport(exported)).toBeVisible();
  await press(exported, 'ArrowRight', 'ArrowRight', 'ArrowRight');
  await at(exported, 3);
  await exported.locator('.presentation-mode').click();
  await at(exported, 0);
  await press(exported, 'ArrowRight', '2');
  await at(exported, 3);
  await expect(viewport(exported)).toHaveAttribute('data-kind', 'clear');
});

// @verifies SPEC-GAME-014
test('ST-GAME-13 指定した解説だけを経て合流し、実際に通った道を戻る', async ({
  page,
  context,
}, info) => {
  await open(page, await readFile(new URL('../../examples/next.ja.md', import.meta.url), 'utf8'));
  await press(page, 'ArrowRight', '1', 'ArrowRight');
  await at(page, 4);
  await press(page, 'ArrowRight');
  await at(page, 6);
  await press(page, 'ArrowLeft');
  await at(page, 4);
  await press(page, 'ArrowRight', 'ArrowRight');
  await at(page, 1);
  await press(page, '2', 'ArrowRight');
  await at(page, 5);
  await press(page, 'ArrowRight');
  await at(page, 6);
  await press(page, 'ArrowLeft');
  await at(page, 5);
  await page.mouse.move(600, 5);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('flow.html');
  await download.saveAs(path);
  const exported = await context.newPage();
  await exported.goto(pathToFileURL(path).href);
  await expect(viewport(exported)).toBeVisible();
  await press(exported, 'ArrowRight', '1', 'ArrowRight', 'ArrowRight');
  await at(exported, 6);
  await exported.locator('.presentation-mode').click();
  for (let stop = 1; stop <= 6; stop++) {
    await press(exported, 'ArrowRight');
    await at(exported, stop);
  }
});

// @verifies SPEC-GAME-015
test('ST-GAME-14 行き先の指定を誤った場面で知らせ、元の順で進む', async ({ page }) => {
  await open(page, text.replace('## 着いた！', '<!-- next: #ない -->\n## 着いた！'));
  await press(page, 'ArrowRight', '2');
  await expect(page.locator('.page[data-current] .notice')).toContainText(
    'next の行き先が見つかりません',
  );
  await press(page, 'ArrowRight');
  await at(page, 4);
});

// @verifies SPEC-GAME-016 SPEC-GAME-017 SPEC-GAME-018
test('ST-GAME-15 共通のヒントから選んだ問いに戻り、左キーでは失敗に戻る', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, await readFile(new URL('../retry.md', import.meta.url), 'utf8'));
  await press(page, 'ArrowRight', '1');
  await at(page, 3);
  await expect(viewport(page)).toHaveAttribute('data-kind', 'alert');
  await expect(page.locator('.routes [data-back]')).toHaveCount(4);
  await page.locator('.page[data-current] .proceed').click();
  await at(page, 4);
  await expect(page.locator('.retry-notice')).toBeHidden();
  await expect(page.locator('.routes [data-back][data-taken]')).toHaveCount(0);
  await press(page, 'ArrowLeft');
  await at(page, 3);
  await press(page, 'ArrowRight', 'ArrowRight');
  await at(page, 1);
  await expect(page.locator('.routes [data-back][data-taken]')).toHaveCount(1);
  await press(page, '2', '1', 'ArrowRight');
  await at(page, 4);
  await press(page, 'ArrowLeft');
  await at(page, 3);
  await press(page, 'ArrowLeft', 'ArrowLeft', 'ArrowLeft');
  await at(page, 4);
  await press(page, 'ArrowRight');
  await at(page, 1);
  await press(page, '2', '1', 'ArrowRight', 'ArrowRight');
  await at(page, 2);
  await expect(page.locator('.routes [data-back][data-taken]')).toHaveCount(2);
  await press(page, '1');
  await page.locator('.page[data-current] .retry').click();
  await at(page, 2);
  await expect(page.locator('.routes [data-back][data-taken]')).toHaveCount(3);
  await press(page, '2');
  await at(page, 5);
  await expect(viewport(page)).toHaveAttribute('data-kind', 'ending');
});

// @verifies SPEC-GAME-017
test('ST-GAME-16 問いを見ただけでヒントに飛ぶと警告し、通常の順で進む', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, await readFile(new URL('../retry.md', import.meta.url), 'utf8'));
  await press(page, 'ArrowRight', 'o');
  await page.locator('.page', { hasText: '一番遅い工程' }).click();
  await at(page, 4);
  await expect(page.locator('.page[data-current] .notice')).toContainText('@retry');
  await press(page, 'ArrowRight');
  await at(page, 6);
  await page.locator('.presentation-mode').click();
  await expect(page.locator('.moves,.game-notice')).toHaveCount(0);
  for (let stop = 1; stop <= 6; stop++) {
    await press(page, 'ArrowRight');
    await at(page, stop);
  }
});

// @verifies SPEC-GAME-016 SPEC-GAME-017 SPEC-GAME-021
test('ST-GAME-17 書き出した HTML でも失敗からヒントを経て再挑戦できる', async ({
  page,
  context,
}, info) => {
  await open(page, await readFile(new URL('../retry.md', import.meta.url), 'utf8'));
  await page.mouse.move(600, 5);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('retry.html');
  await download.saveAs(path);
  const exported = await context.newPage();
  await exported.goto(pathToFileURL(path).href);
  await expect(viewport(exported)).toBeVisible();
  await expect(exported.locator('#check-flow, #flow-results')).toHaveCount(0);
  await press(exported, 'ArrowRight', '2', '1', 'ArrowRight');
  await at(exported, 4);
  await press(exported, 'ArrowRight');
  await at(exported, 2);
});

// @verifies SPEC-GAME-019 SPEC-GAME-020 SPEC-GAME-021
test('ST-GAME-18 フローを確認しても進行は変わらず、通常モードでは結果を出さない', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const example = await readFile(new URL('../retry.md', import.meta.url), 'utf8');
  await page.goto('/?lang=ja');
  await page.locator('#file-input').setInputFiles({
    name: 'flow.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(example.replace('@retry', '#失敗')),
  });
  await press(page, 'ArrowRight', '2', '1', 'ArrowRight');
  await at(page, 4);
  const button = page.getByRole('button', { name: 'フローを確認' });
  await button.click();
  const result = page.getByRole('dialog', { name: 'フローの検証結果' });
  await expect(result).toContainText('警告 1 件 ・ 参考情報 1 件');
  await expect(result.locator('li')).toHaveCount(2);
  await expect(result.locator('li').first()).toContainText('27 行目 まとめ');
  await expect(result.locator('li').last()).toContainText(
    '15 行目 失敗 → 20 行目 ヒント → 15 行目 失敗',
  );
  await result.locator('li button').last().click();
  await expect(result.locator('.flow-canvas button.related')).toHaveCount(2);
  await expect(result.locator('.flow-canvas path.related')).toHaveCount(2);
  await expect(result.locator('article')).toContainText('別の方法を考えよう。');
  await result.locator('li button').first().click();
  await expect(result.locator('.flow-canvas button.related')).toHaveText(/まとめ/);
  await press(page, 'ArrowRight', 'Escape');
  await expect(result).toHaveCount(0);
  await at(page, 4);
  await press(page, 'ArrowLeft');
  await at(page, 3);
  await page.locator('.page[data-current] .retry').click();
  await at(page, 2);
  await page.locator('.presentation-mode').click();
  await expect(button).toBeHidden();
  await page.locator('.presentation-mode').click();
  await expect(button).toBeVisible();
  await page.locator('#close').click();
  await open(page, example.replace('## まとめ', ''));
  await page.locator('#check-flow').click();
  await expect(page.getByRole('dialog')).toContainText(
    /すべての場面に到達|All scenes are reachable/,
  );
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /閉じる|Close/ })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

// @verifies SPEC-GAME-022 SPEC-GAME-023
test('ST-GAME-19 未閲覧の結末を作成者の地図で読んでも発表の地図では隠す', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(
    page,
    text
      .replace('scene: alert', 'scene: ending')
      .replace('scene: clear', 'scene: ending')
      .replace('## まとめ', '右の本文'),
  );
  await page.locator('#check-flow').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('.flow-canvas button').filter({ hasText: '結末' })).toHaveCount(2);
  await dialog.locator('.flow-canvas button').filter({ hasText: '着いた！' }).click();
  await expect(dialog.locator('article')).toContainText('右の本文');
  await expect(dialog.getByRole('button', { name: '原稿へ移動' })).toHaveCount(0);
  await press(page, 'Escape', 'o');
  await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
  for (const title of ['落ちた！', '着いた！'])
    await expect(page.locator('h2', { hasText: title })).toBeHidden();
});

// @verifies SPEC-GAME-022 SPEC-GAME-023
test('ST-GAME-20 共通のヒントの戻り先を問いごとに示し、再生の履歴を保つ', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, await readFile(new URL('../retry.md', import.meta.url), 'utf8'));
  await press(page, 'ArrowRight', '2', '1', 'ArrowRight');
  await at(page, 4);
  const taken = page.locator('.route-label[data-taken]');
  await expect(taken).toHaveText(['次の問い', 'もう一度']);
  await page.locator('#check-flow').click();
  const dialog = page.getByRole('dialog');
  for (const label of ['順送り', 'やり直す', 'next', '選び直す', '@retry'])
    await expect(
      dialog.locator('.flow-canvas > span').filter({ hasText: label }).first(),
    ).toBeVisible();
  await dialog.locator('.flow-canvas button').filter({ hasText: 'ヒント' }).click();
  for (const question of ['問いA', '問いB'])
    await expect(dialog.locator('article')).toContainText(
      `@retry · 「${question}」から来た場合 → ${question}`,
    );
  await press(page, 'Escape');
  await expect(taken).toHaveText(['次の問い', 'もう一度']);
  await press(page, 'ArrowRight');
  await at(page, 2);
  await press(page, 'ArrowLeft');
  await at(page, 4);
});

const mapLayouts = [
  ['', 'river'],
  ['river', 'river'],
  ['linear', 'linear'],
  ['snake', 'snake'],
  ['branch', 'branch'],
  ['unknown', 'river'],
] as const;

const sourceWithLayout = (value: string) =>
  value ? `<!-- game-layout: ${value} -->\n\n${text}` : text;

// @verifies SPEC-GAME-027 SPEC-GAME-028
test('ST-GAME-21 冒頭の指定で地図を開き、ゲームの地図だけに配置メニューを出す', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const layout = page.getByRole('combobox', { name: '地図の配置' });
  for (const [value, expected] of mapLayouts) {
    await open(page, sourceWithLayout(value));
    await expect(viewport(page)).toHaveAttribute('data-game');
    await expect(layout).toBeHidden();
    await press(page, 'o');
    await expect(layout).toHaveValue(expected);
    await expect(layout.locator('option')).toHaveText(['川の流れ', '横一列', '蛇行', '枝分かれ']);
  }

  await open(page, `<!-- game-layout: branch -->\n\n${text.replace(/<!-- scene.*-->\n/g, '')}`);
  await expect(viewport(page)).not.toHaveAttribute('data-game');
  await press(page, 'o');
  await expect(layout).toBeHidden();
  await expect(page.locator('.page li a')).toHaveCount(2);
});

// @verifies SPEC-GAME-025 SPEC-GAME-028
test('ST-GAME-22 共通のヒントで配置を切り替えても、地図と再生の履歴を保つ', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, await readFile(new URL('../retry.md', import.meta.url), 'utf8'));
  await press(page, 'ArrowRight', '2', '1', 'ArrowRight');
  await at(page, 4);
  await press(page, 'o');

  const layout = page.getByRole('combobox', { name: '地図の配置' });
  const seen = page.locator('.page[data-seen]');
  const taken = page.locator('.route-label[data-taken]');
  const paths = page.locator('.routes g[data-taken]');
  const ending = page.locator('.page[data-kind="ending"] h2');
  await expect(layout).toHaveValue('river');
  await expect(ending).toBeHidden();
  await expect(seen).toHaveCount(5);
  await expect(taken).toHaveText(['次の問い', 'もう一度']);
  const takenCount = await paths.count();
  expect(takenCount).toBeGreaterThanOrEqual(2);

  const world = page.locator('.world');
  const scenePositions = () =>
    world
      .locator('.page')
      .evaluateAll((scenes) => scenes.map((scene) => (scene as HTMLElement).style.transform));
  const river = await scenePositions();
  const placements = new Set([JSON.stringify(river)]);
  for (const next of ['linear', 'snake', 'branch', 'river']) {
    await layout.selectOption(next);
    await expect(layout).toHaveValue(next);
    await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
    await at(page, 4);
    await expect(ending).toBeHidden();
    await expect(seen).toHaveCount(5);
    await expect(taken).toHaveText(['次の問い', 'もう一度']);
    await expect(paths).toHaveCount(takenCount);
    if (next === 'river') {
      await expect.poll(scenePositions).toEqual(river);
    } else {
      await expect
        .poll(async () => placements.has(JSON.stringify(await scenePositions())))
        .toBe(false);
      placements.add(JSON.stringify(await scenePositions()));
    }
  }

  await press(page, 'o');
  await at(page, 4);
  await expect(layout).toBeHidden();
  await press(page, 'ArrowRight');
  await at(page, 2);
  await press(page, 'ArrowLeft');
  await at(page, 4);
  await press(page, 'ArrowLeft');
  await at(page, 3);
});

// @verifies SPEC-GAME-025
test('ST-GAME-23 5 問を川の流れで大きく表示し、窓を変えても場面の並びを保つ', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [lang, file, menu, heading] of [
    ['ja', 'five-questions.ja.md', '地図の配置', '問い1'],
    ['en', 'five-questions.md', 'Map layout', 'Question 1'],
  ] as const) {
    await page.setViewportSize({ width: 1280, height: 720 });
    await open(
      page,
      await readFile(new URL(`../../examples/${file}`, import.meta.url), 'utf8'),
      lang,
    );
    await press(page, 'o');

    const layout = page.getByRole('combobox', { name: menu });
    const world = page.locator('.world');
    await expect(world.locator('.page')).toHaveCount(16);
    await expect(world.locator('.page:not([data-page="0"])')).toHaveCount(0);
    const firstQuestion = world.locator('.page', {
      has: page.getByRole('heading', { name: heading, exact: true }),
    });
    const width = () => firstQuestion.evaluate((scene) => scene.getBoundingClientRect().width);
    const positions = () =>
      world
        .locator('.page')
        .evaluateAll((scenes) => scenes.map((scene) => (scene as HTMLElement).style.transform));

    await expect(layout).toHaveValue('river');
    const riverWidth = await width();
    const riverPositions = await positions();
    await layout.selectOption('linear');
    await expect.poll(width).toBeLessThan(riverWidth);
    await layout.selectOption('river');
    await expect.poll(positions).toEqual(riverPositions);
    const camera = await world.evaluate((element) => element.style.transform);
    await page.setViewportSize({ width: 900, height: 900 });
    await expect.poll(() => world.evaluate((element) => element.style.transform)).not.toBe(camera);
    await expect.poll(positions).toEqual(riverPositions);

    await press(page, 'o', 'o');
    await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
    await expect(layout).toHaveValue('river');
    await expect.poll(positions).toEqual(riverPositions);
  }
});

// @verifies SPEC-GAME-027 SPEC-GAME-028
test('ST-GAME-24 書き出した HTML は原稿の初期配置で開き、地図で配置を切り替えられる', async ({
  page,
  context,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const layout = page.getByRole('combobox', { name: '地図の配置' });
  for (const [value, expected] of mapLayouts) {
    const next = expected === 'linear' ? 'branch' : 'linear';
    await open(page, sourceWithLayout(value));
    await press(page, 'o');
    await layout.selectOption(next);
    await expect(layout).toHaveValue(next);

    await page.mouse.move(600, 5);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#export').click(),
    ]);
    const path = info.outputPath(`game-layout-${value || 'default'}.html`);
    await download.saveAs(path);
    const exported = await context.newPage();
    await exported.emulateMedia({ reducedMotion: 'reduce' });
    await exported.goto(pathToFileURL(path).href);
    const exportedLayout = exported.getByRole('combobox', { name: '地図の配置' });
    await expect(viewport(exported)).toBeVisible();
    await expect(exportedLayout).toBeHidden();
    await press(exported, 'o');
    await expect(exportedLayout).toHaveValue(expected);
    await exportedLayout.selectOption(next);
    await expect(exportedLayout).toHaveValue(next);
    await expect(viewport(exported)).toHaveAttribute('data-mode', 'overview');
    await press(exported, 'o', 'ArrowRight', '2');
    await at(exported, 3);
    await exported.close();
  }
});

const gameState = (page: Page) => page.locator('.game-state');

async function stateExample(lang: 'ja' | 'en') {
  return readFile(
    new URL(`../../examples/game-state${lang === 'ja' ? '.ja' : ''}.md`, import.meta.url),
    'utf8',
  );
}

// @verifies SPEC-GAME-029 SPEC-GAME-031 SPEC-GAME-032
test('ST-GAME-25 日英の見本で現在値を表示し、戻る・選び直す・モード切り替えで復元する', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const state = gameState(page);

  for (const [lang, initial, hired, retained, retry, proceed] of [
    [
      'ja',
      /予算.*100,000.*顧客満足度.*50/s,
      /予算.*52,000.*顧客満足度.*70/s,
      /予算.*100,000.*顧客満足度.*40/s,
      '選び直す',
      'このまま進む',
    ],
    [
      'en',
      /Budget.*100,000.*Customer satisfaction.*50/s,
      /Budget.*52,000.*Customer satisfaction.*70/s,
      /Budget.*100,000.*Customer satisfaction.*40/s,
      'Choose again',
      'Go on with this',
    ],
  ] as const) {
    await open(page, await stateExample(lang), lang);
    await expect(page.locator('.page')).toHaveCount(5);
    await expect(page.locator('.page:not([data-page="0"])')).toHaveCount(0);
    await expect(state).toBeVisible();
    await expect(state).toHaveText(initial);

    await press(page, 'ArrowRight', '1');
    await at(page, 2);
    await expect(state).toHaveText(hired);
    await press(page, 'ArrowLeft');
    await at(page, 1);
    await expect(state).toHaveText(initial);

    await press(page, '1');
    await page.getByRole('button', { name: retry }).click();
    await at(page, 1);
    await expect(state).toHaveText(initial);
    await press(page, 'ArrowLeft');
    await at(page, 2);
    await expect(state).toHaveText(hired);
    await page.getByRole('button', { name: proceed }).click();
    await at(page, 4);
    await expect(state).toHaveText(hired);
    await press(page, 'ArrowLeft');
    await at(page, 2);
    await page.getByRole('button', { name: retry }).click();
    await press(page, '2');
    await at(page, 3);
    await expect(state).toHaveText(retained);

    const mode = page.locator('.presentation-mode');
    await mode.click();
    await expect(viewport(page)).not.toHaveAttribute('data-game');
    await expect(state).toBeHidden();
    await press(page, 'ArrowRight', 'ArrowRight');
    await expect(state).toBeHidden();
    await mode.click();
    await at(page, 0);
    await expect(state).toHaveText(initial);
  }
});

// @verifies SPEC-GAME-030 SPEC-GAME-031 SPEC-GAME-032
test('ST-GAME-26 場面への到着で値を更新し、ページ送りと地図では値を保つ', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(
    page,
    `<!-- state: Budget=100000, Invalid=1.5 -->
<!-- effect: Budget+=1000 -->
# Shop

<!-- effect: Budget-=10000 -->
## Question

- [Hire](#hire)

<!-- next: #hint -->
<!-- effect: Budget-=40000 -->
## Hire

${Array.from({ length: 24 }, (_, i) => `- Staff task ${i + 1}`).join('\n')}

<!-- next: @retry -->
<!-- effect: Budget+=3000, Undeclared+=1 -->
## Hint

<!-- scene: ending -->
<!-- effect: Budget-=50000 -->
## End
`,
    'en',
  );

  const state = gameState(page);
  const current = page.locator('.page[data-current]');
  await expect(current.locator('.game-notice')).toContainText('Invalid=1.5');
  await expect(state).toHaveText(/101,000/);
  await press(page, 'ArrowRight');
  await at(page, 1);
  await expect(state).toHaveText(/91,000/);

  await press(page, '1');
  await expect(current.getByRole('heading', { name: 'Hire' })).toBeVisible();
  await expect(state).toHaveText(/51,000/);
  const scene = await current.getAttribute('data-scene');
  const pages = await page.locator(`.page[data-scene="${scene}"]`).count();
  expect(pages).toBeGreaterThan(1);
  for (let index = 1; index < pages; index++) {
    await press(page, 'ArrowRight');
    await expect(current).toHaveAttribute('data-page', String(index));
    await expect(state).toHaveText(/51,000/);
  }

  await press(page, 'ArrowRight');
  await expect(current.getByRole('heading', { name: 'Hint' })).toBeVisible();
  await expect(current.locator('.game-notice:not(.retry-notice)')).toContainText('Undeclared+=1');
  await expect(state).toHaveText(/54,000/);
  await press(page, 'ArrowRight');
  await expect(current.getByRole('heading', { name: 'Question' })).toBeVisible();
  await expect(state).toHaveText(/91,000/);
  await press(page, 'ArrowLeft');
  await expect(current.getByRole('heading', { name: 'Hint' })).toBeVisible();
  await expect(state).toHaveText(/54,000/);

  await press(page, 'o');
  await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
  await expect(state).toBeVisible();
  await expect(state).toHaveText(/54,000/);
  await page.getByRole('combobox', { name: 'Map layout' }).selectOption('linear');
  await expect(state).toHaveText(/54,000/);
  await press(page, 'o', 'o');
  await page
    .locator('.page')
    .filter({ has: page.getByRole('heading', { name: 'Question', exact: true }) })
    .click();
  await expect(current.getByRole('heading', { name: 'Question', exact: true })).toBeVisible();
  await expect(state).toHaveText(/54,000/);
});

// @verifies SPEC-GAME-031 SPEC-GAME-032
test('ST-GAME-27 書き出した HTML でも現在値を表示し、選び直せる', async ({
  page,
  context,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, await stateExample('ja'), 'ja');
  await press(page, 'ArrowRight', '1');
  await expect(gameState(page)).toHaveText(/52,000.*70/s);

  await page.mouse.move(600, 5);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('game-state.html');
  await download.saveAs(path);
  const exported = await context.newPage();
  await exported.emulateMedia({ reducedMotion: 'reduce' });
  await exported.goto(pathToFileURL(path).href);
  const state = gameState(exported);
  await expect(state).toBeVisible();
  await expect(state).toHaveText(/100,000.*50/s);
  await press(exported, 'ArrowRight', '1');
  await at(exported, 2);
  await expect(state).toHaveText(/52,000.*70/s);
  await exported.getByRole('button', { name: '選び直す' }).click();
  await at(exported, 1);
  await expect(state).toHaveText(/100,000.*50/s);
});

async function conditionalExample(lang: 'ja' | 'en') {
  return readFile(
    new URL(`../../examples/game-next-if${lang === 'ja' ? '.ja' : ''}.md`, import.meta.url),
    'utf8',
  );
}

// @verifies SPEC-GAME-034 SPEC-GAME-035
test('ST-GAME-28 予告と同じ結末へ進み、どの地図の配置でも通った条件の道だけを強調する', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, await conditionalExample('ja'), 'ja');
  const [notes] = await Promise.all([page.waitForEvent('popup'), press(page, 'p')]);
  const current = page.locator('.page[data-current] h2');
  const preview = notes.locator('#next-title');

  await press(page, 'ArrowRight', '4', 'ArrowRight');
  await expect(current).toHaveText('閉店時の評価');
  await expect(preview).toHaveText('大繁盛');
  await notes.getByRole('button', { name: '次へ' }).click();
  await expect(current).toHaveText('大繁盛');
  await press(page, 'o');

  const layout = page.getByRole('combobox', { name: '地図の配置' });
  const conditions = page.locator('.routes g[data-condition]');
  const fallback = page.locator('.routes g[data-default]');
  for (const value of ['river', 'linear', 'snake', 'branch']) {
    await layout.selectOption(value);
    await expect(conditions).toHaveCount(2);
    await expect(fallback).toHaveCount(1);
    await expect(conditions.locator('path[d]:not(.tip)')).toHaveCount(2);
    await expect(fallback.locator('path[d]').first()).toHaveAttribute('d', /\S/);
    await expect(page.locator('.routes g[data-condition][data-taken]')).toHaveAttribute(
      'data-condition',
      '0',
    );
    await expect(fallback).not.toHaveAttribute('data-taken');
  }
  await press(page, 'o', 'ArrowLeft');
  await expect(current).toHaveText('閉店時の評価');
  await expect(preview).toHaveText('大繁盛');
  await press(page, 'ArrowLeft', 'ArrowLeft', '2', 'ArrowRight');
  await expect(current).toHaveText('閉店時の評価');
  await expect(preview).toHaveText('繁盛店');
  await press(page, 'ArrowRight');
  await expect(current).toHaveText('繁盛店');
});

// @verifies SPEC-GAME-034
test('ST-GAME-29 書き出した HTML でも条件と既定で進み、通常モードでは原稿順に進む', async ({
  page,
  context,
}, info) => {
  await open(page, await conditionalExample('en'), 'en');
  await page.mouse.move(600, 5);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('game-next-if.html');
  await download.saveAs(path);

  const exported = await context.newPage();
  await exported.emulateMedia({ reducedMotion: 'reduce' });
  await exported.goto(pathToFileURL(path).href);
  await expect(viewport(exported)).toHaveAttribute('data-game');
  const current = exported.locator('.page[data-current] h2');
  await press(exported, 'ArrowRight', '1', 'ArrowRight', 'ArrowRight');
  await expect(current).toHaveText('Struggling shop');
  await press(exported, 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', '2', 'ArrowRight', 'ArrowRight');
  await expect(current).toHaveText('Busy shop');

  await exported.getByRole('button', { name: 'Switch to normal mode' }).click();
  for (let stop = 1; stop <= 7; stop++) {
    await press(exported, 'ArrowRight');
    await at(exported, stop);
  }
  await expect(current).toHaveText('Booming shop');
});

// @verifies SPEC-GAME-033 SPEC-GAME-036
test('ST-GAME-30 誤った条件をその場面で知らせ、フローは有効な条件と既定の行き先を調べる', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const example = await conditionalExample('en');
  const source = example.replace(
    '<!-- next-if: Customer satisfaction >= 90',
    '<!-- next-if: Untracked == 1 #struggling-shop -->\n<!-- next-if: Customer satisfaction >= 90',
  );
  await open(page, source, 'en');
  await press(page, 'ArrowRight', '1', 'ArrowRight');
  const notice = page.locator('.page[data-current] .game-notice');
  await expect(notice).toContainText('Untracked');
  await page.getByRole('button', { name: 'Check flow' }).click();
  const dialog = page.getByRole('dialog', { name: 'Flow check' });
  await dialog.locator('.flow-canvas button').filter({ hasText: 'Closing review' }).click();
  await expect(dialog.locator('li[data-kind=unreachable]')).toHaveCount(0);
  const details = dialog.locator('article');
  for (const value of ['Booming shop', 'Busy shop', 'Struggling shop']) {
    await expect(details).toContainText(value);
  }
  await press(page, 'Escape', 'ArrowRight');
  await expect(page.locator('.page[data-current] h2')).toHaveText('Struggling shop');
});

async function choiceConditionExample(lang: 'ja' | 'en') {
  return readFile(
    new URL(`../../examples/game-choice-if${lang === 'ja' ? '.ja' : ''}.md`, import.meta.url),
    'utf8',
  );
}

// @verifies SPEC-GAME-038
test('ST-GAME-31 日英の見本で現在値に応じて選択肢の可否が切り替わり、無効な操作を防いで復元する', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [lang, hireHeading, lockedLabel, retry, rule] of [
    ['ja', '採用', '選択不可', '選び直す', '予算 >= 48,000'],
    ['en', 'Hire', 'Unavailable', 'Choose again', 'Budget >= 48,000'],
  ] as const) {
    await open(page, await choiceConditionExample(lang), lang);
    await expect(page.locator('.page')).toHaveCount(8);
    await expect(page.locator('.page:not([data-page="0"])')).toHaveCount(0);

    await press(page, 'ArrowRight', '1', 'ArrowRight');
    await at(page, 4);
    await expect(gameState(page)).toHaveText(/47,999/);
    const choices = page.locator('.page[data-current] [data-choice]');
    const first = choices.nth(0);
    const second = choices.nth(1);
    await expect(first).toHaveAttribute('data-disabled', '');
    await expect(first).toHaveAttribute('aria-disabled', 'true');
    await expect(first.locator('button')).toBeDisabled();
    await expect(first.locator('.choice-locked')).toBeVisible();
    await expect(first.locator('.choice-locked')).toContainText(lockedLabel);
    await expect(first.locator('.choice-rule')).toHaveText(rule);
    await expect(second).not.toHaveAttribute('data-disabled');
    await expect(second.locator('button')).toBeEnabled();

    // クリック、タップ相当のイベント、番号キーでは無効な選択が成立しない
    await first.click({ position: { x: 4, y: 4 } });
    await at(page, 4);
    await expect(gameState(page)).toHaveText(/47,999/);
    await first.dispatchEvent('click');
    await at(page, 4);
    await expect(gameState(page)).toHaveText(/47,999/);
    await press(page, '1');
    await at(page, 4);
    await expect(gameState(page)).toHaveText(/47,999/);

    // 矢印キーは無効な 1 番を飛ばして 2 番を選びかける
    await press(page, 'ArrowRight');
    await expect(first).not.toHaveAttribute('data-picked');
    await expect(second).toHaveAttribute('data-picked', '');
    await press(page, 'ArrowLeft');
    await expect(second).not.toHaveAttribute('data-picked');

    // ← と選び直しで予算 48,000 に戻し、別ルートから入ると 1 番が選べる
    await press(page, 'ArrowLeft');
    await at(page, 2);
    await page.getByRole('button', { name: retry }).click();
    await at(page, 1);
    await expect(gameState(page)).toHaveText(/48,000/);
    await press(page, '2', 'ArrowRight');
    await at(page, 4);
    await expect(first).not.toHaveAttribute('data-disabled');
    await expect(first.locator('button')).toBeEnabled();
    await expect(first.locator('.choice-locked')).toBeHidden();
    await expect(first.locator('.choice-open')).toBeVisible();
    await press(page, 'ArrowRight');
    await expect(first).toHaveAttribute('data-picked', '');
    await press(page, 'Enter');
    await at(page, 5);
    await expect(page.locator('.page[data-current] h2')).toHaveText(hireHeading);
    await expect(gameState(page).locator('dd').first()).toHaveText('0');
  }
});

// @verifies SPEC-GAME-038 SPEC-GAME-039
test('ST-GAME-32 書き出した HTML と全項目不可時の案内・地図直接移動・ノート予告が正しく動く', async ({
  page,
  context,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, await choiceConditionExample('en'), 'en');
  await page.mouse.move(600, 5);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('game-choice-if.html');
  await download.saveAs(path);

  const exported = await context.newPage();
  await exported.emulateMedia({ reducedMotion: 'reduce' });
  await exported.goto(pathToFileURL(path).href);
  await press(exported, 'ArrowRight', '1', 'ArrowRight');
  await at(exported, 4);
  await expect(exported.locator('.page[data-current] [data-choice]').first()).toHaveAttribute(
    'data-disabled',
    '',
  );
  await press(exported, '1');
  await at(exported, 4);
  await press(exported, 'ArrowLeft', 'ArrowLeft', '2', 'ArrowRight', '1');
  await at(exported, 5);
  await exported.getByRole('button', { name: 'Switch to normal mode' }).click();
  await expect(exported.locator('.choice-condition')).toHaveCount(0);
  for (let stop = 1; stop <= 4; stop++) {
    await press(exported, 'ArrowRight');
    await at(exported, stop);
  }
  await exported.close();

  // 全項目が選べない場面の案内・戻る/地図ボタン・ノート予告・地図からの直接移動
  const deadlock = `<!-- state: 予算=10000 -->
# 店舗

## 入口

- [準備へ](#問い)

## 問い

- [採用する](#採用) <!-- if: 予算 >= 48000 -->
- [改装する](#改装) <!-- if: 予算 >= 20000 -->

<!-- scene: ending -->
## 採用

<!-- scene: ending -->
## 改装
`;
  await open(page, deadlock, 'ja');
  const [notes] = await Promise.all([page.waitForEvent('popup'), press(page, 'p')]);
  const preview = notes.locator('#next-title');

  await press(page, 'ArrowRight', '1');
  await at(page, 2);
  await expect(viewport(page)).toHaveAttribute('data-no-choices', '');
  const blocked = page.locator('.page[data-current] .choice-blocked');
  await expect(blocked).toBeVisible();
  await expect(blocked).toContainText('現在の値では選べる選択肢がありません');
  await expect(preview).not.toContainText('採用する');
  await expect(preview).not.toContainText('改装する');

  // キー操作では進まない
  await press(page, '1', '2', 'ArrowRight', 'Enter', 'Space');
  await at(page, 2);
  await expect(gameState(page)).toHaveText(/10,000/);

  // 前の場面へ戻るボタンで戻れる
  await blocked.getByRole('button', { name: '前の場面へ戻る' }).click();
  await at(page, 1);

  // 地図から直接移動しても現在値は変わらず、地図を開くボタンで戻れる
  await press(page, 'o');
  await page
    .locator('.page')
    .filter({ has: page.getByRole('heading', { name: '問い', exact: true }) })
    .click();
  await at(page, 2);
  await expect(gameState(page)).toHaveText(/10,000/);
  await expect(blocked).toBeVisible();
  await blocked.getByRole('button', { name: '地図を開く' }).click();
  await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
  await notes.close();
});

// @verifies SPEC-GAME-037 SPEC-GAME-040
test('ST-GAME-33 誤った選択肢条件を知らせつつ選べるままにし、フロー確認で条件付きの経路を示す', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const example = await choiceConditionExample('en');
  const source = example.replace(
    '- [Keep the current staff](#keep-the-current-staff)',
    '- [Keep the current staff](#keep-the-current-staff) <!-- if: Missing >= 1 --> <!-- if: Budget = 100 -->',
  );
  await open(page, source, 'en');
  await press(page, 'ArrowRight', '1', 'ArrowRight');
  await at(page, 4);

  const notices = page.locator('.page[data-current] .game-notice:not(.choice-blocked)');
  await expect(notices).toHaveCount(2);
  await expect(notices.nth(0)).toContainText('Missing >= 1');
  await expect(notices.nth(1)).toContainText('Budget = 100');

  // 誤った条件の選択肢は選べるまま
  await expect(page.locator('.page[data-current] [data-choice]').nth(1)).not.toHaveAttribute(
    'data-disabled',
  );

  // フロー確認で条件付き選択肢の先も到達可能としてたどり、作成者マップと詳細に条件を示す
  await page.getByRole('button', { name: 'Check flow' }).click();
  const dialog = page.getByRole('dialog', { name: 'Flow check' });
  await expect(dialog.locator('li[data-kind=unreachable]')).toHaveCount(0);
  await dialog
    .locator('.flow-canvas button')
    .filter({ hasText: 'How will you handle the lunch rush?' })
    .click();
  await expect(dialog.locator('article')).toContainText('Budget >= 48,000');
  await expect(dialog.locator('.flow-canvas > span', { hasText: 'Budget >= 48,000' })).toHaveCount(
    1,
  );
  await press(page, 'Escape', '2');
  await at(page, 6);
});

// @verifies SPEC-GAME-041 SPEC-GAME-042
test('ST-GAME-34 日英の見本で採用を試して選び直し、終端と全体地図から最終経路と数値変化を振り返れる', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [
    lang,
    retryLabel,
    openLabel,
    dialogTitle,
    closeLabel,
    expectedValues,
    finalChoice,
    retriedChoice,
    retriedHeading,
    statText,
  ] of [
    [
      'ja',
      '選び直す',
      '振り返る',
      'プレイの振り返り',
      '閉じる',
      /予算.*100,000.*100,000.*±0.*顧客満足度.*50.*40.*-10/s,
      '今の人数で続ける',
      'アルバイトを雇う',
      'やり直した道',
      /回答.*1.*再挑戦.*1/s,
    ],
    [
      'en',
      'Choose again',
      'Review path',
      'Play review',
      'Close',
      /Budget.*100,000.*100,000.*±0.*Customer satisfaction.*50.*40.*-10/s,
      'Keep the current staff',
      'Hire a part-time worker',
      'Retried paths',
      /Choices.*1.*Retries.*1/s,
    ],
  ] as const) {
    await open(page, await stateExample(lang), lang);
    await press(page, 'ArrowRight', '1');
    await at(page, 2);
    await page.getByRole('button', { name: retryLabel }).click();
    await at(page, 1);
    await press(page, '2');
    await at(page, 3);

    // 結末場面のボタンから開く
    await page.locator('.page[data-current]').getByRole('button', { name: openLabel }).click();
    const dialog = page.getByRole('dialog', { name: dialogTitle });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.game-review-stats')).toHaveText(statText);
    await expect(dialog.locator('.game-review-values')).toHaveText(expectedValues);
    await expect(dialog.locator('.game-review-final')).toContainText(finalChoice);
    await expect(dialog.locator('.game-review-retried')).toContainText(retriedHeading);
    await expect(dialog.locator('.game-review-retried')).toContainText(retriedChoice);
    // 未訪問の結末は振り返りにも出さない
    await expect(dialog).not.toContainText(lang === 'ja' ? '昼の営業終了' : 'Closing after lunch');

    await dialog.getByRole('button', { name: closeLabel }).click();
    await expect(dialog).toBeHidden();
    // 開閉しても位置と数値は変わらない
    await at(page, 3);
    await expect(gameState(page)).toHaveText(/100,000.*40/s);

    // → で全体地図へ移る従来の動作を保ち、地図のボタンからも開ける
    await press(page, 'ArrowRight');
    await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
    const unseenEnding = page.locator('.page[data-kind="ending"]').last();
    await expect(unseenEnding).not.toHaveAttribute('data-seen');
    await page.locator('.game-review-open').click();
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.game-review-values')).toHaveText(expectedValues);
    await dialog.getByRole('button', { name: closeLabel }).click();
    await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
    await expect(unseenEnding).not.toHaveAttribute('data-seen');
  }
});

// @verifies SPEC-GAME-041 SPEC-GAME-042 SPEC-GAME-043
test('ST-GAME-35 ←・@retry・地図閲覧と直接移動を区別し、数値のない見本や通常モードでも正しく動く', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const hintGame = `## 問い

- [試す](#失敗)
- [進む](#未訪問の結末)

<!-- scene: alert -->
<!-- next: #ヒント -->
## 失敗

理由です。

<!-- next: @retry -->
## ヒント

確認しましょう。

<!-- scene: ending -->
## 未訪問の結末

<!-- scene: ending -->
## 別の結末
`;
  await open(page, hintGame, 'ja');
  await press(page, 'ArrowRight', '1', 'ArrowRight');
  await at(page, 2);
  // ヒントから @retry で問いに戻る
  await press(page, 'ArrowRight');
  await at(page, 0);
  // 問いで選び、← で取り消す
  await press(page, '1', 'ArrowLeft');
  await at(page, 0);
  // 地図を開いて閉じるだけなら回答・再挑戦に数えない
  await press(page, 'o', 'o');
  await at(page, 0);
  // 地図から別の結末へ直接移動する（未訪問の結末は見出しが隠れているため枠番号で選ぶ）
  await press(page, 'o');
  await page.locator('.page[data-kind="ending"]').last().click();
  await at(page, 4);

  await page.locator('.page[data-current]').getByRole('button', { name: '振り返る' }).click();
  const dialog = page.getByRole('dialog', { name: 'プレイの振り返り' });
  await expect(dialog.locator('.game-review-values')).toHaveCount(0);
  await expect(dialog.locator('.game-review-stats')).toContainText('回答0');
  await expect(dialog.locator('.game-review-stats')).toContainText('再挑戦1');
  await expect(dialog.locator('.game-review-stats')).toContainText('← で取り消し1');
  await expect(dialog.locator('.game-review-stats')).toContainText('地図移動1');
  await expect(dialog.locator('.game-review-final')).toContainText('地図から直接移動');
  await expect(dialog.locator('.game-review-retried')).toContainText('@retry');
  await expect(dialog.locator('.game-review-retried')).toContainText('←');
  await expect(dialog).not.toContainText('未訪問の結末');
  await dialog.getByRole('button', { name: '閉じる' }).click();

  // 通常モードへ切り替えると振り返りボタンが隠れる
  await page.locator('.presentation-mode').click();
  await expect(viewport(page)).not.toHaveAttribute('data-game');
  await expect(page.locator('.game-review-open')).toHaveCount(0);
  await expect(page.locator('button.review')).toHaveCount(0);

  // 数値のない既存の見本（game.ja.md）でも最後まで進んで振り返れる
  const gameExample = await readFile(new URL('../../examples/game.ja.md', import.meta.url), 'utf8');
  await open(page, gameExample, 'ja');
  await press(page, 'ArrowRight', '3', 'ArrowRight', 'ArrowRight', '2');
  await expect(page.locator('.page[data-current] h2')).toHaveText('結末: 並ばない店');
  await page.locator('.page[data-current]').getByRole('button', { name: '振り返る' }).click();
  await expect(dialog.locator('.game-review-values')).toHaveCount(0);
  await expect(dialog.locator('.game-review-final')).toContainText('レジの係を 1 人、作る係に回す');
  await expect(dialog.locator('.game-review-final')).toContainText(
    'スマホで注文と会計をできるようにする',
  );
  await expect(dialog).not.toContainText('結末: 早い者勝ちの店');
});

// @verifies SPEC-GAME-044
test('ST-GAME-36 書き出した HTML でも同じ振り返り結果を確認できる', async ({
  page,
  context,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, await stateExample('ja'), 'ja');
  await page.mouse.move(600, 5);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('game-review.html');
  await download.saveAs(path);

  const exported = await context.newPage();
  await exported.emulateMedia({ reducedMotion: 'reduce' });
  await exported.goto(pathToFileURL(path).href);
  await press(exported, 'ArrowRight', '1');
  await exported.getByRole('button', { name: '選び直す' }).click();
  await press(exported, '2');
  await at(exported, 3);
  await exported.locator('.page[data-current]').getByRole('button', { name: '振り返る' }).click();
  const dialog = exported.getByRole('dialog', { name: 'プレイの振り返り' });
  await expect(dialog.locator('.game-review-values')).toHaveText(
    /予算.*100,000.*100,000.*±0.*顧客満足度.*50.*40.*-10/s,
  );
  await expect(dialog.locator('.game-review-final')).toContainText('今の人数で続ける');
  await expect(dialog.locator('.game-review-retried')).toContainText('アルバイトを雇う');
  await exported.close();
});

async function eventExample(lang: 'ja' | 'en') {
  return readFile(
    new URL(`../../examples/game-event${lang === 'ja' ? '.ja' : ''}.md`, import.meta.url),
    'utf8',
  );
}

// @verifies SPEC-GAME-045 SPEC-GAME-046 SPEC-GAME-047
test('ST-GAME-37 日英のイベント場面を自分のペースで進め、戻る操作でも数値変更が重複しない', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [lang, tagText, proceedLabel, retryLabel, eventHeading, nextHeading] of [
    [
      'ja',
      '◆ イベント',
      '次へ',
      '選び直す',
      '駅前に新しいビルが開業',
      '増えたお客さんにどう対応する？',
    ],
    [
      'en',
      '◆ Event',
      'Continue',
      'Choose again',
      'A new building opens',
      'How will you handle the extra traffic?',
    ],
  ] as const) {
    await open(page, await eventExample(lang), lang);
    await expect(page.locator('.page')).toHaveCount(8);
    await expect(page.locator('.page:not([data-page="0"])')).toHaveCount(0);
    await expect(gameState(page)).toHaveText(/30/);

    await press(page, 'ArrowRight', '1', 'ArrowRight');
    await at(page, 4);
    await expect(viewport(page)).toHaveAttribute('data-kind', 'event');
    const current = page.locator('.page[data-current]');
    await expect(current.getByRole('heading', { name: eventHeading })).toBeVisible();
    await expect(current.locator('.scene-tag')).toHaveText(tagText);
    await expect(current.getByRole('button', { name: proceedLabel })).toBeVisible();
    await expect(current.getByRole('button', { name: retryLabel })).toHaveCount(0);
    await expect(gameState(page)).toHaveText(/50/);

    // 戻って再びイベント場面に入っても来店客は 50 のまま重複しない
    await press(page, 'ArrowLeft');
    await at(page, 2);
    await expect(gameState(page)).toHaveText(/30/);
    await press(page, 'ArrowRight');
    await at(page, 4);
    await expect(gameState(page)).toHaveText(/50/);

    await current.getByRole('button', { name: proceedLabel }).click();
    await at(page, 5);
    await expect(current.getByRole('heading', { name: nextHeading })).toBeVisible();

    // 通常モードではイベントのラベルやボタンを出さない
    await page.locator('.presentation-mode').click();
    await expect(viewport(page)).not.toHaveAttribute('data-game');
    await expect(page.locator('.scene-tag')).toHaveCount(0);
    await expect(page.locator('.moves')).toHaveCount(0);
  }
});

// @verifies SPEC-GAME-045 SPEC-GAME-047 SPEC-GAME-048
test('ST-GAME-38 イベント場面を 4 種類の配置・フロー確認・振り返り・書き出した HTML で確認できる', async ({
  page,
  context,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, await eventExample('ja'), 'ja');
  await press(page, 'ArrowRight', '1', 'ArrowRight');
  await at(page, 4);

  // 4 種類の配置すべてでイベント場面と前後の実線矢印がある
  await press(page, 'o');
  const layout = page.getByRole('combobox', { name: '地図の配置' });
  for (const value of ['river', 'linear', 'snake', 'branch']) {
    await layout.selectOption(value);
    await expect(layout).toHaveValue(value);
    await expect(page.locator('.frame[data-kind="event"][data-seen]')).toHaveCount(1);
    await expect(page.locator('.routes g[data-taken]:not([data-back])')).toHaveCount(3);
  }

  // フロー確認で「イベント」と表示される
  await page.getByRole('button', { name: 'フローを確認' }).click();
  const flowDialog = page.getByRole('dialog', { name: 'フローの検証結果' });
  await expect(flowDialog.locator('li[data-kind=unreachable]')).toHaveCount(0);
  await expect(
    flowDialog.locator('.flow-card').filter({ hasText: '駅前に新しいビルが開業' }),
  ).toContainText('イベント');
  await press(page, 'Escape', 'o');

  // 終了時の振り返りでもイベント場面が区別される
  await press(page, 'ArrowRight', '1');
  await at(page, 6);
  await page.locator('.page[data-current]').getByRole('button', { name: '振り返る' }).click();
  const reviewDialog = page.getByRole('dialog', { name: 'プレイの振り返り' });
  await expect(reviewDialog.locator('.game-review-final')).toContainText('イベント');
  await reviewDialog.getByRole('button', { name: '閉じる' }).click();

  // 書き出した HTML でも同じように動作する
  await page.mouse.move(600, 5);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('game-event.html');
  await download.saveAs(path);
  const exported = await context.newPage();
  await exported.emulateMedia({ reducedMotion: 'reduce' });
  await exported.goto(pathToFileURL(path).href);
  await press(exported, 'ArrowRight', '1', 'ArrowRight');
  await at(exported, 4);
  await expect(exported.locator('.page[data-current] .scene-tag')).toHaveText('◆ イベント');
  await expect(gameState(exported)).toHaveText(/50/);
  await exported.locator('.page[data-current]').getByRole('button', { name: '次へ' }).click();
  await at(exported, 5);
  await exported.close();

  // next 指定があるイベント場面は指定先へ進む
  const withNext = (await eventExample('en')).replace(
    '<!-- scene: event -->',
    '<!-- scene: event -->\n<!-- next: #longer-queues -->',
  );
  await open(page, withNext, 'en');
  await press(page, 'ArrowRight', '1', 'ArrowRight');
  await at(page, 4);
  await page.locator('.page[data-current]').getByRole('button', { name: 'Continue' }).click();
  await at(page, 7);
});
