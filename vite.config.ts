import { fileURLToPath } from 'node:url';
import { build, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** 書き出す HTML に入れる再生のプログラムを、1 つの文字列にまとめて渡す */
function playerScript(): Plugin {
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
        build: { write: false, lib: { entry, formats: ['iife'], name: 'zoomd' } },
      });
      const [bundle] = Array.isArray(result) ? result : [result];
      if (!bundle || !('output' in bundle)) throw new Error('再生のプログラムを作れない');
      return `export default ${JSON.stringify(bundle.output[0].code)}`;
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [playerScript()],
  build: { license: { fileName: 'licenses.md' }, chunkSizeWarningLimit: 3000 },
  test: { include: ['src/**/*.test.ts'] },
});
