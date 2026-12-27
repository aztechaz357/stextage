import { randomBytes } from 'node:crypto';
import { type Stats, unwatchFile, watchFile } from 'node:fs';
import { readFile, realpath } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, isAbsolute, join, relative, sep } from 'node:path';
import { text } from 'node:stream/consumers';
import type { ExportResult, LiveDocument } from '../app/live.ts';
import { imageIn, ROOT } from '../core/images.ts';
import { inkPath } from '../core/paths.ts';

/** 保存されたかを見る間隔（ミリ秒） */
const WATCH_INTERVAL = 200;
const HOST = '127.0.0.1';

const TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

export interface Options {
  /** 発表にする Markdown */
  file: string;
  /** 画像を読んでよいフォルダ。file を含む */
  folder: string;
  /** 作ったアプリのファイル。パスから中身を引く */
  app: Map<string, Uint8Array>;
  port: number;
  /** ブラウザで作った HTML を受け取る。書き出すときだけ渡す */
  onExport?: (result: ExportResult) => void;
}

export interface Server {
  url: string;
  close(): void;
}

// @trace SPEC-PLACE-011 SPEC-PLACE-013
/** 発表を見せるサーバーを、このパソコンの中だけに向けて動かし、そのアドレスを返す */
export async function serve(options: Options): Promise<Server> {
  const { file, folder, app, port, onExport } = options;
  // ほかの利用者やほかのページが、番号だけを当てて読めないようにする
  const base = `/${randomBytes(16).toString('hex')}/`;
  const viewers = new Set<ServerResponse>();
  const path = ROOT + relative(folder, file).split(sep).join('/');

  async function current(): Promise<string> {
    const ink = await readFile(inkPath(file), 'utf8').catch(() => undefined);
    const document: LiveDocument = {
      path,
      text: await readFile(file, 'utf8'),
      ...(ink !== undefined && { ink }),
    };
    return `data: ${JSON.stringify(document)}\n\n`;
  }

  const onChange = async ({ mtimeMs, nlink }: Stats) => {
    // 消えている間は、最後の内容を見せ続ける
    if (nlink === 0 || mtimeMs === 0) return;
    const event = await current().catch(() => undefined);
    if (event) for (const viewer of viewers) viewer.write(event);
  };

  async function answer(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const { port } = server.address() as AddressInfo;
    // ほかのサイトが、自分の名前をこのパソコンに向けて読むのを防ぐ
    if (![`${HOST}:${port}`, `localhost:${port}`].includes(request.headers.host ?? ''))
      return end(response, 403);
    const [url = ''] = (request.url ?? '').split('?');
    if (!url.startsWith(base)) return end(response, 404);
    const name = url.slice(base.length) || 'index.html';
    if (request.method === 'POST' && name === 'export' && onExport) {
      onExport(JSON.parse(await text(request)));
      return end(response, 204);
    }
    if (request.method !== 'GET') return end(response, 404);
    if (name === 'events') {
      response.writeHead(200, { ...HEADERS, 'Content-Type': 'text/event-stream' });
      viewers.add(response);
      response.on('close', () => viewers.delete(response));
      response.write(await current());
      return;
    }
    if (name.startsWith('files/')) {
      const image = await readImage(folder, name.slice('files/'.length));
      return image ? end(response, 200, image.type, image.data) : end(response, 404);
    }
    const data = app.get(name);
    return data ? end(response, 200, TYPES[extname(name)], data) : end(response, 404);
  }

  const server = createServer((request, response) => {
    answer(request, response).catch(() => {
      if (response.headersSent) response.end();
      else end(response, 500);
    });
  });
  await new Promise<void>((done, fail) => {
    server.once('error', fail);
    server.listen(port, HOST, done);
  });
  watchFile(file, { interval: WATCH_INTERVAL }, (stats) => void onChange(stats));
  server.on('close', () => unwatchFile(file));
  return {
    url: `http://${HOST}:${(server.address() as AddressInfo).port}${base}`,
    close() {
      server.close();
      server.closeAllConnections();
    },
  };
}

const HEADERS = {
  'Cache-Control': 'no-store',
  'Cross-Origin-Resource-Policy': 'same-origin',
  // Web 上の画像を読むときに、合言葉の入ったアドレスを渡さない
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};

function end(
  response: ServerResponse,
  status: number,
  type = 'text/plain',
  data?: Uint8Array,
): void {
  response.writeHead(status, { ...HEADERS, 'Content-Type': type });
  response.end(data);
}

// @trace SPEC-PLACE-012
async function readImage(folder: string, encoded: string) {
  try {
    const image = imageIn(decodeURIComponent(encoded));
    if (!image) return;
    const [top, target] = await Promise.all([realpath(folder), realpath(join(folder, image.path))]);
    // フォルダの外を指すリンクは、たどらない
    if (!isInside(top, target)) return;
    return { data: await readFile(target), type: image.type };
  } catch {
    // ないファイルは、画面のほうで知らせる
    return;
  }
}

export function isInside(folder: string, target: string): boolean {
  const path = relative(folder, target);
  return path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path);
}
