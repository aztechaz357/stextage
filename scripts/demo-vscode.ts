/**
 * 使い方: `npm run demo:vscode`。拡張機能の説明に置く GIF を、本物の VS Code で英語と日本語で撮り直す。
 * ffmpeg と、VS Code に入れた日本語の言語パックが要る。撮る間は、マウスとキーボードに触らない。
 */
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { _electron, type Page } from '@playwright/test';
import { cleanEnv, findVSCode } from '../tests/vscode/launch.ts';
import { recordGif } from './record.ts';

const root = resolve(import.meta.dirname, '..');

const WORDS = {
  en: {
    out: 'vscode.gif',
    open: 'Open with Stextage',
    next: 'Next',
    write: 'Keep writing',
    overview: 'Overview',
    added: '- Show the demo',
    source: `# Our new app

Ready for launch

## Plan

- Finish the design
- Test with users

## How it works

\`\`\`mermaid
flowchart LR
  A[Write] --> B[Zoom] --> C[Talk]
\`\`\`

## Questions?

Ask us anything
`,
  },
  ja: {
    out: 'vscode.ja.gif',
    open: 'Stextage で開く',
    next: '次へ',
    write: '書き足す',
    overview: '全体',
    added: '- デモを見せる',
    source: `# 新しいアプリ

公開の準備ができました

## 予定

- デザインを仕上げる
- 使う人に試してもらう

## しくみ

\`\`\`mermaid
flowchart LR
  A[書く] --> B[ズーム] --> C[話す]
\`\`\`

## 質問

何でも聞いてください
`,
  },
} as const;
type Words = (typeof WORDS)[keyof typeof WORDS];

const SETTINGS = {
  'chat.disableAIFeatures': true,
  'editor.fontSize': 16,
  'editor.minimap.enabled': false,
  'editor.wordWrap': 'on',
  'telemetry.telemetryLevel': 'off',
  'update.mode': 'none',
  'window.commandCenter': false,
  'workbench.activityBar.location': 'hidden',
  'workbench.colorTheme': 'Default Light Modern',
  'workbench.layoutControl.enabled': false,
  'workbench.secondarySideBar.defaultVisibility': 'hidden',
  'workbench.startupEditor': 'none',
  'workbench.statusBar.visible': false,
};

/** 押したキーとマウスの位置は画面に写らないので、撮影のためだけに重ねる */
async function addOverlay(window: Page): Promise<void> {
  await window.evaluate(() => {
    const key = document.createElement('div');
    key.id = 'demo-key';
    key.style.cssText =
      'position:fixed;z-index:99999;bottom:18px;left:20px;padding:8px 18px;border-radius:99px;background:rgb(18 38 43 / 90%);color:#fff;font:600 17px system-ui,sans-serif;pointer-events:none;visibility:hidden';
    const mouse = document.createElement('div');
    mouse.id = 'demo-mouse';
    mouse.style.cssText =
      'position:fixed;z-index:99999;left:60%;top:60%;width:22px;height:22px;margin:-11px;border-radius:50%;background:rgb(240 184 74 / 75%);border:2px solid #12454a;box-sizing:border-box;pointer-events:none;transition:left .6s,top .6s';
    document.body.append(key, mouse);
  });
}

async function perform(window: Page, words: Words): Promise<void> {
  const wait = (ms: number) => window.waitForTimeout(ms);
  const show = (text: string) =>
    window.evaluate((value) => {
      const key = document.querySelector<HTMLElement>('#demo-key');
      if (!key) return;
      key.textContent = value;
      key.style.visibility = value ? 'visible' : 'hidden';
    }, text);
  const click = async (x: number, y: number) => {
    await window.evaluate(
      ([left, top]) => {
        const mouse = document.querySelector<HTMLElement>('#demo-mouse');
        if (mouse) Object.assign(mouse.style, { left: `${left}px`, top: `${top}px` });
      },
      [x, y],
    );
    await wait(750);
    await window.mouse.click(x, y);
  };
  const press = async (key: string, text: string, ms: number) => {
    await show(text);
    await window.keyboard.press(key);
    await wait(ms);
  };
  const talk = window.frameLocator('iframe.webview.ready').frameLocator('#active-frame');

  await wait(1200);
  const button = await window.getByRole('button', { name: words.open }).first().boundingBox();
  if (!button) throw new Error('開くボタンが見つからない');
  await show(words.open);
  await click(button.x + button.width / 2, button.y + button.height / 2);
  await talk.locator('.viewport').waitFor();
  await wait(2000);
  await press('ArrowRight', `→  ${words.next}`, 2200);

  // 箇条書きの最後の行に、1 行足す
  const line = await window
    .locator('.view-line', { hasText: words.source.split('\n')[7]?.slice(2) ?? '' })
    .first()
    .boundingBox();
  if (!line) throw new Error('足す行が見つからない');
  await show(words.write);
  await click(line.x + 260, line.y + line.height / 2);
  await window.keyboard.press('End');
  await window.keyboard.press('Enter');
  for (const letter of words.added) {
    await window.keyboard.type(letter);
    await wait(70);
  }
  await talk.locator('[data-current]', { hasText: words.added.slice(2) }).waitFor();
  await wait(1700);

  const view = await talk.locator('.viewport').boundingBox();
  if (!view) throw new Error('発表が見つからない');
  await show('');
  await click(view.x + view.width / 2, view.y + view.height - 60);
  await press('ArrowRight', `→  ${words.next}`, 2200);
  await press('o', `O  ${words.overview}`, 2600);
}

/** 入れた拡張機能として動かす。開発用に読み込むと、窓の題にそう出てしまう */
function installInto(extensions: string, language: string): void {
  cpSync(join(root, 'vscode/dist'), join(extensions, 'aztechaz357.stextage-0.0.1'), {
    recursive: true,
  });
  if (language === 'en') return;
  const installed = join(homedir(), '.vscode/extensions');
  const pack = readdirSync(installed)
    .filter((name) => name.startsWith('ms-ceintl.vscode-language-pack-ja-'))
    .sort()
    .at(-1);
  if (!pack) throw new Error('VS Code に、日本語の言語パックを入れてください');
  cpSync(join(installed, pack), join(extensions, pack), { recursive: true });
}

async function record(language: keyof typeof WORDS): Promise<void> {
  const words = WORDS[language];
  const folder = mkdtempSync(join(tmpdir(), 'stextage-demo-'));
  const file = join(folder, 'talk/talk.md');
  mkdirSync(join(folder, 'user/User'), { recursive: true });
  mkdirSync(join(folder, 'talk'));
  writeFileSync(file, words.source);
  writeFileSync(join(folder, 'user/User/settings.json'), JSON.stringify(SETTINGS));
  installInto(join(folder, 'extensions'), language);
  const executablePath = await findVSCode();
  const launch = () =>
    _electron.launch({
      executablePath,
      env: cleanEnv(),
      args: [
        `--user-data-dir=${join(folder, 'user')}`,
        `--extensions-dir=${join(folder, 'extensions')}`,
        ...['--locale', language, '--disable-workspace-trust', '--no-sandbox', '--disable-gpu'],
        ...['--skip-welcome', '--skip-release-notes', '--force-device-scale-factor=1'],
        ...[join(folder, 'talk'), file],
      ],
    });
  try {
    // 言語パックは、1 回目の起動で登録され、2 回目から効く
    if (language !== 'en') {
      const first = await launch();
      await (await first.firstWindow({ timeout: 60_000 })).waitForTimeout(8000);
      await first.close();
    }
    const app = await launch();
    try {
      const window = await app.firstWindow({ timeout: 60_000 });
      const frame = await app.browserWindow(window);
      await frame.evaluate((w) => w.setSize(1200, 640));
      await window.getByRole('button', { name: words.open }).first().waitFor({ timeout: 40_000 });
      await window.keyboard.press('Control+b');
      await addOverlay(window);
      await window.waitForTimeout(1500);
      await recordGif(window, join(root, 'docs/images', words.out), () => perform(window, words));
    } finally {
      await app.close();
    }
  } finally {
    rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
}

// 同時に撮ると、フォーカスを取り合う
for (const language of ['en', 'ja'] as const)
  if (!process.argv[2] || process.argv[2] === language) await record(language);
