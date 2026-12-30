import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { layoutFlow } from './flow.ts';
import type { Rect, Size, SizedScene } from './layout.ts';
import { parseDeck, type Scene } from './parse.ts';

const sample = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const five = '../../tests/five-questions.md';
const fiveHeights = [83, 171, 206, 124, 171, 206, 124, 171, 206, 124, 171, 206, 124, 171, 206, 206];

function place(source: string, heights: number[], labels?: ReadonlyMap<string, Size>) {
  let i = 0;
  const size = ({ children }: Scene): SizedScene => ({
    id: String(i),
    pages: [{ w: 960, h: heights[i++] ?? 200 }],
    children: children.map(size),
  });
  const deck = parseDeck(source);
  return layoutFlow(deck.scenes.map(size), deck.game?.nodes ?? [], labels);
}

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

function inside(box: Rect, bounds: Rect) {
  expect(box.x).toBeGreaterThanOrEqual(bounds.x);
  expect(box.y).toBeGreaterThanOrEqual(bounds.y);
  expect(box.x + box.w).toBeLessThanOrEqual(bounds.x + bounds.w);
  expect(box.y + box.h).toBeLessThanOrEqual(bounds.y + bounds.h);
}

// @verifies SPEC-GAME-025 SPEC-GAME-026
describe('UT-WRAP 折り返したゲーム地図', () => {
  // @verifies SPEC-GAME-025
  it('日英の見本と5問の話は問いごとに折り返すと場面が大きく映る', () => {
    for (const [path, heights, straightWidth, questions] of [
      [
        '../../examples/game.ja.md',
        [186, 496, 412, 370, 412, 365, 531, 370, 508, 370],
        7320,
        [1, 6],
      ],
      ['../../examples/game.md', [186, 531, 412, 370, 454, 365, 496, 412, 488, 370], 7320, [1, 6]],
      [five, fiveHeights, 16716, [1, 4, 7, 10, 13]],
    ] as const) {
      const flow = place(sample(path), [...heights]);
      const frame = (id: number) => {
        const rect = flow.frames.find((part) => part.id === String(id))?.rect;
        if (!rect) throw new Error(`場面 ${id} が見つからない`);
        return rect;
      };
      // 一段の並びでは、どの例も画面の横幅が倍率を決める。
      expect(Math.min(1280 / flow.bounds.w, 720 / flow.bounds.h)).toBeGreaterThan(
        1280 / straightWidth,
      );
      expect(frame(questions.at(-1) as number).y).toBeGreaterThan(frame(questions[0]).y);
      for (const id of questions) {
        for (const route of flow.routes.filter(({ from, label }) => from === String(id) && label)) {
          const question = frame(id);
          const outcome = frame(Number(route.to));
          expect(outcome.x).toBeGreaterThan(question.x + question.w);
          expect(route.path).toContain(' L ');
        }
      }
    }
  });

  // @verifies SPEC-GAME-026
  it('段をまたぐ実線と戻る破線は場面と選択肢の言葉を避ける', () => {
    const source = sample(five).replace('#失敗1', '#失敗5');
    const sizes = new Map([
      ['やり直す', { w: 242, h: 88 }],
      ['次に進む', { w: 242, h: 88 }],
    ]);
    const flow = place(source, fiveHeights, sizes);
    const shared = flow.frames.filter(({ id }) => id === '14');
    expect(shared).toHaveLength(1);
    expect(flow.routes.find(({ from, to }) => from === '1' && to === '14')?.retry).toBeUndefined();
    expect(flow.routes.find(({ from, to }) => from === '14' && to === '1')?.retry).toBe(true);
    expect(flow.routes.find(({ from, to }) => from === '1' && to === '14')?.path).toContain(' L ');
    expect(flow.routes.find(({ from, to }) => from === '14' && to === '1')?.path).toContain(' L ');

    const labels = flow.routes.flatMap(({ label, middle }, index) => {
      const size = sizes.get(label ?? '');
      return size
        ? [{ index, box: { ...size, x: middle.x - size.w / 2, y: middle.y - size.h / 2 } }]
        : [];
    });
    const boxes = flow.frames.map(({ rect }) => rect);
    for (const [i, box] of boxes.entries()) {
      inside(box, flow.bounds);
      expect(boxes.slice(i + 1).some((other) => overlaps(box, other))).toBe(false);
    }
    for (const [i, { box }] of labels.entries()) {
      inside(box, flow.bounds);
      expect(boxes.some((other) => overlaps(box, other))).toBe(false);
      expect(labels.slice(i + 1).some((other) => overlaps(box, other.box))).toBe(false);
    }
    for (const [i, route] of flow.routes.entries()) {
      const points = [...route.path.matchAll(/[ML] (\S+) (\S+)/g)].map(([, x, y]) => ({
        x: Number(x),
        y: Number(y),
      }));
      expect(points.length).toBeGreaterThan(1);
      const obstacles = [
        ...flow.frames
          .filter(({ id }) => id !== route.from && id !== route.to)
          .map(({ rect }) => rect),
        ...labels.filter(({ index }) => index !== i).map(({ box }) => box),
      ];
      for (const [j, end] of points.slice(1).entries()) {
        const start = points[j] as (typeof points)[number];
        const box = {
          x: Math.min(start.x, end.x),
          y: Math.min(start.y, end.y),
          w: Math.abs(start.x - end.x),
          h: Math.abs(start.y - end.y),
        };
        inside(box, flow.bounds);
        expect(obstacles.some((other) => overlaps(box, other))).toBe(false);
      }
    }
  });

  // @verifies SPEC-GAME-025
  it('問いが一つの話は一段の並びを保つ', () => {
    const source = sample(five).split('## 問い2')[0] as string;
    const flow = place(source, fiveHeights);
    expect(flow.frames.map(({ id, rect }) => [id, rect.x])).toEqual([
      ['0', 0],
      ['1', 1316],
      ['2', 3132],
      ['3', 3132],
    ]);
    expect(flow.routes.find(({ from, to }) => from === '1' && to === '3')?.path).toContain(' C ');
  });
});
