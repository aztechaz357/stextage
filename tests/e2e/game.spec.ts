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

async function open(page: Page, source = text): Promise<void> {
  await page.goto('/');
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
    '場面の種類「wran」はありません。使える種類: alert, warn, clear, ending',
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

// @verifies SPEC-GAME-025 SPEC-GAME-026
test('ST-GAME-21 長い地図を折り返し、窓の大きさや書き出しで並びを変えない', async ({
  page,
  context,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, await readFile(new URL('../five-questions.md', import.meta.url), 'utf8'));
  const positions = (target: Page) =>
    target
      .locator('.frame')
      .evaluateAll((frames) =>
        frames.map((frame) => [
          frame.getAttribute('data-scene'),
          (frame as HTMLElement).style.transform,
        ]),
      );
  await press(page, 'o');
  const initial = await positions(page);
  const first = await page.locator('.page[data-scene="1"]').boundingBox();
  const last = await page.locator('.page[data-scene="13"]').boundingBox();
  if (!first || !last) throw Error('問いが見つかりません');
  expect(last.y).toBeGreaterThan(first.y + first.height);
  // 1 段では、場面の幅は画面の 6% に届かない。
  expect(first.width).toBeGreaterThan((page.viewportSize()?.width ?? 0) * 0.06);
  await page.setViewportSize({ width: 840, height: 860 });
  await expect(viewport(page)).toHaveAttribute('data-mode', 'overview');
  expect(await positions(page)).toEqual(initial);
  await page.mouse.move(410, 5);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click(),
  ]);
  const path = info.outputPath('wrapped.html');
  await download.saveAs(path);
  const exported = await context.newPage();
  await exported.emulateMedia({ reducedMotion: 'reduce' });
  await exported.goto(pathToFileURL(path).href);
  await expect(viewport(exported)).toHaveAttribute('data-game');
  expect(await positions(exported)).toEqual(initial);
  await press(exported, 'ArrowRight');
  for (let i = 0; i < 4; i++) await press(exported, '2', 'ArrowRight');
  await at(exported, 13);
  await press(exported, '1', 'ArrowRight');
  await at(exported, 13);
  await press(exported, 'ArrowLeft');
  await at(exported, 14);
});

// @verifies SPEC-GAME-025 SPEC-GAME-026
test('ST-GAME-22 日英の見本で問いを別の段に並べ、選択肢の言葉を枠に重ねない', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const lang of ['ja', 'en']) {
    await page.goto(`/?lang=${lang}&demo=game`);
    await expect(viewport(page)).toHaveAttribute('data-game');
    await press(page, 'o');
    await expect(page.locator('.page')).toHaveCount(10);
    const first = await page.locator('.page[data-scene="1"]').boundingBox();
    const next = await page.locator('.page[data-scene="6"]').boundingBox();
    if (!first || !next) throw Error('見本の問いが見つかりません');
    expect(next.y).toBeGreaterThan(first.y + first.height);
    await expect(page.locator('.route-label')).toHaveCount(6);
    const overlaps = await page.locator('.route-label').evaluateAll((labels) => {
      const frames = Array.from(document.querySelectorAll('.frame'));
      return labels
        .filter((label, index) => {
          const a = label.getBoundingClientRect();
          return [...frames, ...labels.slice(index + 1)].some((other) => {
            const b = other.getBoundingClientRect();
            return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          });
        })
        .map((el) => el.textContent);
    });
    expect(overlaps).toEqual([]);
  }
});
