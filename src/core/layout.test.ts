import { describe, expect, it } from 'vitest';
import { layoutDeck, type Rect, type SizedScene } from './layout.ts';

const page = { w: 960, h: 540 };
let next = 0;
const scene = (children: SizedScene[] = [], pages = [page]): SizedScene => ({
  id: `s${next++}`,
  pages,
  children,
});
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Rect, b: Rect) =>
  a.x >= b.x - 0.01 &&
  a.y >= b.y - 0.01 &&
  a.x + a.w <= b.x + b.w + 0.01 &&
  a.y + a.h <= b.y + b.h + 0.01;

// @verifies SPEC-SCENE-007 SPEC-SCENE-008 SPEC-SCENE-009 SPEC-SCENE-010
describe('UT-LAYOUT 場面の配置', () => {
  it.each([1, 2, 3, 5, 8, 14, 30])('# の周りに置いた %i 個の ## は、重ならない', (count) => {
    const root = scene(
      Array.from({ length: count }, (_, i) => scene([], [{ w: 960, h: 400 + i * 90 }])),
    );
    const { frames } = layoutDeck([root]);
    expect(frames).toHaveLength(count + 1);
    for (const [i, a] of frames.entries())
      for (const b of frames.slice(i + 1)) expect(overlaps(a.rect, b.rect)).toBe(false);
  });

  it('# の題名は、周りの ## より大きく見せる', () => {
    const root = scene([scene(), scene(), scene(), scene()]);
    const [title, child] = layoutDeck([root]).frames;
    expect(title?.scale).toBeGreaterThan(child?.scale ?? 0);
  });

  it('### は ## の枠の中に、小さく、本文と重ならずに置く', () => {
    const h2 = scene([scene(), scene(), scene()]);
    const { frames, pages } = layoutDeck([scene([h2])]);
    const parent = frames.find((f) => f.id === h2.id);
    const parentPage = pages.find((p) => p.id === h2.id);
    if (!parent || !parentPage) throw new Error('h2 がない');
    for (const child of h2.children) {
      const frame = frames.find((f) => f.id === child.id);
      if (!frame) throw new Error('h3 がない');
      expect(frame.scale).toBeLessThan(parent.scale / 2);
      expect(inside(frame.rect, parent.rect)).toBe(true);
      expect(overlaps(frame.rect, parentPage.rect)).toBe(false);
    }
  });

  it('文書に書いた順に、ページごとに止まる', () => {
    const c = scene();
    const b = scene([c], [page, page]);
    const a = scene([b]);
    const d = scene();
    const { stops } = layoutDeck([a, d]);
    expect(stops.map((s) => [s.id, s.page])).toEqual([
      [a.id, 0],
      [b.id, 0],
      [b.id, 1],
      [c.id, 0],
      [d.id, 0],
    ]);
  });

  it('1 ページの場面は子を含む枠全体を、複数ページの場面は 1 ページずつ映す', () => {
    const single = scene([scene()]);
    const multi = scene([scene()], [page, page]);
    const { stops, frames, pages } = layoutDeck([scene([single, multi])]);
    expect(stops.find((s) => s.id === single.id)?.rect).toEqual(
      frames.find((f) => f.id === single.id)?.rect,
    );
    expect(stops.filter((s) => s.id === multi.id).map((s) => s.rect)).toEqual(
      pages.filter((p) => p.id === multi.id).map((p) => p.rect),
    );
  });

  it('複数の # も重ならず、全体の範囲に収まる', () => {
    const roots = [scene([scene(), scene()]), scene([scene(), scene(), scene()]), scene()];
    const { frames, bounds } = layoutDeck(roots);
    for (const [i, a] of frames.entries()) {
      expect(inside(a.rect, bounds)).toBe(true);
      for (const b of frames.slice(i + 1)) expect(overlaps(a.rect, b.rect)).toBe(false);
    }
  });

  it('横に空きがあれば、子は縦に積まずに横へ並べる', () => {
    const [a, b] = [scene([], [{ w: 960, h: 100 }]), scene([], [{ w: 960, h: 100 }])];
    const { frames } = layoutDeck([scene([scene([a, b], [{ w: 960, h: 200 }])])]);
    const top = (s: SizedScene) => frames.find((f) => f.id === s.id)?.rect.y;
    expect(top(a)).toBe(top(b));
  });

  it('同じ入力からは、いつも同じ配置になる', () => {
    const root = scene([scene([scene()]), scene()]);
    expect(layoutDeck([root])).toEqual(layoutDeck([root]));
  });
});
