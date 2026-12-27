import { describe, expect, test } from 'vitest';
import { hits, moveInk, outline, type Stroke } from './ink.ts';

const stroke = (patch: Partial<Stroke> = {}): Stroke => ({
  index: 1,
  title: 'B',
  color: 'red',
  width: 10,
  points: [
    { x: 0, y: 0, pressure: 0.5 },
    { x: 100, y: 0, pressure: 0.5 },
  ],
  ...patch,
});

/** 線の形が、上下にどこまで広がるか */
const reach = (pressure: number) =>
  Math.max(
    ...[...outline([{ x: 0, y: 0, pressure }], 10).matchAll(/a([\d.]+)/g)].map((m) => Number(m[1])),
  );

// @verifies SPEC-POINT-023 SPEC-POINT-025 SPEC-POINT-026
describe('UT-INK ペンの線', () => {
  test('筆圧が強いほど太くし、マウスでは選んだ太さにする', () => {
    expect(reach(0.5)).toBe(5);
    expect(reach(1)).toBeGreaterThan(reach(0.5));
    expect(reach(0.1)).toBeLessThan(reach(0.5));
    expect(reach(0)).toBeGreaterThan(0);
  });

  test('消しゴムは、点の間の線に触れても当たる', () => {
    expect(hits(stroke(), { x: 50, y: 8 }, 4)).toBe(true);
    expect(hits(stroke(), { x: 50, y: 12 }, 4)).toBe(false);
    expect(hits(stroke(), { x: 120, y: 0 }, 4)).toBe(false);
    const dot = stroke({ points: [{ x: 5, y: 5, pressure: 0.5 }] });
    expect(hits(dot, { x: 6, y: 6 }, 1)).toBe(true);
  });

  test('場面が増えても、題名が変わっても、書いた場面に付いていく', () => {
    const ink = { strokes: [stroke()], past: [[], [stroke()]] };
    const moved = moveInk(ink, ['A', 'new', 'B']);
    expect(moved.strokes[0]).toMatchObject({ index: 2, title: 'B' });
    expect(moved.past[1]?.[0]).toMatchObject({ index: 2, title: 'B' });
    const renamed = moveInk(ink, ['A', 'B2', 'C']);
    expect(renamed.strokes[0]).toMatchObject({ index: 1, title: 'B2' });
  });
});
