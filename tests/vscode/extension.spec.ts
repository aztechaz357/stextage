import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import {
  test as base,
  type ElectronApplication,
  _electron as electron,
  expect,
  type FrameLocator,
  type Page,
} from '@playwright/test';
import { downloadAndUnzipVSCode } from '@vscode/test-electron';

const root = resolve(import.meta.dirname, '../..');

/** CI では、対応するいちばん古い版を取り寄せる。手元では、入っている VS Code を別の設定で動かす */
async function findVSCode(): Promise<string> {
  if (process.env.CI) {
    const { engines } = JSON.parse(await readFile(join(root, 'vscode/package.json'), 'utf8'));
    return downloadAndUnzipVSCode(engines.vscode.replace('^', ''));
  }
  if (process.env.VSCODE_PATH) return process.env.VSCODE_PATH;
  if (process.platform !== 'win32')
    throw new Error('VSCODE_PATH に VS Code の場所を入れてください');
  const [command] = execFileSync('where.exe', ['code'], { encoding: 'utf8' }).split(/\r?\n/);
  return join(dirname(command ?? ''), '../Code.exe');
}

interface Fixtures {
  app: ElectronApplication;
  window: Page;
  folder: string;
}

const test = base.extend<Fixtures>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright は、最初の引数に分割代入を求める
  folder: async ({}, use) => {
    const dir = await mkdtemp(join(tmpdir(), 'zoomd-vscode-'));
    await cp(join(root, 'tests/vscode/fixtures'), join(dir, 'files'), { recursive: true });
    await use(dir);
    await rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  },
  app: async ({ folder }, use) => {
    const settings = {
      'files.simpleDialog.enable': true,
      'files.autoSave': 'off',
      'workbench.startupEditor': 'none',
      'telemetry.telemetryLevel': 'off',
      'update.mode': 'none',
      'chat.disableAIFeatures': true,
    };
    await mkdir(join(folder, 'user/User'), { recursive: true });
    await writeFile(join(folder, 'user/User/settings.json'), JSON.stringify(settings));
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !/^(ELECTRON_|VSCODE_)/.test(key)),
    ) as Record<string, string>;
    const app = await electron.launch({
      executablePath: await findVSCode(),
      env,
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
  await window.getByRole('button', { name: 'Open with zoomd' }).first().click({ timeout: 40_000 });
  const talk = window.frameLocator('iframe.webview.ready').frameLocator('#active-frame');
  await expect(talk.locator('.viewport')).toBeVisible();
  // 開いてすぐに、キーで発表を動かせる
  await expect
    .poll(async () => ({
      window: await window.evaluate(() => document.hasFocus()),
      active: await window.evaluate(() => document.activeElement?.className),
      talk: await talk.locator('body').evaluate(() => document.hasFocus()),
    }))
    .toEqual({ window: true, active: expect.stringContaining('webview'), talk: true });
  return talk;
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
  await talk.getByRole('button', { name: 'Laser' }).click();
  await expect(talk.locator('.viewport')).toHaveAttribute('data-laser');
  await expect(talk.getByRole('button', { name: 'Laser' })).toHaveAttribute('aria-pressed', 'true');
});

// @verifies SPEC-PLACE-002
test('ST-VSCODE-02 保存しなくても直した内容に変わり、いまの場面と使っている機能を保つ', async ({
  window,
}) => {
  const talk = await openTalk(window);
  await window.keyboard.press('ArrowRight');
  await window.keyboard.press('s');
  await expect(talk.locator('[data-current] h2')).toHaveText('Second');

  // 先頭に場面を足すと、順番は 1 つ後ろにずれる
  await window.locator('.monaco-editor .view-lines').first().click();
  await window.keyboard.press('Control+Home');
  await window.keyboard.type('# New\n\n');
  await expect(talk.locator('.counter')).toHaveText('3 / 4');
  await expect(talk.locator('[data-current] h2')).toHaveText('Second');
  await expect(talk.locator('.viewport')).toHaveAttribute('data-spotlight', 'text');
  await expect(talk.locator('.viewport')).toHaveCount(1);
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
