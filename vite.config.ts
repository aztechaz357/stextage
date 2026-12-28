import { fileURLToPath } from 'node:url';
import { build, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** 書き出す HTML に入れる再生のプログラムを、1 つの文字列にまとめて渡す */
export function playerScript(): Plugin {
  const id = '\0virtual:player';
  const entry = fileURLToPath(new URL('src/viewer/exported.ts', import.meta.url));
  return {
    name: 'player-script',
    resolveId: (source) => (source === 'virtual:player' ? id : undefined),
    async load(source) {
      if (source !== id) return;
      const result = await build({
        configFile: false,
        logLevel: 'warn',
        build: { write: false, lib: { entry, formats: ['iife'], name: 'stextage' } },
      });
      const [bundle] = Array.isArray(result) ? result : [result];
      if (!bundle || !('output' in bundle)) throw new Error('再生のプログラムを作れない');
      return `export default ${JSON.stringify(bundle.output[0].code)}`;
    },
  };
}

/** フォントは、書き出す HTML にも入れられるよう、CSS の中に埋め込む */
export const inlineFonts = (file: string) => (file.endsWith('.woff2') ? true : undefined);

// @trace SPEC-PRIVACY-001 SPEC-PRIVACY-002
/**
 * 作ったページから、外へ通信できないようにする（Web 上の画像を読むことだけは許す）。
 * コマンドで開くページは、保存を知るために、開いたサーバーとだけ通信する
 */
export function contentSecurityPolicy(connect = "'none'"): Plugin {
  const policy = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    'img-src data: https: http:',
    "font-src 'self' data:",
    `connect-src ${connect}`,
    "form-action 'none'",
    "base-uri 'none'",
  ].join('; ');
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
        injectTo: 'head-prepend',
      },
    ],
  };
}

export default defineConfig({
  base: './',
  plugins: [playerScript(), contentSecurityPolicy()],
  build: {
    license: { fileName: 'licenses.md' },
    chunkSizeWarningLimit: 3000,
    assetsInlineLimit: inlineFonts,
  },
  test: {
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    coverage: {
      // 画面の部分は、Chrome でのテストで確かめる
      include: ['src/core/**/*.ts'],
      reporter: ['text-summary', 'html', 'json-summary'],
    },
  },
});
