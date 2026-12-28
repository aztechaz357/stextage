import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { find, read } from '../../spec/tools/sources.ts';

/** 層ごとの、使ってよい層 */
const ALLOWED: Record<string, string[]> = {
  core: ['core'],
  viewer: ['core', 'viewer'],
  app: ['core', 'viewer', 'app'],
  vscode: ['core', 'viewer', 'app', 'vscode'],
  command: ['core', 'viewer', 'app', 'command'],
};
const sources = find('src/*/*.ts').filter((file) => !file.endsWith('.test.ts'));

// @verifies SPEC-ARCH-001
describe('SA-LAYER 層の依存', () => {
  it.each(Object.entries(ALLOWED))('%s は、決めた層だけを使う', (layer, allowed) => {
    const files = sources.filter((file) => file.startsWith(`src/${layer}/`));
    expect(files).not.toEqual([]);
    for (const file of files) {
      const used = [...read(file).matchAll(/from '\.\.\/(\w+)\//g)].map(([, name]) => name);
      for (const name of used) expect(allowed, file).toContain(name);
    }
  });

  it('計算の部分は、画面の部品を使わない', () => {
    for (const file of sources.filter((f) => f.startsWith('src/core/')))
      expect(read(file), file).not.toMatch(/\b(document|window|localStorage)\./);
  });
});

/** 仕様に書いた定数の、コードでの書き方 */
const CONSTANTS: Record<string, [file: string, code: (value: number) => string]> = {
  pageHeight: ['src/viewer/player.ts', (v) => `PAGE_HEIGHT = ${v};`],
  childScale: ['src/core/layout.ts', (v) => `CHILD_SCALE = ${v};`],
  minTime: ['src/core/camera.ts', (v) => `Math.max(${v}, Math.abs(`],
  maxTime: ['src/core/camera.ts', (v) => `Math.min(${v}, Math.max(`],
  hideAfter: ['src/app/toolbar.ts', (v) => `classList.add('idle'), ${v})`],
  swipeTime: ['src/viewer/player.ts', (v) => `SWIPE_TIME = ${v};`],
  swipeDistance: ['src/viewer/player.ts', (v) => `SWIPE_DISTANCE = ${v};`],
  figureZoom: ['src/viewer/figure.ts', (v) => `FIGURE_ZOOM = ${v};`],
  guideTime: ['src/viewer/exported.ts', (v) => `GUIDE_MS = ${v};`],
  trail: ['src/viewer/laser.ts', (v) => `TRAIL_MS = ${v};`],
};

// @verifies SPEC-ARCH-002
describe('SA-CONST 仕様の定数', () => {
  it('仕様に書いた値が、コードの値と同じ', () => {
    const parameters: { name: string; value: number }[] = find('spec/usdm/*.yaml').flatMap(
      (file) => parse(read(file)).parameters ?? [],
    );
    expect(parameters.map((p) => p.name).sort()).toEqual(Object.keys(CONSTANTS).sort());
    for (const { name, value } of parameters) {
      const [file, code] = CONSTANTS[name] ?? ['', String];
      expect(read(file), name).toContain(code(value));
    }
  });
});
