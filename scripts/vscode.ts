/** 使い方: `npm run vscode`。VS Code の拡張機能を `vscode/dist` に作り、`vscode/stextage.vsix` にまとめる。 */
import { cpSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createVSIX } from '@vscode/vsce';
import { build, type InlineConfig } from 'vite';
import { playerScript } from '../vite.config.ts';

const root = resolve(import.meta.dirname, '..');
const source = join(root, 'vscode');
const out = join(source, 'dist');
rmSync(out, { recursive: true, force: true });

const shared: InlineConfig = {
  root,
  configFile: false,
  logLevel: 'warn',
  publicDir: false,
  define: { 'process.env.NODE_ENV': '"production"' },
};
/** VS Code の中で動く部分 */
const extension = build({
  ...shared,
  build: {
    outDir: out,
    emptyOutDir: false,
    target: 'node20',
    lib: { entry: 'src/vscode/extension.ts', formats: ['cjs'], fileName: () => 'extension.cjs' },
    rolldownOptions: { external: ['vscode'] },
  },
});
/** 発表の画面。CSP に合わせて、1 つのスクリプトにまとめる */
const view = build({
  ...shared,
  plugins: [playerScript()],
  build: {
    outDir: out,
    emptyOutDir: false,
    chunkSizeWarningLimit: 10_000,
    license: { fileName: 'licenses.md' },
    lib: {
      entry: 'src/vscode/view.ts',
      formats: ['iife'],
      name: 'stextageView',
      fileName: () => 'view.js',
      cssFileName: 'view',
    },
  },
});
/** 発表者ノートの画面 */
const notes = build({
  ...shared,
  build: {
    outDir: out,
    emptyOutDir: false,
    lib: {
      entry: 'src/vscode/notes.ts',
      formats: ['iife'],
      name: 'stextageNotes',
      fileName: () => 'notes.js',
    },
  },
});
await Promise.all([extension, view, notes]);

const files = ['package.json', 'package.nls.json', 'package.nls.ja.json'];
const icons = ['open-light.svg', 'open-dark.svg'];
for (const file of [...files, ...icons, 'README.md', 'CHANGELOG.md'])
  cpSync(join(source, file), join(out, file));
cpSync(join(root, 'LICENSE'), join(out, 'LICENSE'));
cpSync(join(root, 'public/icon.png'), join(out, 'icon.png'));
await createVSIX({ cwd: out, packagePath: join(source, 'stextage.vsix'), dependencies: false });
