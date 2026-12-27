import { describe, expect, it } from 'vitest';
import { cameraTransform, fitRect, flight, limitsFor, panBy, zoomAt } from './camera.ts';

// @verifies SPEC-MOVE-001 SPEC-MOVE-002
describe('UT-CAMERA 場面を映すカメラ', () => {
  it.each([
    { w: 1280, h: 720 },
    { w: 400, h: 900 },
  ])('%j の画面で、場面が中央に、はみ出さずに入る', (viewport) => {
    const rect = { x: 100, y: 200, w: 960, h: 540 };
    const { k, x, y } = cameraTransform(fitRect(rect, viewport), viewport);
    const left = rect.x * k + x;
    const top = rect.y * k + y;
    expect(left).toBeGreaterThan(0);
    expect(top).toBeGreaterThan(0);
    expect(left).toBeCloseTo(viewport.w - (left + rect.w * k));
    expect(top).toBeCloseTo(viewport.h - (top + rect.h * k));
  });

  it('移動の始まりと終わりは、指定した位置に一致する', () => {
    const from = { cx: 0, cy: 0, w: 1000 };
    const to = { cx: 5000, cy: 300, w: 200 };
    const { at } = flight(from, to);
    expect(at(0)).toEqual(from);
    expect(at(1)).toEqual(to);
  });

  it('遠くへ移るときは、いったん引いてから寄る', () => {
    const { at } = flight({ cx: 0, cy: 0, w: 1000 }, { cx: 9000, cy: 0, w: 1000 });
    expect(at(0.5).w).toBeGreaterThan(2000);
    expect(at(0.5).cx).toBeCloseTo(4500);
  });

  // 動き始めた直後に、同じ中心の広い所へ行き先を変えると、中心の差がごくわずかになる
  it.each([1e-9, 1e-7, 1e-5, 1e-3, 0.1, 1, 10])(
    '中心が %f だけ違うときも、止まらずに滑らかに移る',
    (gap) => {
      const near = { cx: 0, cy: 0, w: 1000 };
      const wide = { cx: gap, cy: gap, w: 4000 };
      for (const [from, to] of [
        [near, wide],
        [wide, near],
      ] as const) {
        const { duration, at } = flight(from, to);
        expect(duration).toBeGreaterThanOrEqual(500);
        let before = from;
        for (let i = 1; i <= 100; i++) {
          const view = at(i / 100);
          // 1 回で飛ばない。大きさは、行き先へ向かってだけ変わる
          expect(Math.abs(view.cx - before.cx)).toBeLessThanOrEqual(gap / 5);
          expect((view.w - before.w) * (to.w - from.w)).toBeGreaterThan(0);
          expect(Math.abs(Math.log(view.w / before.w))).toBeLessThan(0.05);
          before = view;
        }
        expect(before).toEqual(to);
      }
    },
  );

  it('時間は、長すぎも短すぎもしない', () => {
    const start = { cx: 0, cy: 0, w: 1000 };
    expect(flight(start, { cx: 1, cy: 0, w: 1000 }).duration).toBeGreaterThanOrEqual(500);
    expect(flight(start, { cx: 1e7, cy: 0, w: 1 }).duration).toBeLessThanOrEqual(1800);
  });
});

// @verifies SPEC-MOVE-007 SPEC-MOVE-008 SPEC-MOVE-010
describe('UT-FREE 自由な移動とズーム', () => {
  const viewport = { w: 1000, h: 500 };
  const bounds = { x: 0, y: 0, w: 10_000, h: 5000 };
  const limits = limitsFor(bounds, [{ x: 0, y: 0, w: 1000, h: 500 }], viewport);
  const view = { cx: 5000, cy: 2500, w: 2000 };
  const worldAt = (v: typeof view, x: number, y: number) => {
    const t = cameraTransform(v, viewport);
    return { x: (x - t.x) / t.k, y: (y - t.y) / t.k };
  };

  it.each([2, 0.5])('%f 倍にしても、マウスの下の場所は動かない', (factor) => {
    const next = zoomAt(view, factor, { x: 800, y: 100 }, viewport, limits);
    expect(next.w).toBeCloseTo(view.w / factor);
    expect(worldAt(next, 800, 100).x).toBeCloseTo(worldAt(view, 800, 100).x);
    expect(worldAt(next, 800, 100).y).toBeCloseTo(worldAt(view, 800, 100).y);
  });

  it('引ける限界でも全体が見え、寄れる限界でも、いちばん小さな場面より近くまで寄れる', () => {
    const far = zoomAt(view, 1e-9, { x: 500, y: 250 }, viewport, limits);
    const near = zoomAt(view, 1e9, { x: 500, y: 250 }, viewport, limits);
    expect(far.w).toBeGreaterThanOrEqual(bounds.w);
    expect(far.w).toBeLessThan(bounds.w * 3);
    expect(near.w).toBeLessThan(500);
    expect(near.w).toBeGreaterThan(10);
  });

  it('ドラッグした分だけ、中身がマウスに付いて動く', () => {
    const next = panBy(view, 100, -50, viewport, limits);
    expect(worldAt(next, 600, 200)).toEqual(worldAt(view, 500, 250));
  });

  it('どれだけ動かしても、内容を見失わない', () => {
    const next = panBy(view, 1e9, -1e9, viewport, limits);
    expect(next.cx).toBe(0);
    expect(next.cy).toBe(5000);
  });
});
