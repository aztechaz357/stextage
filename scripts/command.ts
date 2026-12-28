/** 使い方: `npm run command`。コマンドを `command/dist` に作り、`command/stextage.tgz` にまとめる。 */
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from 'vite';
import { contentSecurityPolicy, inlineFonts, playerScript } from '../vite.config.ts';

const root = resolve(import.meta.dirname, '..');
const source = join(root, 'command');
const out = join(source, 'dist');
rmSync(out, { recursive: true, force: true });

/** ブラウザで開く画面。公開しているページと同じものに、保存を知る仕組みを加える */
const app = build({
  root,
  configFile: false,
  logLevel: 'warn',
  base: './',
  plugins: [
    playerScript(),
    contentSecurityPolicy("'self'"),
    {
      name: 'live',
      transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'stextage-live' } }],
    },
  ],
  build: {
    outDir: join(out, 'app'),
    chunkSizeWarningLimit: 3000,
    license: { fileName: 'licenses.md' },
    assetsInlineLimit: inlineFonts,
  },
});
/** ターミナルで動く部分 */
const main = build({
  root,
  configFile: false,
  logLevel: 'warn',
  publicDir: false,
  build: {
    outDir: out,
    emptyOutDir: false,
    target: 'node22',
    ssr: 'src/command/main.ts',
    rolldownOptions: { output: { entryFileNames: 'stextage.js', banner: '#!/usr/bin/env node' } },
  },
});
await Promise.all([app, main]);

cpSync(join(source, 'package.json'), join(out, 'package.json'));
cpSync(join(root, 'LICENSE'), join(out, 'LICENSE'));
const { version } = JSON.parse(readFileSync(join(source, 'package.json'), 'utf8'));
execFileSync('npm', ['pack', '--silent'], { cwd: out, shell: process.platform === 'win32' });
renameSync(join(out, `stextage-${version}.tgz`), join(source, 'stextage.tgz'));
