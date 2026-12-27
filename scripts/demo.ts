/** 使い方: `npm run demo`。README に置くデモの GIF を、英語と日本語で撮り直す。ffmpeg が要る。 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, type Page } from '@playwright/test';

const root = resolve(import.meta.dirname, '..');
const app = join(root, 'node_modules/.cache/demo');
const ORIGIN = 'http://zoomd.test';
const SIZE = { width: 960, height: 540 };
const FPS = 20;

const WORDS = {
  en: {
    file: 'demo.md',
    out: 'demo.gif',
    texts: ['Next', 'Spotlight', 'Laser pointer', 'Overview', 'Go there', 'Click'],
  },
  ja: {
    file: 'demo.ja.md',
    out: 'demo.ja.gif',
    texts: ['次へ', '強調', 'レーザー', '全体', 'そこへ移る', 'クリック'],
  },
} as const;

/** 撮影のためだけに重ねるもの: はじめに見せる Markdown と、押したキー */
const CSS = `
#toolbar { display: none !important; }
/* 重ねたものが、アプリへのマウスの動きを遮らないようにする */
#source, #key { pointer-events: none; }
#source { position: fixed; z-index: 10; inset: 0; overflow: hidden; margin: 0; padding: 36px 56px;
  background: #12262b; color: #e6efee; font: 20px/1.6 Consolas, "BIZ UDGothic", monospace;
  white-space: pre-wrap; transition: opacity 0.5s; }
#source b { color: #f0b84a; }
#key { position: fixed; z-index: 9; bottom: 18px; left: 20px; display: flex; gap: 10px; align-items: center;
  padding: 7px 16px 7px 8px; border-radius: 99px; background: rgb(18 38 43 / 88%); color: #fff;
  font: 17px system-ui, sans-serif; }
#key:empty { display: none; }
#key kbd { min-width: 16px; padding: 2px 9px; border-radius: 99px; background: #fff; color: #12262b;
  font: 700 17px system-ui, sans-serif; text-align: center; }`;

async function perform(
  page: Page,
  [next, spotlight, laser, overview, jump, click = '']: readonly string[],
) {
  const wait = (ms: number) => page.waitForTimeout(ms);
  const show = (label: string, text = '') =>
    page.evaluate(
      ([k, t]) => {
        const cap = document.createElement('kbd');
        cap.textContent = k ?? '';
        document.querySelector('#key')?.replaceChildren(cap, t ?? '');
      },
      [label, text],
    );
  const press = async (key: string, label: string, text: string | undefined, ms: number) => {
    await show(label, text);
    await page.keyboard.press(key);
    await wait(ms);
  };
  await wait(2200);
  await page.evaluate(() =>
    document.querySelector<HTMLElement>('#source')?.style.setProperty('opacity', '0'),
  );
  await wait(1700);
  await press('ArrowRight', '→', next, 2000);
  await press('s', 'S', spotlight, 1000);
  await press('ArrowRight', '→', spotlight, 800);
  await press('ArrowRight', '→', spotlight, 900);
  await press('ArrowRight', '→', next, 1900);
  await page.keyboard.press('s');
  await press('o', 'O', overview, 1900);
  await show(click, jump);
  await page.locator('.page', { has: page.locator('.diagram') }).click();
  await wait(1900);

  const boxes = await page.locator('.page[data-current] .diagram svg').boundingBox();
  if (!boxes) throw new Error('図が見つからない');
  const { x, y, width, height } = boxes;
  await page.mouse.move(x, y + height * 1.3);
  await press('l', 'L', laser, 200);
  for (let i = 0; i <= 70; i++) {
    const t = i / 70;
    await page.mouse.move(
      x + width * (0.03 + 0.94 * t),
      y + height * (0.5 + 0.35 * Math.sin(t * 19)),
    );
    await wait(16);
  }
  await wait(400);
  await page.keyboard.press('l');
  await press('o', 'O', overview, 2600);
}

async function record(language: keyof typeof WORDS): Promise<void> {
  const { file, out, texts } = WORDS[language];
  const source = readFileSync(join(root, 'examples', file), 'utf8').replace(
    /^---[\s\S]*?---\s*/,
    '',
  );
  const frames = mkdtempSync(join(tmpdir(), 'zoomd-demo-'));
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: SIZE });
    // サーバーを立てずに、作ったアプリのファイルをそのまま渡す
    await page.route(`${ORIGIN}/**`, (route) =>
      route.fulfill({ path: join(app, new URL(route.request().url()).pathname) }),
    );
    await page.goto(`${ORIGIN}/index.html?lang=${language}`);
    await page.addStyleTag({ content: CSS });
    await page.locator('#open-demo').click();
    await page.locator('.viewport').waitFor();
    await page.keyboard.press('o');
    await page.evaluate((text) => {
      const pre = document.createElement('pre');
      pre.id = 'source';
      for (const line of text.split('\n')) {
        const el = document.createElement(line.startsWith('#') ? 'b' : 'span');
        el.textContent = `${line}\n`;
        pre.append(el);
      }
      const key = document.createElement('div');
      key.id = 'key';
      document.body.append(pre, key);
    }, source);
    await page.waitForTimeout(2200);

    const client = await page.context().newCDPSession(page);
    const times: number[] = [];
    client.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      writeFileSync(join(frames, `${times.length}.png`), data, 'base64');
      times.push(metadata.timestamp ?? 0);
      void client.send('Page.screencastFrameAck', { sessionId });
    });
    await client.send('Page.startScreencast', { format: 'png' });
    await perform(page, texts);
    await client.send('Page.stopScreencast');
    const end = Date.now() / 1000;

    // 画面が変わったときだけ届くので、次が届くまでの時間だけ、同じ絵を見せる
    const list = times.map((t, i) => {
      const duration = Math.max(0.001, (times[i + 1] ?? end) - t);
      return `file '${i}.png'\nduration ${duration.toFixed(4)}`;
    });
    writeFileSync(join(frames, 'list.txt'), `${list.join('\n')}\nfile '${times.length - 1}.png'\n`);
    const target = join(root, 'docs/images', out);
    const filter = `fps=${FPS},split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`;
    execFileSync('ffmpeg', [
      ...['-y', '-loglevel', 'error', '-f', 'concat', '-i', join(frames, 'list.txt')],
      ...['-vf', filter, target],
    ]);
    const seconds = end - (times[0] ?? end);
    console.log(
      `${out}: ${seconds.toFixed(1)} 秒、${times.length} 枚、${(statSync(target).size / 1e6).toFixed(2)} MB`,
    );
  } finally {
    await browser.close();
    rmSync(frames, { recursive: true });
  }
}

mkdirSync(join(root, 'docs/images'), { recursive: true });
// 同時に撮ると、動きがぎこちなくなる
for (const language of ['en', 'ja'] as const) await record(language);
