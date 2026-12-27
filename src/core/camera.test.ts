import { describe, expect, it } from 'vitest';
import { cameraTransform, fitRect, flight } from './camera.ts';

describe('camera', () => {
  it.each([
    { w: 1280, h: 720 },
    { w: 400, h: 900 },
  ])('$w×$h の画面で、場面が中央に、はみ出さずに入る', (viewport) => {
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

  it('時間は、長すぎも短すぎもしない', () => {
    const start = { cx: 0, cy: 0, w: 1000 };
    expect(flight(start, { cx: 1, cy: 0, w: 1000 }).duration).toBeGreaterThanOrEqual(500);
    expect(flight(start, { cx: 1e7, cy: 0, w: 1 }).duration).toBeLessThanOrEqual(1800);
  });
});
