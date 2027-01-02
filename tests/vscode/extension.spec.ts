import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  test as base,
  type ElectronApplication,
  _electron as electron,
  expect,
  type FrameLocator,
  type Page,
} from '@playwright/test';
import { cleanEnv, findVSCode } from './launch.ts';

const root = resolve(import.meta.dirname, '../..');

interface Fixtures {
  app: ElectronApplication;
  window: Page;
  folder: string;
}

let running: ElectronApplication;

const test = base.extend<Fixtures>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright は、最初の引数に分割代入を求める
  folder: async ({}, use) => {
    const dir = await mkdtemp(join(tmpdir(), 'stextage-vscode-'));
    await cp(join(root, 'tests/vscode/fixtures'), join(dir, 'files'), { recursive: true });
    await use(dir);
    await rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  },
  app: async ({ folder }, use) => {
    const settings = {
      'files.simpleDialog.enable': true,
      'window.dialogStyle': 'custom',
      'files.autoSave': 'off',
      'workbench.startupEditor': 'none',
      'workbench.colorTheme': 'Default Dark Modern',
      'telemetry.telemetryLevel': 'off',
      'update.mode': 'none',
      'chat.disableAIFeatures': true,
    };
    await mkdir(join(folder, 'user/User'), { recursive: true });
    await writeFile(join(folder, 'user/User/settings.json'), JSON.stringify(settings));
    const app = await electron.launch({
      executablePath: await findVSCode(),
      env: cleanEnv(),
      args: [
        `--extensionDevelopmentPath=${join(root, 'vscode/dist')}`,
        `--user-data-dir=${join(folder, 'user')}`,
        `--extensions-dir=${join(folder, 'extensions')}`,
        '--disable-workspace-trust',
        '--skip-welcome',
        '--skip-release-notes',
        '--no-sandbox',
        '--disable-gpu',
        join(folder, 'files/workspace'),
        join(folder, 'files/workspace/docs/talk.md'),
      ],
    });
    running = app;
    await use(app);
    await app.close();
  },
  window: async ({ app }, use) => {
    // 更新を待っている VS Code は、窓を開くまでに 30 秒かかる
    await use(await app.firstWindow({ timeout: 60_000 }));
  },
});

/** エディタの上のボタンで発表を開き、その中身を返す */
async function openTalk(window: Page): Promise<FrameLocator> {
  await window
    .getByRole('button', { name: 'Open with Stextage' })
    .first()
    .click({ timeout: 40_000 });
  const talk = window.frameLocator('iframe.webview.ready').frameLocator('#active-frame');
  await expect(talk.locator('.viewport')).toBeVisible();
  // 開いてすぐに、キーで発表を動かせる
  await expectFocus(window, talk);
  return talk;
}

/** キーが発表に届く */
async function expectFocus(window: Page, talk: FrameLocator): Promise<void> {
  const os = await running.browserWindow(window);
  await expect
    .poll(async () => ({
      // 手元では、ほかの窓が手前に出ることがある。その間は、中の画面にフォーカスが届かない
      window: await os.evaluate((w) => {
        if (!w.isFocused()) w.focus();
        return w.isFocused();
      }),
      active: await window.evaluate(() => document.activeElement?.className),
      talk: await talk.locator('body').evaluate(() => document.hasFocus()),
    }))
    .toEqual({ window: true, active: expect.stringContaining('webview'), talk: true });
}

// @verifies SPEC-PLACE-001 SPEC-PLACE-005
test('ST-VSCODE-01 エディタの上のボタンで横に開き、キーとボタンで発表できる', async ({
  window,
}) => {
  const talk = await openTalk(window);
  // 元のエディタも残っている
  await expect(window.locator('.monaco-editor').first()).toBeVisible();
  await expect(talk.locator('[data-current] h1')).toHaveText('Talk');
  await window.keyboard.press('ArrowRight');
  await expect(talk.locator('[data-current] h2')).toHaveText('Second');
  await window.keyboard.press('ArrowRight');
  await expect(talk.locator('[data-current] .diagram svg')).toBeVisible();
  await expect(talk.locator('[data-current] math')).toBeVisible();
  await talk.getByRole('button', { name: 'Laser' }).click();
  await expect(talk.locator('.viewport')).toHaveAttribute('data-laser');
  await expect(talk.getByRole('button', { name: 'Laser' })).toHaveAttribute('aria-pressed', 'true');
});

// @verifies SPEC-PLACE-002 SPEC-POINT-026 SPEC-POINT-028 SPEC-POINT-029
test('ST-VSCODE-02 保存しなくても直した内容に変わり、いまの場面と使っている機能を保つ', async ({
  window,
}) => {
  const talk = await openTalk(window);
  await window.keyboard.press('ArrowRight');
  await window.keyboard.press('s');
  await expect(talk.locator('[data-current] h2')).toHaveText('Second');
  // ペンで書いた線も残す
  await expect(talk.locator('.viewport')).not.toHaveAttribute('data-moving');
  await window.keyboard.press('w');
  await talk.locator('[data-current] h2').click();
  await expect(talk.locator('.ink path')).toHaveCount(1);
  const gap = async () => {
    const line = await talk.locator('.ink path').boundingBox();
    const heading = await talk.locator('[data-current] h2').boundingBox();
    return (line?.x ?? Number.NaN) - (heading?.x ?? Number.NaN);
  };
  const before = await gap();
  // 文字を打つ間は、P や E などのキーも、Ctrl のキーも、ほかの動きにならない
  await window.keyboard.press('t');
  await talk.locator('[data-current] p').click();
  await expect(talk.locator('.memo textarea')).toBeFocused();
  await window.keyboard.type('zzz');
  await window.keyboard.press('Control+a');
  await window.keyboard.type('pen e');
  await window.keyboard.press('Escape');
  await expect(talk.locator('.memo')).toHaveText('pen e');
  await expect(talk.locator('#notes')).toHaveAttribute('aria-pressed', 'false');

  // 先頭に場面を足すと、順番は 1 つ後ろにずれる
  await window.locator('.monaco-editor .view-lines').first().click();
  await window.keyboard.press('Control+Home');
  await window.keyboard.type('# New\n\n');
  await expect(talk.locator('.counter')).toHaveText('3 / 4');
  await expect(talk.locator('[data-current] h2')).toHaveText('Second');
  await expect(talk.locator('.viewport')).toHaveAttribute('data-spotlight', 'text');
  await expect(talk.locator('.viewport')).toHaveCount(1);
  await expect(talk.locator('.viewport')).toHaveAttribute('data-pen');
  await expect(talk.locator('.ink path')).toHaveCount(1);
  await expect(talk.locator('.memo')).toHaveText('pen e');
  // 書いた場面が動いても、同じ所にある
  expect(Math.abs((await gap()) - before)).toBeLessThan(3);
});

// @verifies SPEC-PLACE-003 SPEC-PLACE-006
test('ST-VSCODE-03 フォルダの中の画像だけを出し、外へは通信できない', async ({ window }) => {
  const talk = await openTalk(window);
  const image = talk.locator('[data-current] img');
  await expect(image).toHaveCount(1);
  expect(await image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(40);
  await expect(talk.locator('.notice')).toHaveText('Image not found: ../../outside.svg');
  const sent = await talk.locator('body').evaluate(() =>
    fetch('https://example.com/').then(
      () => 'sent',
      () => 'blocked',
    ),
  );
  expect(sent).toBe('blocked');
});

// @verifies SPEC-PLACE-004
test('ST-VSCODE-04 保存する場所を聞いて、HTML に書き出す', async ({ window, folder }) => {
  const talk = await openTalk(window);
  await talk.getByRole('button', { name: 'Export as HTML' }).click();
  const input = window.locator('.quick-input-widget input[type="text"]');
  await expect(input).toHaveValue(/talk\.html$/);
  await input.press('Enter');
  const file = join(folder, 'files/workspace/docs/talk.html');
  await expect(async () => {
    const html = await readFile(file, 'utf8');
    expect(html).toContain('data:image/svg+xml;base64');
    expect(html).not.toContain('SECRET NOTE');
  }).toPass({ timeout: 15_000 });
});

/** エディタの、いまの行の番号 */
const currentLine = (window: Page) =>
  window.locator('.monaco-editor .line-numbers.active-line-number').first();

// @verifies SPEC-PLACE-007
test('ST-VSCODE-05 カーソルのある所の場面を開き、開いた後もボタンでそこへ移る', async ({
  window,
}) => {
  const editor = window.locator('.monaco-editor .view-lines').first();
  await editor.click({ timeout: 40_000 });
  await window.keyboard.press('Control+End');
  const talk = await openTalk(window);
  await expect(talk.locator('[data-current] h2')).toHaveText('Third');

  // 直した直後で、まだ発表に出ていない内容の場面へも移れる
  await editor.click();
  await window.keyboard.press('Control+Home');
  await window.keyboard.type('# New\n\n');
  // VS Code は、発表に移ったことを最大 250 ms 遅れて知る。その間にエディタをクリックすると、
  // 発表を使っていると見なされて、ボタンが出ない。文書のタブをクリックすれば出る
  await expect(async () => {
    await window.getByRole('tab', { name: 'talk.md', exact: true }).click();
    await window.keyboard.press('Control+Home');
    const open = window.getByRole('button', { name: 'Open with Stextage' }).first();
    await open.click({ timeout: 2000 });
  }).toPass({ timeout: 20_000 });
  await expect(talk.locator('[data-current] h1')).toHaveText('New');
  await expect(talk.locator('.counter')).toHaveText('1 / 4');
});

// @verifies SPEC-PLACE-008
test('ST-VSCODE-06 E キーとボタンで、場面を書いた行へ移る', async ({ window }) => {
  const talk = await openTalk(window);
  await window.keyboard.press('ArrowRight');
  await expect(talk.locator('[data-current] h2')).toHaveText('Second');
  await window.keyboard.press('e');
  await expect(currentLine(window)).toHaveText('11');
  // そのまま書き始められる
  await window.keyboard.type('X');
  await expect(window.locator('.monaco-editor .view-lines').first()).toContainText('X## Second');

  await talk.locator('.viewport').click({ position: { x: 5, y: 200 } });
  await expectFocus(window, talk);
  await window.keyboard.press('Home');
  await expect(talk.locator('[data-current] h1')).toHaveText('Talk');
  await talk.getByRole('button', { name: 'Edit this scene' }).click();
  await expect(currentLine(window)).toHaveText('1');
  // 新しい列を作らず、元のエディタを使う
  await expect(window.locator('.editor-group-container')).toHaveCount(2);
});

// @verifies SPEC-PLACE-009
test('ST-VSCODE-07 ノートを別の窓に出し、そこからも発表を進められる', async ({ app, window }) => {
  const talk = await openTalk(window);
  const openNotes = async (open: () => Promise<void>) => {
    const [popup] = await Promise.all([app.waitForEvent('window'), open()]);
    const notes = popup.frameLocator('iframe.webview.ready').frameLocator('#active-frame');
    await expect(notes.locator('#now')).toHaveText('Talk');
    return { popup, notes };
  };
  const { popup, notes } = await openNotes(() => window.keyboard.press('p'));
  await expect(notes.locator('#note')).toHaveText('SECRET NOTE');
  await expect(notes.locator('#next-title')).toHaveText('Second');
  await expect(notes.locator('#count')).toHaveText('1 / 3');
  await expect(talk.locator('#notes')).toHaveAttribute('aria-pressed', 'true');
  await expect(talk.locator('body')).not.toContainText('SECRET');

  await expectFocus(popup, notes);
  await popup.keyboard.press('ArrowRight');
  await expect(talk.locator('[data-current] h2')).toHaveText('Second');
  await expect(notes.locator('#note')).toHaveText('No notes for this scene.');
  await notes.getByRole('button', { name: 'Back' }).click();
  await expect(talk.locator('[data-current] h1')).toHaveText('Talk');
  const size = (view: FrameLocator) =>
    view.locator('#note').evaluate((el) => getComputedStyle(el).fontSize);
  const before = await size(notes);
  await notes.getByRole('button', { name: 'Larger text' }).click();
  const after = await size(notes);
  expect(after).not.toBe(before);

  // ノートの窓の P で閉じ、ボタンで開き直せる。文字の大きさは覚えている
  // 押した時点で窓が閉じるので、離すキーは届かないことがある。閉じたことは、close で確かめる
  await Promise.all([popup.waitForEvent('close'), popup.keyboard.press('p').catch(() => {})]);
  await expect(talk.locator('#notes')).toHaveAttribute('aria-pressed', 'false');
  const again = await openNotes(() => talk.getByRole('button', { name: 'Notes' }).click());
  expect(await size(again.notes)).toBe(after);

  // 発表を閉じると、ノートの窓も閉じる
  await Promise.all([
    again.popup.waitForEvent('close'),
    window.getByRole('tab', { name: 'Stextage: talk.md' }).getByRole('button').click(),
  ]);
});

// @verifies SPEC-POINT-030 SPEC-POINT-031 SPEC-POINT-032
test('ST-VSCODE-08 書いたものを文書の隣に保存し、次に開くと戻り、ほかで変わっていれば聞く', async ({
  window,
  folder,
}) => {
  const docs = join(folder, 'files/workspace/docs');
  const file = join(docs, 'talk.ink.json');
  const before = await readFile(join(docs, 'talk.md'), 'utf8');
  const talk = await openTalk(window);
  await window.keyboard.press('t');
  await talk.locator('[data-current] h1').click();
  await expect(talk.locator('.memo textarea')).toBeFocused();
  await window.keyboard.type('keep');
  await talk.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(talk.getByRole('button', { name: 'Saved', exact: true })).toBeDisabled();
  expect(await readFile(file, 'utf8')).toContain('"keep"');
  expect(await readFile(join(docs, 'talk.md'), 'utf8')).toBe(before);

  // 閉じて、開き直す
  const tab = window.getByRole('tab', { name: 'Stextage: talk.md' });
  await tab.getByRole('button').click();
  await expect(tab).toHaveCount(0);
  const again = await openTalk(window);
  await expect(again.locator('.memo')).toHaveText('keep');

  // 開いている間に、ほかで変わった
  await writeFile(file, 'changed elsewhere');
  await window.keyboard.press('w');
  await again.getByRole('button', { name: 'Clear all' }).click();
  await again.getByRole('button', { name: 'Save', exact: true }).click();
  const dialog = window.locator('.monaco-dialog-box');
  await expect(dialog).toContainText('talk.ink.json');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  expect(await readFile(file, 'utf8')).toBe('changed elsewhere');
  await again.getByRole('button', { name: 'Save', exact: true }).click();
  await dialog.getByRole('button', { name: 'Overwrite' }).click();
  await expect(again.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
  expect(await readFile(file, 'utf8')).toContain('"marks":[]');
});

/** エディタで目立たせている行の文字。上から順に並べる */
const highlighted = (window: Page) =>
  window.evaluate(() => {
    const top = (el: Element) => Math.round(el.getBoundingClientRect().top);
    const editor = document.querySelector('.monaco-editor');
    const marks = [...(editor?.querySelectorAll('.view-overlays [class*="ced-"]') ?? [])]
      .filter((el) => getComputedStyle(el).borderLeftStyle === 'solid')
      .map(top);
    return [...(editor?.querySelectorAll('.view-line') ?? [])]
      .filter((line) => marks.some((mark) => Math.abs(mark - top(line)) < 3))
      .sort((a, b) => top(a) - top(b))
      .map((line) => (line.textContent ?? '').replaceAll('\u00a0', ' ').trim());
  });

const SYNC = `# Top

Intro

## List

- one
- two
  more

## Diagram

\`\`\`mermaid
classDiagram
  class User {
    -id : int
  }
  class Order
  User --> Order
\`\`\`
`;

// @verifies SPEC-PLACE-017 SPEC-PLACE-018
test('ST-VSCODE-09 原稿と同期すると、場面・項目・図のブロックを書いた行をエディタで目立たせる', async ({
  window,
  folder,
}, info) => {
  const file = join(folder, 'files/workspace/docs/talk.md');
  // 離れた場面へ移ると、エディタも動く
  await writeFile(file, `${SYNC}\n${'text\n\n'.repeat(60)}## Far\n\nend\n`);
  const talk = await openTalk(window);
  await expect(talk.locator('[data-current] h1')).toHaveText('Top');
  expect(await highlighted(window)).toEqual([]);
  await window.keyboard.press('h');
  await expect(talk.locator('#sync')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => highlighted(window)).toEqual(['# Top', '', 'Intro']);

  await window.keyboard.press('ArrowRight');
  await expect.poll(() => highlighted(window)).toEqual(['## List', '', '- one', '- two', 'more']);
  await window.keyboard.press('s');
  await expect.poll(() => highlighted(window)).toEqual(['- one']);
  await window.keyboard.press('ArrowRight');
  await expect.poll(() => highlighted(window)).toEqual(['- two', 'more']);

  await window.keyboard.press('d');
  await window.keyboard.press('ArrowRight');
  await expect(talk.locator('[data-current] h2')).toHaveText('Diagram');
  await expect.poll(() => highlighted(window)).toEqual(['class User {', '-id : int', '}']);
  await expect(talk.locator('.viewport')).not.toHaveAttribute('data-moving');
  await window.screenshot({ path: info.outputPath('sync.png') });
  await talk.locator('[data-current] [data-ast="n:Order"]').click();
  await expect.poll(() => highlighted(window)).toEqual(['class Order']);

  await window.keyboard.press('d');
  await window.keyboard.press('End');
  await expect.poll(() => highlighted(window)).toEqual(['## Far', '', 'end']);
  await window.keyboard.press('o');
  await expect.poll(() => highlighted(window)).toEqual([]);
  await window.keyboard.press('o');
  await expect.poll(() => highlighted(window)).toEqual(['## Far', '', 'end']);
  await talk.getByRole('button', { name: 'Sync with editor' }).click();
  await expect.poll(() => highlighted(window)).toEqual([]);

  // 書き出したファイルには、行の番号を入れない
  await talk.getByRole('button', { name: 'Export as HTML' }).click();
  await window.locator('.quick-input-widget input[type="text"]').press('Enter');
  await expect(async () => {
    const html = await readFile(join(folder, 'files/workspace/docs/talk.html'), 'utf8');
    expect(html).toContain('data-ast');
    expect(html).not.toMatch(/data-source-lines=/);
  }).toPass({ timeout: 15_000 });
});

// @verifies SPEC-PLACE-019
test('ST-VSCODE-10 書いている間はエディタを動かさず、隠れた文書は発表を隠さずに出す', async ({
  window,
  folder,
}) => {
  const file = join(folder, 'files/workspace/docs/talk.md');
  await writeFile(file, `# Top\n\n${'text\n\n'.repeat(60)}## Far\n\nend\n`);
  const talk = await openTalk(window);
  await window.keyboard.press('h');
  await expect.poll(() => highlighted(window)).toContain('# Top');
  await window.locator('.monaco-editor .view-lines').first().click();
  await window.keyboard.press('Control+End');
  await window.keyboard.type('NEW');
  await expect(talk.locator('.world')).toContainText('NEW');
  await expect(window.locator('.monaco-editor .view-lines').first()).toContainText('NEW');

  // 文書を閉じてから同期し直すと、発表の横にもう一度出る
  const tab = window.getByRole('tab', { name: 'talk.md', exact: true });
  await expect(tab).toHaveClass(/dirty/);
  await window.keyboard.press('Control+s');
  await expect.poll(() => readFile(file, 'utf8')).toContain('NEW');
  // ファイルに書かれても、VS Code ではまだ未保存のことがある。その間に閉じると、保存するかを聞かれる
  await expect(tab).not.toHaveClass(/dirty/);
  await expect(async () => {
    await tab.getByRole('button').click();
  }).toPass();
  await expect(tab).toHaveCount(0);
  await talk.locator('.viewport').click({ position: { x: 5, y: 200 } });
  await expectFocus(window, talk);
  await window.keyboard.press('h');
  await expect(talk.locator('#sync')).toHaveAttribute('aria-pressed', 'false');
  await window.keyboard.press('h');
  // 列が 2 つになると、名前に列の番号が付く
  await expect(window.getByRole('tab', { name: /^talk\.md/ })).toBeVisible();
  await expect.poll(() => highlighted(window)).toContain('# Top');
  await expect(talk.locator('.viewport')).toBeVisible();
});

// @verifies SPEC-PLACE-020
test('ST-VSCODE-11 暗いテーマでも、引用・コード・キーの色を変えない', async ({
  window,
  folder,
}, info) => {
  const source = '# Talk\n\n## Quote\n\n> Quoted `code`\n\nPress <kbd>Enter</kbd>\n';
  await writeFile(join(folder, 'files/workspace/docs/talk.md'), source);
  const talk = await openTalk(window);
  await expect(talk.locator('body')).toHaveClass(/vscode-dark/);
  await expect(talk.locator('.page blockquote')).toHaveCount(1);
  await window.keyboard.press('ArrowRight');
  await expect(talk.locator('.viewport')).not.toHaveAttribute('data-moving');
  await window.screenshot({ path: info.outputPath('dark.png') });
  const styles = await talk.locator('[data-current]').evaluate((page) => {
    const of = (name: string) => {
      const { color, backgroundColor } = getComputedStyle(page.querySelector(name) ?? page);
      return { color, backgroundColor };
    };
    return { page: of(':scope > p'), quote: of('blockquote'), code: of('code'), key: of('kbd') };
  });
  const clear = 'rgba(0, 0, 0, 0)';
  const { color } = styles.page;
  expect(styles.quote).toEqual({ color, backgroundColor: clear });
  expect(styles.key).toEqual({ color, backgroundColor: clear });
  expect(styles.code.color).toBe(color);
});

// @verifies SPEC-GAME-012
test('ST-VSCODE-12 選んで進む発表を通常モードに切り替えられる', async ({ window, folder }) => {
  await cp(join(root, 'examples/game.md'), join(folder, 'files/workspace/docs/talk.md'));
  const talk = await openTalk(window);
  await expect(talk.locator('.viewport')).toHaveAttribute('data-game');
  await talk.getByRole('button', { name: 'Switch to normal mode' }).click();
  await expect(talk.locator('.viewport')).not.toHaveAttribute('data-game');
  await expect(talk.locator('[data-choice]')).toHaveCount(0);
  await window.keyboard.press('ArrowRight');
  await expect(talk.locator('.viewport')).toHaveAttribute('data-stop', '1');
});

// @verifies SPEC-GAME-014
test('ST-VSCODE-13 指定した解説から振り返りへ進める', async ({ window, folder }) => {
  await cp(join(root, 'examples/next.md'), join(folder, 'files/workspace/docs/talk.md'));
  const talk = await openTalk(window);
  const view = talk.locator('.viewport');
  await expect(view).toHaveAttribute('data-game');
  await talk.locator('.page[data-current]').first().click();
  for (const key of ['ArrowRight', '1', 'ArrowRight', 'ArrowRight'])
    await window.keyboard.press(key);
  await expect(view).toHaveAttribute('data-stop', '6');
});

// @verifies SPEC-GAME-016 SPEC-GAME-017
test('ST-VSCODE-14 失敗からヒントへ進み、最後に選んだ問いへ戻る', async ({ window, folder }) => {
  await cp(join(root, 'tests/retry.md'), join(folder, 'files/workspace/docs/talk.md'));
  const talk = await openTalk(window);
  const view = talk.locator('.viewport');
  await expect(view).toHaveAttribute('data-game');
  await talk.locator('.page[data-current]').first().click();
  for (const key of ['ArrowRight', '2', '1', 'ArrowRight']) await window.keyboard.press(key);
  await expect(view).toHaveAttribute('data-stop', '4');
  await window.keyboard.press('ArrowRight');
  await expect(view).toHaveAttribute('data-stop', '2');
});

// @verifies SPEC-GAME-019 SPEC-GAME-021
test('ST-VSCODE-15 フローの検証結果が原稿の編集に追従する', async ({ window, folder }) => {
  await cp(join(root, 'tests/retry.md'), join(folder, 'files/workspace/docs/talk.md'));
  const talk = await openTalk(window);
  await talk.getByRole('button', { name: 'Check flow' }).click();
  const result = talk.getByRole('dialog', { name: 'Flow check' });
  await expect(result).toContainText('Line 27 まとめ');
  await window.locator('.monaco-editor .view-lines').first().click();
  await window.keyboard.press('Control+End');
  await window.keyboard.press('ArrowUp');
  await window.keyboard.press('End');
  await window.keyboard.type('X');
  await expect(result).toContainText('まとめX');
  await result.getByRole('button', { name: 'Close' }).click();
  await expect(result).toHaveCount(0);
});

// @verifies SPEC-GAME-022 SPEC-GAME-023 SPEC-GAME-024
test('ST-VSCODE-16 地図で選んだ場面の見出しへ原稿へ移動ボタンで移る', async ({
  window,
  folder,
}) => {
  await cp(join(root, 'tests/retry.md'), join(folder, 'files/workspace/docs/talk.md'));
  const talk = await openTalk(window);
  await talk.getByRole('button', { name: 'Check flow' }).click();
  const result = talk.getByRole('dialog');
  await result.locator('li button').filter({ hasText: 'Line 27' }).click();
  await expect(result.locator('article')).toContainText('Line 27');
  await expect(talk.locator('.viewport')).toHaveAttribute('data-stop', '0');
  await result.getByRole('button', { name: 'Go to source' }).click();
  await expect(currentLine(window)).toHaveText('27');
});

// @verifies SPEC-GAME-027 SPEC-GAME-028
test('ST-VSCODE-17 原稿の初期配置で地図を開き、切り替えても同じ場面に戻る', async ({
  window,
  folder,
}) => {
  const file = join(folder, 'files/workspace/docs/talk.md');
  const game = await readFile(join(root, 'examples/game.md'), 'utf8');
  const source = game.replace('<!-- game-layout: river -->', '<!-- game-layout: branch -->');
  await writeFile(file, source);
  const talk = await openTalk(window);
  const view = talk.locator('.viewport');
  const layout = talk.getByRole('combobox', { name: 'Map layout' });

  await expect(view).toHaveAttribute('data-game');
  await expect(layout).toBeHidden();
  await window.keyboard.press('ArrowRight');
  await expect(view).toHaveAttribute('data-stop', '1');
  await window.keyboard.press('o');
  await expect(layout).toHaveValue('branch');
  await expect(layout.locator('option')).toHaveText(['River', 'Linear', 'Snake', 'Branch']);
  for (const next of ['linear', 'snake', 'river', 'branch']) {
    await layout.selectOption(next);
    await expect(layout).toHaveValue(next);
    await expect(view).toHaveAttribute('data-mode', 'overview');
  }
  await window.keyboard.press('o');
  await expect(view).toHaveAttribute('data-mode', 'scene');
  await expect(view).toHaveAttribute('data-stop', '1');
  await expect(layout).toBeHidden();
  expect(await readFile(file, 'utf8')).toBe(source);

  const closePreview = async (fileName: string) => {
    const tab = window.getByRole('tab', { name: `Stextage: ${fileName}` });
    await tab.getByRole('button').click();
    await expect(tab).toHaveCount(0);
  };
  await closePreview('talk.md');
  for (const [value, expected] of [
    ['linear', 'linear'],
    ['snake', 'snake'],
    ['river', 'river'],
    ['unknown', 'river'],
    ['', 'river'],
  ] as const) {
    const fileName = `layout-${value || 'default'}.md`;
    const directive = value ? `<!-- game-layout: ${value} -->` : '';
    const document = game.replace('<!-- game-layout: river -->', directive);
    await writeFile(join(folder, 'files/workspace/docs', fileName), document);
    await window.getByRole('treeitem', { name: fileName, exact: true }).dblclick();
    await expect(window.getByRole('tab', { name: fileName, exact: true })).toBeVisible();
    const reopened = await openTalk(window);
    await window.keyboard.press('o');
    await expect(reopened.getByRole('combobox', { name: 'Map layout' })).toHaveValue(expected);
    await closePreview(fileName);
  }
});

// @verifies SPEC-GAME-031 SPEC-GAME-032
test('ST-VSCODE-18 ゲームの現在値を表示し、選び直すと選択前の値に戻る', async ({
  window,
  folder,
}) => {
  await cp(join(root, 'examples/game-state.md'), join(folder, 'files/workspace/docs/talk.md'));
  const talk = await openTalk(window);
  const view = talk.locator('.viewport');
  const state = talk.locator('.game-state');
  await expect(state).toBeVisible();
  await expect(state).toHaveText(/Budget.*100,000.*Customer satisfaction.*50/s);
  await window.keyboard.press('ArrowRight');
  await expect(view).toHaveAttribute('data-stop', '1');
  await window.keyboard.press('1');
  await expect(view).toHaveAttribute('data-stop', '2');
  await expect(state).toHaveText(/Budget.*52,000.*Customer satisfaction.*70/s);
  await talk.getByRole('button', { name: 'Choose again' }).click();
  await expect(view).toHaveAttribute('data-stop', '1');
  await expect(state).toHaveText(/Budget.*100,000.*Customer satisfaction.*50/s);
});

// @verifies SPEC-GAME-034
test('ST-VSCODE-19 現在値に応じた結末を予告し、ノートの次へボタンでその結末に進む', async ({
  app,
  window,
  folder,
}) => {
  await cp(join(root, 'examples/game-next-if.md'), join(folder, 'files/workspace/docs/talk.md'));
  const talk = await openTalk(window);
  const current = talk.locator('.page[data-current] h2');
  for (const key of ['ArrowRight', '4', 'ArrowRight']) await window.keyboard.press(key);
  await expect(current).toHaveText('Closing review');

  const [popup] = await Promise.all([app.waitForEvent('window'), window.keyboard.press('p')]);
  const notes = popup.frameLocator('iframe.webview.ready').frameLocator('#active-frame');
  await expect(notes.locator('#next-title')).toHaveText('Booming shop');
  await notes.getByRole('button', { name: 'Next' }).click();
  await expect(current).toHaveText('Booming shop');
});

// @verifies SPEC-GAME-038
test('ST-VSCODE-20 現在値に応じて選択肢の可否が切り替わり、戻ると判定も更新する', async ({
  window,
  folder,
}) => {
  await cp(join(root, 'examples/game-choice-if.md'), join(folder, 'files/workspace/docs/talk.md'));
  const talk = await openTalk(window);
  const view = talk.locator('.viewport');
  const first = talk.locator('.page[data-current] [data-choice]').first();

  for (const key of ['ArrowRight', '1', 'ArrowRight']) await window.keyboard.press(key);
  await expect(view).toHaveAttribute('data-stop', '4');
  await expect(first).toHaveAttribute('data-disabled', '');
  await window.keyboard.press('1');
  await expect(view).toHaveAttribute('data-stop', '4');

  await window.keyboard.press('ArrowLeft');
  await talk.getByRole('button', { name: 'Choose again' }).click();
  for (const key of ['2', 'ArrowRight']) await window.keyboard.press(key);
  await expect(view).toHaveAttribute('data-stop', '4');
  await expect(first).not.toHaveAttribute('data-disabled');
  await window.keyboard.press('1');
  await expect(view).toHaveAttribute('data-stop', '5');
  await expect(talk.locator('.page[data-current] h2')).toHaveText('Hire');
});

// @verifies SPEC-GAME-044
test('ST-VSCODE-21 終了時の振り返りで最終経路と数値変化を確認できる', async ({
  window,
  folder,
}) => {
  await cp(join(root, 'examples/game-state.md'), join(folder, 'files/workspace/docs/talk.md'));
  const talk = await openTalk(window);
  const view = talk.locator('.viewport');

  await window.keyboard.press('ArrowRight');
  await window.keyboard.press('1');
  await expect(view).toHaveAttribute('data-stop', '2');
  await talk.getByRole('button', { name: 'Choose again' }).click();
  await window.keyboard.press('2');
  await expect(view).toHaveAttribute('data-stop', '3');

  await talk.locator('.page[data-current]').getByRole('button', { name: 'Review path' }).click();
  const dialog = talk.getByRole('dialog', { name: 'Play review' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.game-review-values')).toHaveText(
    /Budget.*100,000.*100,000.*±0.*Customer satisfaction.*50.*40.*-10/s,
  );
  await expect(dialog.locator('.game-review-final')).toContainText('Keep the current staff');
  await expect(dialog.locator('.game-review-retried')).toContainText('Hire a part-time worker');
});

// @verifies SPEC-GAME-047
test('ST-VSCODE-22 イベント場面を自分のペースで進め、戻っても数値変更が重複しない', async ({
  window,
  folder,
}) => {
  await cp(join(root, 'examples/game-event.md'), join(folder, 'files/workspace/docs/talk.md'));
  const talk = await openTalk(window);
  const view = talk.locator('.viewport');
  const state = talk.locator('.game-state');

  for (const key of ['ArrowRight', '1', 'ArrowRight']) await window.keyboard.press(key);
  await expect(view).toHaveAttribute('data-stop', '4');
  await expect(view).toHaveAttribute('data-kind', 'event');
  await expect(talk.locator('.page[data-current] .scene-tag')).toHaveText('◆ Event');
  await expect(state).toHaveText(/50/);

  await window.keyboard.press('ArrowLeft');
  await expect(view).toHaveAttribute('data-stop', '2');
  await expect(state).toHaveText(/30/);
  await window.keyboard.press('ArrowRight');
  await expect(view).toHaveAttribute('data-stop', '4');
  await expect(state).toHaveText(/50/);
  await talk.locator('.page[data-current]').getByRole('button', { name: 'Continue' }).click();
  await expect(view).toHaveAttribute('data-stop', '5');
});
