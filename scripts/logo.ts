/** 使い方: `npm run logo`。`src/app/icon.svg` から、PNG の画像を作り直す。 */
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const root = resolve(import.meta.dirname, '..');
const icon = readFileSync(join(root, 'src/app/icon.svg'), 'utf8');

const IMAGES = [
  // スマートフォンのホーム画面と、VS Code の拡張機能
  { file: 'icon.png', width: 256, height: 256, html: icon, css: 'svg { display: block }' },
  // SNS でリンクを貼ったとき
  {
    file: 'social.png',
    width: 1200,
    height: 630,
    html: `${icon}<div><h1>Stextage</h1><p>Zooming presentations<br>from Markdown</p></div>`,
    css: `body { display: flex; gap: 64px; align-items: center; justify-content: center; height: 100vh;
        background: #dfe5e3; color: #12454a; font-family: 'Segoe UI', sans-serif }
      svg { width: 300px; filter: drop-shadow(0 12px 28px rgb(18 69 74 / 25%)) }
      h1 { margin: 0; font-size: 150px; line-height: 1; letter-spacing: -4px }
      p { margin: 28px 0 0; font-size: 46px; line-height: 1.3 }`,
  },
];

mkdirSync(join(root, 'public'), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
for (const { file, width, height, html, css } of IMAGES) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<style>body { margin: 0 } ${css}</style>${html}`);
  await page.screenshot({ path: join(root, 'public', file), omitBackground: true });
}
await browser.close();
