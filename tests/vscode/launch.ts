import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { downloadAndUnzipVSCode } from '@vscode/test-electron';

const root = resolve(import.meta.dirname, '../..');

/** CI では、対応するいちばん古い版を取り寄せる。手元では、入っている VS Code を別の設定で動かす */
export async function findVSCode(): Promise<string> {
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

/** VS Code の中から動かしたときに、その設定を引き継がないようにする */
export const cleanEnv = () =>
  Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^(ELECTRON_|VSCODE_)/.test(key)),
  ) as Record<string, string>;
