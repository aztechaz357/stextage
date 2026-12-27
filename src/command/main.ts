import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { pickLanguage } from '../app/messages.ts';
import { isInside, serve } from './server.ts';

const english = {
  usage: `Usage: zoomd <file.md> [options]

Opens a Markdown file as a presentation in your browser, and shows the changes each time you save.

Options:
  --port <number>  Port to use (default: any free one)
  --no-open        Print the address without opening the browser
  -h, --help       Show this help
  -v, --version    Show the version
`,
  opened: (file: string, url: string) => `${file}: ${url}\nPress Ctrl+C to stop.`,
  notFile: (file: string) => `${file} is not a file that can be opened.`,
  badPort: (port: string) => `${port} is not a port number.`,
  failed: (reason: string) => `Could not start: ${reason}`,
};
const japanese: typeof english = {
  usage: `使い方: zoomd <ファイル.md> [オプション]

Markdown のファイルを発表としてブラウザで開き、保存するたびに変化を見せます。

オプション:
  --port <番号>    使うポート（書かなければ、空いているもの）
  --no-open        ブラウザを開かず、アドレスだけを出す
  -h, --help       この使い方を出す
  -v, --version    版を出す
`,
  opened: (file, url) => `${file}: ${url}\nCtrl+C で終わります。`,
  notFile: (file) => `${file} は、開けるファイルではありません。`,
  badPort: (port) => `${port} は、ポートの番号ではありません。`,
  failed: (reason) => `始められませんでした: ${reason}`,
};

const locale =
  process.env.LC_ALL ||
  process.env.LC_MESSAGES ||
  process.env.LANG ||
  Intl.DateTimeFormat().resolvedOptions().locale;
const messages = pickLanguage(null, null, locale.replace('_', '-')) === 'ja' ? japanese : english;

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
  const url = await serve({ file, folder, app: readApp(join(here, 'app')), port });
  console.log(messages.opened(name, url));
  if (!values['no-open']) openBrowser(url);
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

main().catch((error) => fail(messages.failed(reasonOf(error))));
