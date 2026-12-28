import { type ChildProcess, execFile, spawn } from 'node:child_process';
import { cp, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { get } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { test as base, expect } from '@playwright/test';

const root = resolve(import.meta.dirname, '../..');
const command = join(root, 'command/dist/stextage.js');

interface Fixtures {
  folder: string;
  /** docs/talk.md を開いたコマンドの、発表のアドレス */
  url: string;
}

const test = base.extend<Fixtures>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright は、最初の引数に分割代入を求める
  folder: async ({}, use) => {
    const dir = await mkdtemp(join(tmpdir(), 'stextage-command-'));
    await cp(join(root, 'tests/vscode/fixtures'), dir, { recursive: true });
    await use(dir);
    await rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  },
  url: async ({ folder }, use) => {
    const running = spawn(process.execPath, [command, 'docs/talk.md', '--no-open'], {
      cwd: join(folder, 'workspace'),
    });
    await use(await addressOf(running));
    running.kill();
  },
});

const addressOf = (running: ChildProcess) =>
  new Promise<string>((done, fail) => {
    let said = '';
    const read = (data: Buffer) => {
      said += data;
      const [address] = /http:\S+/.exec(said) ?? [];
      if (address) done(address);
    };
    running.stdout?.on('data', read);
    running.stderr?.on('data', read);
    running.on('exit', () => fail(new Error(said)));
  });

// @verifies SPEC-PLACE-010 SPEC-PLACE-011 SPEC-PLACE-012
test('ST-COMMAND-01 コマンドで開き、保存するたびに、いまの場面のまま新しい内容に変わる', async ({
  page,
  folder,
  url,
}) => {
  const file = join(folder, 'workspace/docs/talk.md');
  const memo = { index: 0, title: 'Talk', color: 'red', size: 28, text: 'kept', x: 10, y: 10 };
  await writeFile(
    join(folder, 'workspace/docs/talk.ink.json'),
    JSON.stringify({ version: 1, marks: [memo] }),
  );
  await page.goto(url);
  const viewport = page.locator('.viewport');
  await expect(page.locator('[data-current] h1')).toHaveText('Talk');
  await expect(page.locator('.memo')).toHaveText('kept');
  // フォルダの中の画像だけを出す
  await expect(page.locator('img[alt="inside"]')).toHaveAttribute('src', /^data:image\/svg/);
  await expect(page.locator('.notice')).toContainText('outside.svg');

  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('l');
  await expect(page.locator('[data-current] h2')).toHaveText('Second');
  const text = await readFile(file, 'utf8');
  await writeFile(file, text.replace('## Second', '## Added\n\n## Second\n\nChanged.'));
  await expect(page.locator('[data-current] p').first()).toHaveText('Changed.');
  await expect(page.locator('[data-current] h2')).toHaveText('Second');
  await expect(viewport).toHaveCount(1);
  await expect(viewport).toHaveAttribute('data-stop', '2');
  await expect(viewport).toHaveAttribute('data-laser');
  await expect(page.locator('#laser')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.memo')).toHaveText('kept');

  // 別のファイルに書いてから置き換えるエディタもある
  await writeFile(`${file}.tmp`, text.replace('## Second', '## Second\n\nReplaced.'));
  await rename(`${file}.tmp`, file);
  await expect(page.locator('[data-current] p').first()).toHaveText('Replaced.');
  await expect(viewport).toHaveAttribute('data-stop', '1');
});

const ask = (url: string, path?: string, host?: string) =>
  new Promise<number | undefined>((done, fail) => {
    const { hostname, port, pathname } = new URL(url);
    // URL を整えずに送り、.. をそのまま届ける
    const options = { hostname, port, path: path ?? pathname, headers: host ? { host } : {} };
    get(options, (response) => {
      response.resume();
      done(response.statusCode);
    }).on('error', fail);
  });

// @verifies SPEC-POINT-035 SPEC-PLACE-011
test('ST-BOX-05 囲んでいる間に保存しても、同じ所を囲んだまま新しい内容に変わる', async ({
  page,
  folder,
  url,
}) => {
  const file = join(folder, 'workspace/docs/talk.md');
  await writeFile(file, '# Talk\n\n<!-- box -->\nOne\n\n<!-- box -->\nTwo\n');
  await page.goto(url);
  await expect(page.locator('[data-current] p').last()).toHaveText('Two');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const box = page.locator('.box rect');
  await expect(box).toHaveCount(1);
  await writeFile(file, '# Talk\n\n<!-- box -->\nOne\n\n<!-- box -->\nChanged and longer\n');
  const text = page.locator('[data-current] p').last();
  await expect(text).toHaveText('Changed and longer');
  await expect(page.locator('.viewport')).toHaveCount(1);
  await expect(box).toHaveCount(1);
  const [line, inner] = [await box.boundingBox(), await text.boundingBox()];
  expect(line?.y).toBeLessThan(inner?.y ?? 0);
  expect((line?.y ?? 0) + (line?.height ?? 0)).toBeGreaterThan(inner?.y ?? 0);
  // 印が減ったら、残った最後の囲みにする
  await writeFile(file, '# Talk\n\n<!-- box -->\nOne\n\nPlain\n');
  await expect(text).toHaveText('Plain');
  await expect(box).toHaveCount(1);
});

// @verifies SPEC-PLACE-012 SPEC-PLACE-013
test('ST-COMMAND-02 合言葉のない URL・ほかの名前での接続・フォルダの外のファイルを断る', async ({
  url,
}) => {
  const { hostname, port, pathname } = new URL(url);
  expect(hostname).toBe('127.0.0.1');
  expect(await ask(url)).toBe(200);
  expect(await ask(url, pathname, `localhost:${port}`)).toBe(200);
  expect(await ask(url, pathname, `example.com:${port}`)).toBe(403);
  expect(await ask(url, '/')).toBe(404);
  expect(await ask(url, '/index.html')).toBe(404);
  const files = `${pathname}files/root`;
  expect(await ask(url, `${files}/images/dot.svg`)).toBe(200);
  for (const path of [
    `${files}/docs/talk.md`,
    `${files}/images/none.svg`,
    `${files}/../outside.svg`,
    `${files}/%2e%2e/outside.svg`,
    `${files}/..%2foutside.svg`,
    `${files}/..%5coutside.svg`,
    `${files}/%`,
    `${pathname}../package.json`,
    `${pathname}%2e%2e/stextage.js`,
  ])
    expect([path, await ask(url, path)]).toEqual([path, 404]);
});

/** 英語で動かし、終わるのを待つ */
const runIn = (cwd: string, args: string[], more: NodeJS.ProcessEnv = {}) => {
  const env = { ...process.env, LC_ALL: 'en_US.UTF-8', LANG: 'en_US.UTF-8', ...more };
  return promisify(execFile)(process.execPath, [command, ...args], { cwd, env }).then(
    ({ stdout, stderr }) => ({ code: 0, said: stdout + stderr }),
    (error) => ({ code: error.code, said: error.stderr }),
  );
};

// @verifies SPEC-PLACE-010
test('ST-COMMAND-03 使い方と版を出し、開けないファイルのときは理由を出して終わる', async ({
  folder,
}) => {
  const run = (...args: string[]) => runIn(folder, args);
  const { version } = JSON.parse(await readFile(join(root, 'command/package.json'), 'utf8'));
  expect(await run('--version')).toEqual({ code: 0, said: `${version}\n` });
  expect(await run('--help')).toEqual({ code: 0, said: expect.stringContaining('--no-open') });
  expect(await run()).toEqual({ code: 1, said: expect.stringContaining('stextage') });
  expect(await run('none.md')).toEqual({ code: 1, said: expect.stringContaining('none.md') });
  expect(await run('workspace')).toEqual({ code: 1, said: expect.stringContaining('workspace') });
  expect(await run('--wrong')).toEqual({ code: 1, said: expect.stringContaining('--wrong') });
});

// @verifies SPEC-PLACE-014 SPEC-PLACE-015 SPEC-PLACE-016
test('ST-COMMAND-04 窓を出さずに HTML に書き出し、書き込みは選んだときだけ含める', async ({
  page,
  folder,
}) => {
  const workspace = join(folder, 'workspace');
  const memo = { index: 0, title: 'Talk', color: 'red', size: 28, text: 'kept', x: 10, y: 10 };
  await writeFile(
    join(workspace, 'docs/talk.ink.json'),
    JSON.stringify({ version: 1, marks: [memo] }),
  );

  const plain = await runIn(workspace, ['docs/talk.md', '--export', 'out.html']);
  expect(plain).toEqual({ code: 0, said: expect.stringContaining('out.html') });
  // 出せない画像と、含めなかった書き込みを知らせる
  expect(plain.said).toContain('outside.svg');
  expect(plain.said).toContain('--with-ink');
  const html = await readFile(join(workspace, 'out.html'), 'utf8');
  expect(html).not.toContain('SECRET NOTE');
  expect(html).not.toContain('kept');

  await page.goto(pathToFileURL(join(workspace, 'out.html')).href);
  await expect(page.locator('[data-current] h1')).toHaveText('Talk');
  await expect(page.locator('img[alt="inside"]')).toHaveAttribute('src', /^data:image\/svg/);
  await expect(page.locator('svg').filter({ hasText: 'Goal' }).first()).toBeAttached();
  await expect(page.locator('.memo')).toHaveCount(0);

  const args = ['docs/talk.md', '--export', 'out.html', '--with-ink'];
  const inked = await runIn(workspace, args);
  expect(inked.code).toBe(0);
  expect(inked.said).not.toContain('--with-ink');
  await page.reload();
  await expect(page.locator('.memo')).toHaveText('kept');
});

// @verifies SPEC-PLACE-014 SPEC-PLACE-016
test('ST-COMMAND-05 書き出せないときは、理由を出して失敗として終わり、文書を上書きしない', async ({
  folder,
}) => {
  const workspace = join(folder, 'workspace');
  const file = join(workspace, 'docs/talk.md');
  const text = await readFile(file, 'utf8');
  const fails = async (said: string, args: string[], env?: NodeJS.ProcessEnv) =>
    expect(await runIn(workspace, args, env)).toEqual({
      code: 1,
      said: expect.stringContaining(said),
    });
  await writeFile(join(workspace, 'empty.md'), '');
  await writeFile(join(workspace, 'broken.md'), '# Broken');
  await writeFile(join(workspace, 'broken.ink.json'), '{');
  await Promise.all([
    fails('.html', ['docs/talk.md', '--export', 'docs/talk.md']),
    fails('none', ['docs/talk.md', '--export', 'none/out.html']),
    fails('no-browser', ['docs/talk.md', '--export', 'a.html'], { STEXTAGE_BROWSER: 'no-browser' }),
    // すぐに終わってしまうブラウザ
    fails('STEXTAGE_BROWSER', ['docs/talk.md', '--export', 'b.html'], {
      STEXTAGE_BROWSER: process.execPath,
    }),
    fails('--export', ['docs/talk.md', '--with-ink']),
  ]);
  await fails('empty.md', ['empty.md', '--export', 'c.html']);
  await fails('broken.ink.json', ['broken.md', '--export', 'd.html', '--with-ink']);
  expect(await readFile(file, 'utf8')).toBe(text);
  expect((await readdir(workspace)).filter((name) => name.endsWith('.html'))).toEqual([]);
});
