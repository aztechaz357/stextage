import { type ChildProcess, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

/** 入っている Chrome か Edge を探す。STEXTAGE_BROWSER があれば、それだけを使う */
export function findBrowser(): string | undefined {
  const { env, platform } = process;
  if (env.STEXTAGE_BROWSER)
    return existsSync(env.STEXTAGE_BROWSER) ? env.STEXTAGE_BROWSER : undefined;
  return candidates(env, platform).find((path) => existsSync(path));
}

function candidates(env: NodeJS.ProcessEnv, platform: NodeJS.Platform): string[] {
  if (platform === 'win32') {
    const roots = [env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA];
    return [
      'Google/Chrome/Application/chrome.exe',
      'Microsoft/Edge/Application/msedge.exe',
    ].flatMap((path) => roots.flatMap((root) => (root ? [join(root, path)] : [])));
  }
  if (platform === 'darwin')
    return ['Google Chrome', 'Microsoft Edge', 'Chromium'].map(
      (name) => `/Applications/${name}.app/Contents/MacOS/${name}`,
    );
  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'];
  const folders = (env.PATH ?? '').split(delimiter).filter(Boolean);
  return [...names, 'microsoft-edge', 'microsoft-edge-stable'].flatMap((name) =>
    folders.map((folder) => join(folder, name)),
  );
}

/** ブラウザが、書き出す前に終わった */
export class BrowserEnded extends Error {}

export interface HiddenBrowser {
  /** 途中で終わったか、始められなかったら、失敗する */
  ended: Promise<never>;
  close(): Promise<void>;
}

// @trace SPEC-PLACE-014
/** 窓を出さずに開く。ふだん使っている設定や履歴には触れない */
export async function openHidden(browser: string, url: string): Promise<HiddenBrowser> {
  const profile = await mkdtemp(join(tmpdir(), 'stextage-'));
  const running = spawn(
    browser,
    [
      '--headless=new',
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--no-default-browser-check',
      // 発表に関係のない通信をさせない
      '--disable-background-networking',
      '--disable-component-update',
      '--disable-sync',
      url,
    ],
    { stdio: 'ignore' },
  );
  const stop = () => running.kill();
  process.once('exit', stop);
  const exited = exitOf(running);
  const ended = exited.then((reason): never => {
    throw new BrowserEnded(reason);
  });
  // close() の後に終わるのは、失敗ではない
  ended.catch(() => {});
  return {
    ended,
    async close() {
      stop();
      await exited;
      process.off('exit', stop);
      // 終わった直後は、まだファイルを放していないことがある。残っても、結果には関わらない
      await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }).catch(
        () => {},
      );
    },
  };
}

const exitOf = (running: ChildProcess) =>
  new Promise<string>((done) => {
    running.once('error', (error) => done(error.message));
    running.once('exit', (code, signal) => done(`exit ${code ?? signal}`));
  });
