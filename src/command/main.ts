import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { pickLanguage } from '../app/messages.ts';
import { inkPath } from '../core/paths.ts';
import { BrowserEnded, findBrowser } from './browser.ts';
import { exportFile } from './export.ts';
import { isInside, type Options, serve } from './server.ts';

const english = {
  usage: `Usage: stextage <file.md> [options]

Opens a Markdown file as a presentation in your browser, and shows the changes each time you save.

Options:
  --port <number>  Port to use (default: any free one)
  --no-open        Print the address without opening the browser
  --export <file.html>
                   Write the presentation to one HTML file and end. An existing file is replaced.
                   Uses Chrome or Edge without showing a window
  --with-ink       With --export, include what you wrote on the canvas and saved
  -h, --help       Show this help
  -v, --version    Show the version

Environment:
  STEXTAGE_BROWSER    Path of the browser to use with --export
`,
  opened: (file: string, url: string) => `${file}: ${url}\nPress Ctrl+C to stop.`,
  notFile: (file: string) => `${file} is not a file that can be opened.`,
  badPort: (port: string) => `${port} is not a port number.`,
  failed: (reason: string) => `Could not start: ${reason}`,
  exported: (output: string) => `Wrote ${output}`,
  exportFailed: (file: string, reason: string) => `Could not export ${file}: ${reason}`,
  notHtml: (output: string) => `The name after --export must end in .html: ${output}`,
  onlyExport: '--with-ink is only for use with --export.',
  noFolder: (folder: string) => `There is no folder ${folder}`,
  noBrowser: (path: string | undefined) =>
    path
      ? `STEXTAGE_BROWSER does not exist: ${path}`
      : 'Chrome or Edge is needed to export. If it is installed elsewhere, set its path in STEXTAGE_BROWSER.',
  browserEnded: (reason: string) =>
    `${reason} (if the browser does not work, set another one in STEXTAGE_BROWSER)`,
  inkLeftOut: (ink: string) => `${ink} was left out. Add --with-ink to include it.`,
};
const japanese: typeof english = {
  usage: `使い方: stextage <ファイル.md> [オプション]

Markdown のファイルを発表としてブラウザで開き、保存するたびに変化を見せます。

オプション:
  --port <番号>    使うポート（書かなければ、空いているもの）
  --no-open        ブラウザを開かず、アドレスだけを出す
  --export <ファイル.html>
                   発表を 1 つの HTML に書き出して終わる。同じ名前のファイルは置き換える。
                   Chrome か Edge を、窓を出さずに使う
  --with-ink       --export のときに、面の上に書いて保存したものも含める
  -h, --help       この使い方を出す
  -v, --version    版を出す

環境変数:
  STEXTAGE_BROWSER    --export で使うブラウザのパス
`,
  opened: (file, url) => `${file}: ${url}\nCtrl+C で終わります。`,
  notFile: (file) => `${file} は、開けるファイルではありません。`,
  badPort: (port) => `${port} は、ポートの番号ではありません。`,
  failed: (reason) => `始められませんでした: ${reason}`,
  exported: (output) => `${output} に書き出しました。`,
  exportFailed: (file, reason) => `${file} を書き出せませんでした: ${reason}`,
  notHtml: (output) => `--export の後の名前は、.html で終わるものにしてください: ${output}`,
  onlyExport: '--with-ink は、--export と一緒に使います。',
  noFolder: (folder) => `フォルダ ${folder} がありません`,
  noBrowser: (path) =>
    path
      ? `STEXTAGE_BROWSER のファイルがありません: ${path}`
      : '書き出しには、Chrome か Edge が要ります。別の場所に入っているときは、STEXTAGE_BROWSER にパスを入れてください。',
  browserEnded: (reason) =>
    `${reason}（ブラウザが動かないときは、STEXTAGE_BROWSER で別のものを選べます）`,
  inkLeftOut: (ink) => `${ink} は含めていません。含めるときは --with-ink を付けます。`,
};

const locale =
  process.env.LC_ALL ||
  process.env.LC_MESSAGES ||
  process.env.LANG ||
  Intl.DateTimeFormat().resolvedOptions().locale;
const language = pickLanguage(null, null, locale.replace('_', '-'));
const messages = language === 'ja' ? japanese : english;

function fail(reason: string): never {
  console.error(reason);
  process.exit(1);
}

function readOptions() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        port: { type: 'string', default: '0' },
        'no-open': { type: 'boolean' },
        export: { type: 'string' },
        'with-ink': { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
      },
    });
  } catch (error) {
    return fail(`${reasonOf(error)}\n\n${messages.usage}`);
  }
}

const reasonOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

// @trace SPEC-PLACE-010
async function main(): Promise<void> {
  const { values, positionals } = readOptions();
  const here = import.meta.dirname;
  if (values.help) return void process.stdout.write(messages.usage);
  if (values.version) {
    const { version } = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8'));
    return console.log(version);
  }
  const [name, ...others] = positionals;
  if (!name || others.length) return fail(messages.usage);
  const file = resolve(name);
  if (!statSync(file, { throwIfNoEntry: false })?.isFile()) return fail(messages.notFile(name));
  const port = Number(values.port);
  if (!Number.isInteger(port) || port < 0 || port > 65535)
    return fail(messages.badPort(values.port));

  const folder = isInside(process.cwd(), file) ? process.cwd() : dirname(file);
  const app = readApp(join(here, 'app'));
  if (values.export !== undefined)
    return runExport(name, { file, folder, app }, values.export, values['with-ink']);
  if (values['with-ink']) return fail(messages.onlyExport);
  const { url } = await serve({ file, folder, app, port });
  console.log(messages.opened(name, url));
  if (!values['no-open']) openBrowser(url);
}

// @trace SPEC-PLACE-014 SPEC-PLACE-015 SPEC-PLACE-016
async function runExport(
  name: string,
  source: Pick<Options, 'file' | 'folder' | 'app'>,
  output: string,
  withInk: boolean,
): Promise<void> {
  if (!/\.html?$/i.test(output)) return fail(messages.notHtml(output));
  const parent = dirname(resolve(output));
  if (!existsSync(parent)) return fail(messages.exportFailed(name, messages.noFolder(parent)));
  const browser = findBrowser();
  if (!browser)
    return fail(messages.exportFailed(name, messages.noBrowser(process.env.STEXTAGE_BROWSER)));
  try {
    const warnings = await exportFile({ ...source, browser, output, withInk, language });
    for (const warning of warnings) console.error(warning);
  } catch (error) {
    const reason = reasonOf(error);
    return fail(
      messages.exportFailed(
        name,
        error instanceof BrowserEnded ? messages.browserEnded(reason) : reason,
      ),
    );
  }
  const ink = inkPath(source.file);
  if (!withInk && existsSync(ink)) console.error(messages.inkLeftOut(basename(ink)));
  console.log(messages.exported(output));
}

function readApp(folder: string): Map<string, Uint8Array> {
  const files = readdirSync(folder, { recursive: true, encoding: 'utf8' });
  return new Map(
    files
      .filter((file) => statSync(join(folder, file)).isFile())
      .map((file) => [file.split(sep).join('/'), readFileSync(join(folder, file))]),
  );
}

/** 開けなくても、アドレスは出してあるので続ける */
function openBrowser(url: string): void {
  const [command, ...args] =
    process.platform === 'win32'
      ? ['rundll32', 'url.dll,FileProtocolHandler', url]
      : [process.platform === 'darwin' ? 'open' : 'xdg-open', url];
  spawn(command as string, args, { stdio: 'ignore', detached: true })
    .on('error', () => {})
    .unref();
}

// Ctrl+C でも、窓のないブラウザを残さない
process.once('SIGINT', () => process.exit(130));

main().catch((error) => fail(messages.failed(reasonOf(error))));
